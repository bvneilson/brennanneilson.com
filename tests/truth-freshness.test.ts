import { spawnSync } from 'node:child_process'
import { chmodSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { DISPATCH_ARGS, LIST_ARGS, decide, guard, parseRuns } from '../scripts/truth-freshness.ts'
import type { Run } from '../scripts/truth-freshness.ts'

const NOW = new Date('2026-12-03T12:00:00Z')
const hoursBefore = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString().replace(/\.\d{3}Z$/, 'Z')

function run(hoursAgo: number, over: Partial<Run> = {}): Run {
  const at = hoursBefore(hoursAgo)
  return { status: 'completed', conclusion: 'success', event: 'schedule', createdAt: at, startedAt: at, ...over }
}

/** A mocked gh: answers `run list` with `listOutput` and records every call. */
function mockGh(listOutput: string, opts: { dispatchThrows?: boolean } = {}) {
  const calls: string[][] = []
  const gh = (args: string[]) => {
    calls.push(args)
    if (args[0] === 'run' && args[1] === 'list') return listOutput
    if (args[0] === 'workflow' && args[1] === 'run') {
      if (opts.dispatchThrows) throw new Error('gh workflow run failed')
      return ''
    }
    throw new Error(`unexpected gh call: ${args.join(' ')}`)
  }
  return { gh, calls }
}

describe('decide', () => {
  it('fresh: skips when the last finished run started under 30h ago', () => {
    const d = decide([run(7.3)], NOW)
    expect(d.dispatch).toBe(false)
    expect(d.reason).toBe('last finished run (success) started 7.3h ago')
  })

  it('stale and nothing in flight: dispatches', () => {
    const d = decide([run(31), run(55)], NOW)
    expect(d).toEqual({ dispatch: true, reason: 'last finished run (success) started 31.0h ago, nothing in flight, no dispatch in 6h' })
  })

  it('stale with one run in flight: skips', () => {
    const d = decide([run(0.2, { status: 'in_progress', conclusion: '' }), run(31)], NOW)
    expect(d.dispatch).toBe(false)
    expect(d.reason).toContain('a run is in_progress')
  })

  it.each(['queued', 'waiting', 'requested', 'pending'])('stale with a %s run: skips', (status) => {
    expect(decide([run(0.1, { status, conclusion: '' }), run(40)], NOW).dispatch).toBe(false)
  })

  it('stale with a dispatch created 2h ago: skips, even when that run was cancelled', () => {
    const d = decide([run(2, { event: 'workflow_dispatch', conclusion: 'cancelled' }), run(31)], NOW)
    expect(d.dispatch).toBe(false)
    expect(d.reason).toBe('last finished run (success) started 31.0h ago, but a dispatched run was created 2.0h ago')
  })

  it('a dispatch older than 6h does not block a new one', () => {
    expect(decide([run(7, { event: 'workflow_dispatch', conclusion: 'cancelled' }), run(31)], NOW).dispatch).toBe(true)
  })

  it('a failed run 2h ago counts as fresh, even when the last success was 40h ago', () => {
    const d = decide([run(2, { conclusion: 'failure' }), run(40)], NOW)
    expect(d).toEqual({ dispatch: false, reason: 'last finished run (failure) started 2.0h ago' })
  })

  it('only cancelled runs in the last 40h: dispatches', () => {
    const d = decide([run(3, { conclusion: 'cancelled' }), run(20, { conclusion: 'cancelled' }), run(41)], NOW)
    expect(d).toEqual({ dispatch: true, reason: 'last finished run (success) started 41.0h ago, nothing in flight, no dispatch in 6h' })
  })

  it.each(['cancelled', 'skipped', 'timed_out'])('a %s run 1h ago does not count as fresh', (conclusion) => {
    expect(decide([run(1, { conclusion }), run(31)], NOW).dispatch).toBe(true)
  })

  it('treats no finished run at all as stale', () => {
    const d = decide([run(10, { conclusion: 'cancelled' }), run(40, { conclusion: 'timed_out' })], NOW)
    expect(d).toEqual({ dispatch: true, reason: 'no finished run in the last 2 runs, nothing in flight, no dispatch in 6h' })
  })

  it('a dispatched run that succeeded counts as fresh', () => {
    expect(decide([run(5, { event: 'workflow_dispatch' }), run(40)], NOW).dispatch).toBe(false)
  })

  it('uses startedAt, so a re-run started recently is fresh', () => {
    expect(decide([run(50, { startedAt: hoursBefore(3) })], NOW).dispatch).toBe(false)
  })
})

describe('parseRuns', () => {
  it('accepts real gh run list output', () => {
    const text = JSON.stringify([
      { conclusion: 'success', createdAt: '2026-12-03T07:47:21Z', event: 'workflow_dispatch', startedAt: '2026-12-03T07:47:21Z', status: 'completed' },
    ])
    expect(parseRuns(text)).toHaveLength(1)
  })

  it.each([
    ['not JSON', 'gh: rate limited', 'gh output is not valid JSON'],
    ['an object', '{"runs":[]}', 'gh output is not a list of runs'],
    ['a bad timestamp', JSON.stringify([{ ...run(1), createdAt: 'yesterday' }]), 'gh output is not a list of runs'],
    ['a missing field', JSON.stringify([{ status: 'completed', conclusion: 'success' }]), 'gh output is not a list of runs'],
    ['an empty list', '[]', 'gh listed no runs'],
  ])('rejects %s without echoing it', (_name, text, msg) => {
    expect(() => parseRuns(text)).toThrow(msg)
    expect(() => parseRuns(text)).not.toThrow(/rate limited|yesterday/)
  })
})

describe('guard', () => {
  it('fresh: lists once and does not dispatch', () => {
    const { gh, calls } = mockGh(JSON.stringify([run(7.3)]))
    expect(guard(gh, NOW)).toEqual({ ok: true, line: 'skip, last finished run (success) started 7.3h ago' })
    expect(calls).toEqual([LIST_ARGS])
  })

  it('stale and nothing in flight: dispatches exactly one run', () => {
    const { gh, calls } = mockGh(JSON.stringify([run(31)]))
    const r = guard(gh, NOW)
    expect(r.ok).toBe(true)
    expect(r.line).toMatch(/^dispatched, /)
    expect(calls).toEqual([LIST_ARGS, DISPATCH_ARGS])
  })

  it('stale with one in flight: does not dispatch', () => {
    const { gh, calls } = mockGh(JSON.stringify([run(0.5, { status: 'queued', conclusion: '' }), run(31)]))
    expect(guard(gh, NOW).line).toMatch(/^skip, .*a run is queued/)
    expect(calls).toEqual([LIST_ARGS])
  })

  it('stale and dispatched 2h ago: does not dispatch', () => {
    const { gh, calls } = mockGh(JSON.stringify([run(2, { event: 'workflow_dispatch', conclusion: 'cancelled' }), run(31)]))
    expect(guard(gh, NOW).line).toMatch(/^skip, /)
    expect(calls).toEqual([LIST_ARGS])
  })

  it('malformed gh output: skips with a log line and reports not ok', () => {
    const { gh, calls } = mockGh('<html>502 Bad Gateway</html>')
    expect(guard(gh, NOW)).toEqual({ ok: false, line: 'skip, could not read runs: gh output is not valid JSON' })
    expect(calls).toEqual([LIST_ARGS])
  })

  it('gh failing to list: skips and reports not ok', () => {
    const r = guard(() => {
      throw new Error('gh run list failed')
    }, NOW)
    expect(r).toEqual({ ok: false, line: 'skip, could not read runs: gh run list failed' })
  })

  it('a failed dispatch reports not ok', () => {
    const { gh, calls } = mockGh(JSON.stringify([run(31)]), { dispatchThrows: true })
    const r = guard(gh, NOW)
    expect(r.ok).toBe(false)
    expect(r.line).toMatch(/^dispatch failed .*: gh workflow run failed$/)
    expect(calls).toHaveLength(2)
  })

  it('dispatches truth-nightly.yml on main in this repo', () => {
    expect(DISPATCH_ARGS).toEqual(['workflow', 'run', 'truth-nightly.yml', '--repo', 'bvneilson/brennanneilson.com', '--ref', 'main'])
  })
})

describe('scripts/truth-freshness.ts CLI, with a fake gh first on PATH', () => {
  const SCRIPT = resolve('scripts/truth-freshness.ts')
  let dir: string
  let ghLog: string
  let runsFile: string

  beforeEach(() => {
    dir = mkdtempSync(join(tmpdir(), 'truth-freshness-'))
    ghLog = join(dir, 'gh.log')
    runsFile = join(dir, 'runs.json')
    const fake = join(dir, 'gh')
    writeFileSync(fake, `#!/bin/sh\necho "$*" >> "${ghLog}"\nif [ "$1" = run ]; then cat "${runsFile}"; fi\n`)
    chmodSync(fake, 0o755)
  })
  afterEach(() => rmSync(dir, { recursive: true, force: true }))

  // Only the fake gh, node and the system dirs: no real gh is reachable.
  const cli = () =>
    spawnSync(process.execPath, [SCRIPT], {
      encoding: 'utf8',
      env: { PATH: `${dir}:${dirname(process.execPath)}:/usr/bin:/bin`, HOME: dir, NODE_ENV: 'test' },
    })

  it('prints one line and exits 1 on malformed output, without dispatching', () => {
    writeFileSync(runsFile, 'not json')
    const r = cli()
    expect(r.status).toBe(1)
    expect(r.stdout).toBe('')
    expect(r.stderr.trim().split('\n')).toHaveLength(1)
    expect(r.stderr).toMatch(/^\S+Z truth-freshness: skip, could not read runs: gh output is not valid JSON\n$/)
    expect(readFileSync(ghLog, 'utf8')).toBe(`${LIST_ARGS.join(' ')}\n`)
  })

  it('dispatches once through gh when stale, and prints one line', () => {
    const old = new Date(Date.now() - 40 * 3600_000).toISOString()
    writeFileSync(runsFile, JSON.stringify([{ status: 'completed', conclusion: 'success', event: 'schedule', createdAt: old, startedAt: old }]))
    const r = cli()
    expect(r.status).toBe(0)
    expect(r.stdout).toMatch(/^\S+Z truth-freshness: dispatched, last finished run \(success\) started 40\.0h ago, nothing in flight, no dispatch in 6h\n$/)
    expect(readFileSync(ghLog, 'utf8')).toBe(`${LIST_ARGS.join(' ')}\n${DISPATCH_ARGS.join(' ')}\n`)
  })

  it('skips without dispatching when fresh', () => {
    const recent = new Date(Date.now() - 2 * 3600_000).toISOString()
    writeFileSync(runsFile, JSON.stringify([{ status: 'completed', conclusion: 'success', event: 'schedule', createdAt: recent, startedAt: recent }]))
    const r = cli()
    expect(r.status).toBe(0)
    expect(r.stdout).toMatch(/truth-freshness: skip, last finished run \(success\) started 2\.0h ago\n$/)
    expect(readFileSync(ghLog, 'utf8')).toBe(`${LIST_ARGS.join(' ')}\n`)
  })
})
