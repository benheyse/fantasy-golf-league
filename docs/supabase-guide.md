# Doing it yourself in Supabase

Open your project at supabase.com, then click **Table Editor** on the left. A table is like a spreadsheet tab. Double-click a cell to change it.

**First, make sure the event says `draft`:** open `events` and find the `status` column. Note the event's `id`. Use it to filter other tables so you only see that week.

| I want to... | Table | What to change |
|---|---|---|
| Set the tournament winner | `events` | Find the golfer's `id` in `golfers`. Put it in `winner_golfer_id` |
| Give the 6-of-6 bonus | `entries` | Filter `event_id` to your event. Turn on `all_made_cut` for each team |
| Add withdrawal points | `withdrawals` | Find the golfer in `event_golfers` (filter by event) and copy its `id`. Insert a row with that as `event_golfer_id`, plus `points`: the floor (18% cut week, 27% no-cut week, of the winner's DK points, rounded to 0.5, minus the golfer's own points), or 0 if unqualified |
| Give one team a substitute | `replacement_golfers` | Insert a row: `event_id`, `entry_id` (the team's `id` in `entries`), `withdrawn_event_golfer_id` and `replacement_event_golfer_id` (both from `event_golfers`, filtered by event), and a `note`. The substitute's DK points replace the withdrawn golfer's. If nobody drafted the substitute, ask Claude |
| Add or take away points | `bonus_awards` | Insert a row: `entry_id` (the team's `id` in `entries`), `points`, `note`. Negative is a penalty |
| Change the point chart | `point_chart_rows` | Edit `points`. **This changes every event using that chart.** For new events only, make a new chart |
| Change bonus amounts | `bonus_rules` | Edit `points`. Only events added later change |
| Publish | `events` | Change `status` from `draft` to `final` |
| Record prize money | `payouts` | Insert a row: `season_id`, `member_id`, `amount`, `kind` (event, segment, final, playoff or side), `reason` (shown on the site, e.g. "Masters - 1st"), `won_on`. Add `event_id` or `segment` if it fits. A split prize = one row per person. Totals are in `money_won` |

**See the results:** open `event_results`, `season_standings`, or `segment_standings`. They are calculated for you, so do not edit them. Standings include published events only.

**Don't** delete rows from `events`, `entries`, or `members`, and don't change any `id`. If you're unsure, ask Claude first.
