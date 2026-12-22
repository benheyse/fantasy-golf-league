# Website plan

**Status: first version is in `site/`. Public link: https://benheyse.github.io/fantasy-golf-league/2026/. GitHub shows the `gh-pages` branch, which holds a copy of `site/`. To update it: commit, then `git subtree push --prefix site origin gh-pages`.**

## Decided
- One website, one set of code, one link per season (`/2026`, `/2027`). The home page goes to the current season. A "Past Seasons" menu links them. Each season may have its own colors and logo later.
- The original 2026 site and 2026 playoff site stay as they are. Link to the original 2026 site.
- Start clean. Do not copy the 2026 design or code; `2026 Fantasy Golf Examples/` is reference only.
- Clean, minimal, split into small areas that are easy to change. Add features over time.
- Reads live from Supabase, so publishing an event updates the site.
- Works for any league: names, colors, and links go in a config file.
- Season 2026 has real data. 2027 is the current season (home page opens it, owner Dec 15); 2026 is reached from the Past Seasons menu and shows the green "2026 Season" badge. Before its first event, every page says "No results yet" (Schedule shows the full schedule).
- Rules tab: each season's rules are in `site/<year>/rules.js` (format explained at the top of the 2026 file). To start 2027, copy the 2026 file into `site/2027/` and edit it. No team names in it: the repo is public.

## First version (owner's answers, 2026-12-02)
- Goal: prove the Supabase data works for standings and week history.
- Include: season standings, segment standings, events (week history). Published events only.
- Leave out: lineups, stats, beer tracker, playoffs, and other extras.
- Most people will use phones (owner, 2026-12-04). Design for phones first. The look follows the PGA Tour leaderboard.
- Names: as saved in the database.
- Host on a public GitHub link now, with a "Partial results" note.
- Look: clean and simple. The owner would like the 2026 look, unless its design file is messy. It is, so keep it simple for now.
- Original 2026 site: https://benheyse.github.io/2026-golf-league/

## Roadmap
- Done (Dec 2026): presentation review and design cleanup (design system in Claude Design), phone layout, player profile, major winner badges.
- Lineups: the owner has a different goal for this and will plan it separately.
- Finished seasons saved as files, after 2026 is fully loaded. Until then, show a clear message if data can't load.

## Data
Use only the public (publishable) key and these views:
| View | Use |
|---|---|
| `season_standings` | Season ranks and totals. Filter by `year` |
| `segment_standings` | Same, per `segment` |
| `schedule` | Events, dates, week number |
| `event_results` | One row per team per event, with points and bonuses |
| `lineups` | Golfers each team picked |
| `draft_styles` | One row per team per season for Draft Style on the Stats tab: style, low-owned and chalk picks and how they did. Definitions are at the top of its newest migration (it calls low owned "rare" and chalk "popular") |
| `money_won` | Prize money per team per season: `rank`, `total`, `payouts` (count). Filter by `year` |
| `payouts` (table) | Each prize: `member_id`, `amount`, `kind` (event, segment, final, playoff, side), `reason`, `won_on`, `event_id`, `segment` |

- The public sees published events only. Supabase returns at most 1,000 rows per request, so filter or page.
- Get the publishable key from the Supabase tools. The project address is the `SUPABASE_URL` line in `.env`.
- **Never read, print, or use the secret key in the website.**
- Prize money is public. Where it goes on the site is not decided yet: wait for the owner's requirements.
- `drafted_pct` is DraftKings' number and does not count manual entries.

## Working alongside event loading
- Another session loads events into Supabase at the same time. Build in `site/` only.
- Ask before changing the database, `scripts/`, or migrations.
