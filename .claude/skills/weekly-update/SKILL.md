---
name: weekly-update
description: Load a weekly DraftKings contest file, record the winner, cut bonuses and withdrawals, and publish results. Use whenever the user gives a contest CSV or says to update, score, fix, or publish a week.
---
# Weekly update

The database does all math. Never calculate or type in scores yourself. Run commands with `npm run league -- ...`; run it alone for help.

Contest files live in `imports/YEAR/Segment N/`, named `C1 Event`, `C2 Event`, and so on. Skip files starting with `~$`.

1. **Get:** the file, event name, start and end dates, segment, and whether it is a major or Players (`--chart Major`) and has a cut. Never guess a date. Past dates are fine.
2. **Preview** the file. Stop on any problem. Ask about every unknown username or odd golfer name, then use `username` or `alias`. Check new golfers for misspelled duplicates.
   - **Manual entry** (someone who can't use DraftKings): take the lineup from chat. Write it beside the contest file, like `imports/2026/Segment 1/C2 Amex manual.json`, and add `--manual` to preview and save. Format: `[{"username":"", "replaces":"name in the file, if different", "score":0, "golfers":[{"name":"Full Name","points":0}]}]`. Give `points` only for golfers nobody else picked (DraftKings leaves them out). Ask for full golfer names.
   - If the stated winner isn't in the golfer list, ask to confirm before using `--note new`.
3. **Save** it. It stays a private draft.
4. **Ask, all at once:** Who won the tournament? Which teams had 6 of 6 make the cut? (Skip if no cut.) Any withdrawals: unqualified or qualified, and which teams used a substitute? "None" is fine. Use `wd ... floor`, `wd ... unqualified` and `replace`; show the floor math before publishing.
   - Never fill these in from the 2026 answer key.
   - If nobody drafted the winner, use `--note new`.
5. **Record** with `winner`, `cut` (always the full list), `wd`, and `bonus`. Read back any CHECK warning.
6. **Show** the full table. For 2026 weeks, then run `node --env-file=.env scripts/compare.ts "Event"` and explain each difference before going on.
7. **Publish** only after the user says to publish this event. To fix a published week: ask, `unpublish`, fix, show, ask, publish.
8. Run `backup`.
9. **Prize money:** if this week paid out (or a segment ended), ask who won how much and record it with `money TEAM AMOUNT "Reason" --year --date --event "Event"` (or `--segment N`). Check it against the finishes. Split ties = one line each.

Never print or ask for the secret key.
