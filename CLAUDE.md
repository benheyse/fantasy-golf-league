# Fantasy golf league

- Audience: the owner is learning Supabase. Use plain, short language.
- `supabase/migrations/`: database. Add a new file for each change; never edit one already applied.
- `scripts/league.ts`: all league commands. `scripts/lib/parse.ts`: reads DraftKings files.
- All scoring lives in the `event_results` view. Never store calculated scores.
- Weekly work: use the `weekly-update` skill. Tests: `npm test`.
- Code must work for any league. League data goes in `league/` and `imports/`, which git ignores.
- `2026 Fantasy Golf Examples/` is reference only. `league/answer-key-2026.json` is only for comparing, never for loading.
- Event loading: segment 1 is published (9 events, December 3, 2026). Segments 2 and 3 are loaded in the data-upload chat, not the website chat. Plan: the owner adds files, dates and manual lineups; Claude checks each file and saves it as a draft; Claude enters winner, No Cut teams and withdrawals from the owner's answers (owner did Valspar and Houston in Supabase to learn; from Valero on, Claude does it); Claude compares; then publish one at a time, only after the owner says so. No batch tools.
- Website: read `docs/website-plan.md`. Build in `site/` only.
- Not yet: playoffs, WD calculator, older seasons, golf data feed, prize money.
- WD rule (owner confirmed 2026-12-04; full rules in `league/rules/`): the owner says for each withdrawn golfer: unqualified, or qualified plus any substitutes. Unqualified = 0 (`wd "Golfer" unqualified`). Qualified, no substitute = floor: 18% (cut week) or 27% (no-cut week) of the TOURNAMENT WINNER's DK points (always the winner, even if someone scored more), rounded to nearest 0.5, minus the golfer's own points (`wd "Golfer" floor`; add --points if nobody drafted the winner). Qualified with substitute = substitute's DK points replace the withdrawn golfer's (`replace TEAM "Withdrawn" "Sub"`; --points if nobody drafted the sub). Substitutes count for the winner bonus and No Cut. Never change DK points. Keep it simple: don't ask for types or timestamps. Segment 1 2026 used the old rule (top golfer, typed credits); leave those as they are.
- "No Cut" teams or bonus = all 6 golfers made the cut (owner's term).
- Open reminders are in `league/to-do.md`. Read it at the start of data work and remind the owner.
- Segment 1 is done, so website features may start. Work in the rounds in `league/2026-build-plan.md`. The website chat builds in `site/` only and never changes scores or the database.
- `withdrawal_exceptions`: one-off override that skips one team's withdrawal credit. Used once, for Amex 2026. Don't use it again unless the owner asks. Leave it out of the shared starter kit.
- The GitHub repo is public. Never commit team names, league files, `League Sharing Advice*`, or `.env`. Website is served from the `gh-pages` branch.
- Points never carry over. Each season stands alone (owner confirmed).
