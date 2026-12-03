import { execFileSync } from 'node:child_process'
import { z } from 'zod'

export type Decision = { dispatch: boolean; reason: string }
export type Gh = (args: string[]) => string
export type GuardResult = { ok: boolean; line: string }

const HOUR_MS = 60 * 60 * 1000
export const STALE_AFTER_MS = 30 * HOUR_MS
export const DISPATCH_COOLDOWN_MS = 6 * HOUR_MS

const REPO = 'bvneilson/brennanneilson.com'
const WORKFLOW = 'truth-nightly.yml'
export const LIST_ARGS = [
  'run', 'list', '--repo', REPO, '--workflow', WORKFLOW, '--limit', '50',
  '--json', 'status,conclusion,event,createdAt,startedAt',
]
export const DISPATCH_ARGS = ['workflow', 'run', WORKFLOW, '--repo', REPO, '--ref', 'main']

const RunSchema = z.object({
  status: z.string().min(1),
  conclusion: z.string(),
  event: z.string().min(1),
  createdAt: z.iso.datetime({ offset: true }),
  startedAt: z.iso.datetime({ offset: true }),
})
export type Run = z.infer<typeof RunSchema>

/**
 * Throws a fixed message on malformed output, and never echoes the output. An empty list
 * also throws: without the run history the 6h dispatch check cannot be trusted.
 */
export function parseRuns(text: string): Run[] {
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('gh output is not valid JSON')
  }
  const parsed = z.array(RunSchema).safeParse(raw)
  if (!parsed.success) throw new Error('gh output is not a list of runs')
  if (parsed.data.length === 0) throw new Error('gh listed no runs')
  return parsed.data
}

const hoursAgo = (iso: string, now: Date) => `${((now.getTime() - Date.parse(iso)) / HOUR_MS).toFixed(1)}h ago`

/** Conclusions that mean the walks ran. cancelled, skipped and timed_out do not count. */
const FINISHED = new Set(['success', 'failure'])

/**
 * Dispatch only when the last finished run (success or failure) started more than 30h ago,
 * no run is queued, waiting or in progress, and no workflow_dispatch run was created in the
 * last 6h. A failing walk counts as finished: the nightly and its issue handle that, not a re-run.
 * The 6h check is what keeps the guard from dispatching every hour, with no state file.
 */
export function decide(runs: Run[], now: Date): Decision {
  const t = now.getTime()
  const last = runs
    .filter((r) => r.status === 'completed' && FINISHED.has(r.conclusion))
    .sort((a, b) => Date.parse(b.startedAt) - Date.parse(a.startedAt))[0]
  const lastRun = last
    ? `last finished run (${last.conclusion}) started ${hoursAgo(last.startedAt, now)}`
    : `no finished run in the last ${runs.length} runs`
  if (last && t - Date.parse(last.startedAt) <= STALE_AFTER_MS) return { dispatch: false, reason: lastRun }
  const inFlight = runs.find((r) => r.status !== 'completed')
  if (inFlight) return { dispatch: false, reason: `${lastRun}, but a run is ${inFlight.status}` }
  const recent = runs.find((r) => r.event === 'workflow_dispatch' && t - Date.parse(r.createdAt) < DISPATCH_COOLDOWN_MS)
  if (recent) return { dispatch: false, reason: `${lastRun}, but a dispatched run was created ${hoursAgo(recent.createdAt, now)}` }
  return { dispatch: true, reason: `${lastRun}, nothing in flight, no dispatch in 6h` }
}

const message = (e: unknown) => (e instanceof Error ? e.message.split('\n')[0] : 'unknown error')

/** Lists runs, decides, and dispatches at most once. `ok` is false only when gh failed or its output was unusable. */
export function guard(gh: Gh, now: Date): GuardResult {
  let runs: Run[]
  try {
    runs = parseRuns(gh(LIST_ARGS))
  } catch (e) {
    return { ok: false, line: `skip, could not read runs: ${message(e)}` }
  }
  const d = decide(runs, now)
  if (!d.dispatch) return { ok: true, line: `skip, ${d.reason}` }
  try {
    gh(DISPATCH_ARGS)
  } catch (e) {
    return { ok: false, line: `dispatch failed (${d.reason}): ${message(e)}` }
  }
  return { ok: true, line: `dispatched, ${d.reason}` }
}

export const ghCli: Gh = (args) => {
  try {
    return execFileSync('gh', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 60_000 })
  } catch {
    // Swallow the original error: its message embeds the argv.
    throw new Error(`gh ${args[0]} ${args[1]} failed`)
  }
}

if (import.meta.main) {
  const now = new Date()
  let result: GuardResult
  try {
    result = guard(ghCli, now)
  } catch (e) {
    result = { ok: false, line: `skip, unexpected error: ${message(e)}` }
  }
  const line = `${now.toISOString()} truth-freshness: ${result.line}`
  if (result.ok) {
    console.log(line)
  } else {
    console.error(line)
    process.exitCode = 1
  }
}
