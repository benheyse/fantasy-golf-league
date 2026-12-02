# Doing it yourself in Supabase

Open your project at supabase.com, then click **Table Editor** on the left. A table is like a spreadsheet tab. Double-click a cell to change it.

**First, make sure the event says `draft`:** open `events` and find the `status` column. Note the event's `id`. Use it to filter other tables so you only see that week.

| I want to... | Table | What to change |
|---|---|---|
| Set the tournament winner | `events` | Find the golfer's `id` in `golfers`. Put it in `winner_golfer_id` |
| Give the 6-of-6 bonus | `entries` | Filter `event_id` to your event. Turn on `all_made_cut` for each team |
| Add withdrawal points | `withdrawals` | Find the golfer in `event_golfers` (filter by event) and copy its `id`. Insert a row with that as `event_golfer_id`, plus `points` |
| Add or take away points | `bonus_awards` | Insert a row: `entry_id` (the team's `id` in `entries`), `points`, `note`. Negative is a penalty |
| Change the point chart | `point_chart_rows` | Edit `points`. **This changes every event using that chart.** For new events only, make a new chart |
| Change bonus amounts | `bonus_rules` | Edit `points`. Only events added later change |
| Publish | `events` | Change `status` from `draft` to `final` |

**See the results:** open `event_results`, `season_standings`, or `segment_standings`. They are calculated for you, so do not edit them. Standings include published events only.

**Don't** delete rows from `events`, `entries`, or `members`, and don't change any `id`. If you're unsure, ask Claude first.
