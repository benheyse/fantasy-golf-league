# ScheduleList

The Schedule tab: every event of a season in date order, posted or not. Read only: no results and nothing to tap.

**Markup** (built by `site/pages/schedule.js`): `.table-wrap.schedule > table` with four columns.
- **Event:** `"13. Masters"` (numbered like the Events picker). A Signature event adds `span.tag.t-signature` "Signature Event" under the name, in Dancing Script.
- **Date:** the start date only (`Apr 9`).
- **Type:** Cut, No Cut or Mini Cut.
- **Prizes:** one `span.prize` per line (`1st $150`) in `accent` green, `TBD` when the amount is not decided, `–` when the event does not pay.
- After each segment's last event, a MessageRow: `End of Segment 1 · 1st $250 · 2nd $125 · 3rd $75`. On phones the prizes (`span.seg-prizes`) drop to a second line and the ` · ` before them (`span.seg-sep`) is hidden.

**Tokens:** `t-schedule-cell` / `t-schedule-cell-wide` (event, date and type: 2px under the other tables), `t-signature` + `signature-red` (Signature Event tag, 11px script), `t-schedule-prize` / `t-schedule-prize-wide` + `accent` (event prize amounts: 3px under the cells, green; the segment row stays plain), `space-2` (gap above the tag), plus the LeaderboardTable tokens for the table itself.

- Data: `season_schedule(year)` (all events, plan only) and `planned_prizes` (blank amount = TBD). Loaded from the owner's sheet with `schedule FILE --year`.
- Built to fit a 375px phone without scrolling sideways: there is no separate # column, dates show the start day only, and long event names wrap.
