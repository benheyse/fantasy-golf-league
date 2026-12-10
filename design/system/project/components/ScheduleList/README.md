# ScheduleList

The Schedule tab: every event of a season in date order, posted or not. Read only: no results and nothing to tap.

**Markup** (built by `site/pages/schedule.js`): `.table-wrap.schedule > table` with three columns.
- **Event:** `"13. Masters"` (numbered like the Events picker). A Signature event adds `span.tag.t-tag` "Signature Event" under the name.
- **Dates:** short dates (`Apr 9–12`, or `Jan 29–Feb 1` across months), with the type under them in `span.type.t-tag` (Cut, No Cut or Mini Cut).
- **Prizes:** one `span.prize` per line (`1st $150`), `TBD` when the amount is not decided, `–` when the event does not pay.
- After each segment's last event, a MessageRow: `End of Segment 1 · 1st $250 · 2nd $125 · 3rd $75`.

**Tokens:** `signature-red` (Signature Event tag), `ink-muted` (type), `t-tag` (tag and type), `space-2` (gap above the tag and type), plus the LeaderboardTable tokens for the table itself.

- Data: `season_schedule(year)` (all events, plan only) and `planned_prizes` (blank amount = TBD). Loaded from the owner's sheet with `schedule FILE --year`.
- Built to fit a 375px phone without scrolling sideways: there is no separate # column, long event names wrap, and the type sits under the dates.
