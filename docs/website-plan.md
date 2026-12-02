# Website plan

**Status: not designed or built. Talk with the owner first. Do not build until they say so.**

## Decided
- One website, one set of code, one link per season (`/2026`, `/2027`). The home page goes to the current season. A "Past Seasons" menu links them. Each season may have its own colors and logo later.
- The original 2026 site and 2026 playoff site stay as they are. Link to the original 2026 site.
- Start clean. Do not copy the 2026 design or code; `2026 Fantasy Golf Examples/` is reference only.
- Clean, minimal, split into small areas that are easy to change. Add features over time.
- Reads live from Supabase, so publishing an event updates the site.
- Works for any league: names, colors, and links go in a config file.
- Season 2026 has real data. 2027 is not set up yet.

## Suggested first version (not agreed yet)
1. Standings: rank, team, points, wins, missed weeks
2. Events: each team's finish, points, and bonuses
3. Lineups: pick a team to see its six golfers
Phones first. No prize money, beer tracker, charts, or themes yet.

## Ask the owner
- Which three 2026 features did people use most?
- Phone or computer? DraftKings usernames or real names? What look?
- Can the test site be public with only a few events loaded?
- GitHub link or own domain? Where is the original 2026 site's link?
- Finished seasons: save results as files with the site, so pages work when the free Supabase project pauses?

## Data
Use only the public (publishable) key and these views:
| View | Use |
|---|---|
| `season_standings` | Season ranks and totals. Filter by `year` |
| `segment_standings` | Same, per `segment` |
| `schedule` | Events, dates, week number |
| `event_results` | One row per team per event, with points and bonuses |
| `lineups` | Golfers each team picked |

- The public sees published events only. Supabase returns at most 1,000 rows per request, so filter or page.
- Get the publishable key from the Supabase tools. The project address is the `SUPABASE_URL` line in `.env`.
- **Never read, print, or use the secret key in the website.**
- `drafted_pct` is DraftKings' number and does not count manual entries.

## Working alongside event loading
- Another session loads events into Supabase at the same time. Build in `site/` only.
- Ask before changing the database, `scripts/`, or migrations.
