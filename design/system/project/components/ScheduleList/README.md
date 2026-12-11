# ScheduleList

The Schedule tab: every event of a season in date order, posted or not. Read only: no results and nothing to tap.

**Markup** (built by `site/pages/schedule.js`): `.table-wrap.schedule > table` with three columns.
- **Event:** `"13. Masters"` (numbered like the Events picker). A Signature event adds `span.tag.t-signature` "Signature Event" under the name, in Dancing Script.
- **Date:** the start date only (`Apr 9`), with the type under it in `span.type.t-tag` (Cut, No Cut or Mini Cut).
- **Prizes:** one `span.prize` per line (`1st $150`), `TBD` when the amount is not decided, `–` when the event does not pay.
- After each segment's last event, a MessageRow: `End of Segment 1 · 1st $250 · 2nd $125 · 3rd $75`.

**Tokens:** `t-schedule-cell` / `t-schedule-cell-wide` (event, date and prizes: 2px under the other tables), `t-signature` + `signature-red` (Signature Event tag), `t-tag` + `ink-muted` (type), `space-2` (gap above the tag and type), plus the LeaderboardTable tokens for the table itself.

- Data: `season_schedule(year)` (all events, plan only) and `planned_prizes` (blank amount = TBD). Loaded from the owner's sheet with `schedule FILE --year`.
- Built to fit a 375px phone without scrolling sideways: there is no separate # column, long event names wrap, and the type sits under the date.
