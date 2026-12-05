# Rise Up 2027 website

The public site for the bootcamp: program details, the schedule for each track, how submitting works, the leaderboard, and the `bootcamp-submit` download (last section only).

It is a static site (Vite + TypeScript, no runtime dependencies). Live data comes from the same Apps Script web app the client uses, through a read-only public endpoint: `GET <web app URL>?action=site`.

## What the site shows, and where it comes from

| Section | Source |
| --- | --- |
| Countdown, week dates, open week | Sheet `weeks` tab (live). Falls back to `DEFAULT_WEEKS` in `src/content.ts` if the API can't be reached. |
| Tracks and weekly themes | `src/content.ts` (`TRACKS`). Edit there. |
| Download (last section) | The zips in `public/downloads/`, served by this site. One button per platform, the visitor's own first, with the version, sizes and a checksums link from `manifest.json`. No install steps on purpose. If the folder is empty, it falls back to `https://` links in the Sheet's `config` tab. |
| Leaderboard | Sheet `leaderboard` tab, which only **Bootcamp → Publish leaderboard…** writes. |

The endpoint never returns anything from `submissions`, `instructions`, a `ranking-week-N` tab, or Script Properties.

## Publishing a leaderboard

Nothing appears on the site until you approve it:

1. Run `bin/bootcamp-admin rank --week N …` as usual. It writes the `ranking-week-N` tab.
2. Scores are never public. The board follows the tab's `rank` column; if the lead's review changes the order, renumber `rank`.
3. To keep someone off the public board, add a `hide_public` column to `ranking-week-N` and set their row to `TRUE`. Positions are renumbered after hidden rows are removed, so nobody shares one.
4. The framework column comes from what the evaluator recorded for the submission. To correct one, add a `framework` column to `ranking-week-N` and fill in that row. A track where nobody has a framework shows no framework column.
5. In the Sheet, choose **Bootcamp → Publish leaderboard…**, enter the week, and check the preview. It lists exactly what will be public: position, GitHub login and framework, top `leaderboard_top` per track (config key, default 10). Click **OK** to publish.
6. The site picks it up within 5 minutes (publishing clears the cache, so usually at once).

To take a week down, use **Bootcamp → Unpublish leaderboard…**. Publishing a week again replaces its rows.

## Publishing a new release

After `make dist` in bootcamp-submit:

```bash
npm run downloads
```

It copies `../dist/bootcamp-submit-<version>-<platform>.zip` to `public/downloads/bootcamp-submit-<platform>.zip`, so the links stay the same for every release, and writes `manifest.json` and `SHA256SUMS.txt`. It refuses if `dist/` holds more than one version or is missing a platform. Commit the files and push to `main`; the site redeploys itself.

## Run locally

```bash
cp .env.example .env.local
```

Set `VITE_API_URL` in `.env.local` to the web app URL (ends in `/exec`), then:

```bash
npm install
```

```bash
npm run dev
```

Without `VITE_API_URL` the site still works, using the built-in schedule and showing no leaderboard.

## Deploy

The site is hosted on GitHub Pages. Every push to `main` runs `.github/workflows/pages.yml`, which builds the site under the repository's sub-path and publishes it. That takes about a minute.

The web app URL comes from the repository variable `VITE_API_URL` (Settings → Secrets and variables → Actions → Variables). It is not a secret, since it ends up in the page's JavaScript anyway. To change it, update the variable and re-run the workflow (Actions → Deploy site → Run workflow).

## Files

| File | Contents |
| --- | --- |
| `index.html` | Page structure |
| `src/content.ts` | Program copy: tracks, weekly themes, facts, how-it-works steps, commands, FAQ, default schedule |
| `src/main.ts` | Countdown, schedule table, download section, data loading |
| `src/sun.ts` | Hero sky: physically based atmospheric scattering (Rayleigh, Mie, ozone). The sun rises behind the wordmark's silhouette as you scroll. Rendered on demand, not every frame. |
| `src/terminal.ts` | The replayed `bootcamp-submit` session |
| `src/leaderboard.ts` | Rank, GitHub login and framework per week and track (no scores, no avatars) |
| `src/api.ts` | Fetches `?action=site` |
| `.github/workflows/pages.yml` | Build and deploy to GitHub Pages |

Motion respects `prefers-reduced-motion`; without WebGL2 the hero falls back to a gradient.
