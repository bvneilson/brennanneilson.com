# brennanneilson.com

[![truth-nightly](https://github.com/bvneilson/brennanneilson.com/actions/workflows/truth-nightly.yml/badge.svg)](https://github.com/bvneilson/brennanneilson.com/actions/workflows/truth-nightly.yml)

Hi, and thanks so much for opening the repo! This is the code for my personal site at [brennanneilson.com](https://brennanneilson.com). Every project claim on the site gets tested in a real browser every night, and all of that testing lives right here, so you can check my work. I'd love to hear what you think!

## The truth rule

Each project card on the home page makes one claim, and the claims live in `src/content/projects.ts`. Each one has a claim-walk at `truth/<slug>.spec.ts`, which is a Playwright test that opens the live product and does exactly what the claim says.

Every night at 09:37 UTC, [`truth-nightly.yml`](.github/workflows/truth-nightly.yml) runs every walk in public GitHub Actions, so you can read every run yourself! Each walk runs at desktop size (1440 by 900) and again at phone size (390 by 844), and a claim only passes if its tests pass at both sizes.

The walks are read-only against production, and the guard in `truth/fixtures.ts` blocks any write a walk isn't allowed to make and drops analytics requests. It also fails the walk on any console error or failed request on the product's own pages. When a walk fails, the nightly job opens a GitHub issue for it, and it closes that issue as soon as the walk passes again.

## How a card hides

`truth/report.ts` turns the Playwright report into `results.json`, and the nightly job pushes that file to the `truth-results` branch. The pages render on every request and fetch the file fresh, with no cache and a 3 second timeout.

`visibleProjects` in `src/lib/visibility.ts` decides which cards show. A card shows only when its latest result is a pass of the exact claim text on the card, from the last 48 hours. So a failed walk takes its card off the page on the very next view, with no rebuild and no deploy. If I reword a claim, its card stays hidden until a walk passes on the new wording. And if the results can't load at all, you'll see a short note in place of the cards.

## Where the live numbers come from

The numbers under the hero and on `/coo` are counts and timestamps only. A launchd job on my Mac runs `scripts/publish-stats.ts` every hour, which runs a few GitHub search queries and pushes the counts to `stats.json` on the `site-stats` branch. The queries stay in a private config on my Mac, and `ops/stats-config.example.json` shows you its shape if you'd like to set up your own!

That same job on my Mac also runs `scripts/truth-freshness.ts`, because GitHub sometimes starts the nightly run hours late. It starts one nightly run when the last finished run started more than 30 hours ago, no run is queued or in progress, and no manual run was started in the last 6 hours. A run counts as finished when its walks passed or failed.

Every number carries its source and the time it was counted, and you can see both when you hover over a number! Any GitHub count more than 7 days old comes off the page. The products tile counts the cards with a fresh pass from the last 48 hours, straight from the nightly results.

## The verified page

`/verified` reads the same `results.json` as the home page and shows the latest run. It lists every claim with its status (passing, failing, stale, or not run yet), the time of its last run, and a link to that run on GitHub. Failures stay listed there, so you can see those too! The site walks itself as well, with `truth/site.spec.ts` checking that every link works, the resume PDF downloads, and nothing errors.

## Pull requests

Every pull request runs [`ci.yml`](.github/workflows/ci.yml), which checks types, runs the unit tests and the privacy scan, builds the site, and runs the site walk against that build. If a pull request changes a project's walk, that walk has to pass before the merge, and a change to `projects.ts` makes every walk block the merge. The other walks still run so their results are there to see, and they don't block the merge.

## Repo layout

- `src/app/` has the pages, the share image, the icons, `robots.txt`, and `sitemap.xml`.
- `src/components/` has the React components for each page.
- `src/content/` has the page copy, the COO case study, the project claims, and the resume.
- `src/lib/` has the logic for fetching results, deciding what's fresh, and formatting.
- `truth/` has the claim-walks, the guard they run under, and the report builder.
- `tests/` has the Vitest unit tests.
- `scripts/` has the privacy scan, the stats publisher, and the scripts that print the resume PDF and draw the favicon.
- `ops/` has the launchd job that runs the stats publisher on my Mac.
- `assets/fonts/` has the OFL fonts the share image is drawn with at build time.
- `.github/` has CI, the nightly run, and the script that picks which walks a pull request blocks on.

## Run it

You'll need Node 24 to run it yourself.

- `npm run dev` starts the dev server.
- `npm run build` and `npm start` build and serve production.
- `npm test` runs the unit tests.
- `npm run typecheck` checks types.
- `npm run walk` runs the browser walks.
- `npm run privacy` scans for private data.
- `npm run resume:pdf` prints `/resume` from a running `npm start` to `public/resume.pdf`. Run it after any change to `src/content/resume.md`, then rebuild. A unit test fails until you do.
- `npm run favicon` draws `src/app/favicon.ico` from `src/app/icon.svg`. Run it after any change to the SVG.

The 2017 to 2020 version of this site still lives at the `portfolio-2020` tag, if you're curious! If you spot anything broken, I'd really appreciate you opening an issue! Thanks again for reading, and I hope you enjoy looking around!
