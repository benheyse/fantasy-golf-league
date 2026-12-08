# Fantasy golf league

- Audience: the owner is learning Supabase. Use plain, short language.
- `supabase/migrations/`: database. Add a new file for each change; never edit one already applied.
- `scripts/league.ts`: all league commands. `scripts/lib/parse.ts`: reads DraftKings files.
- All scoring lives in the `event_results` view. Never store calculated scores.
- Weekly work: use the `weekly-update` skill. Tests: `npm test`.
- Code must work for any league. League data goes in `league/` and `imports/`, which git ignores.
- `2026 Fantasy Golf Examples/` is reference only. `league/answer-key-2026.json` is only for comparing, never for loading.
- Event loading: the 2026 regular season is done (all 28 events published December 4, 2026; season and segment totals match the 2026 site). For new events (2027), use the `weekly-update` skill: the owner adds the file, dates and manual lineups and answers winner, No Cut teams and withdrawals; Claude checks the file, saves a draft, enters everything, compares, and publishes only events the owner names. No batch tools.
- Website: read `docs/website-plan.md`. Build in `site/` only. Design values live only in `design/system/project/tokens.json`; run `npm run design` after changes. Site copy for Claude Design: `npm run snapshot` (writes to `league/site-canvas/`). Handoff: `docs/design-workflow.md`. No one-off values.
- Not yet: playoffs, WD calculator, older seasons, golf data feed.
- Prize money: `payouts` table (one row per prize per person; a split prize = one row each) and `money_won` view (totals). Typed from the owner's answers with `money TEAM AMOUNT "Reason" --year --date [--event | --segment | --kind final|playoff|side]`; never calculated from points. Public, by the owner's choice. Where it shows on the site: the owner will give requirements later.
- WD rule (owner confirmed 2026-12-04; full rules in `league/rules/`): the owner says for each withdrawn golfer: unqualified, or qualified plus any substitutes. Unqualified = 0 (`wd "Golfer" unqualified`). Qualified, no substitute = floor: 18% (cut week) or 27% (no-cut week) of the TOURNAMENT WINNER's DK points (always the winner, even if someone scored more), rounded to nearest 0.5, minus the golfer's own points (`wd "Golfer" floor`; add --points if nobody drafted the winner). Qualified with substitute = substitute's DK points replace the withdrawn golfer's (`replace TEAM "Withdrawn" "Sub"`; --points if nobody drafted the sub). Substitutes count for the winner bonus and No Cut. Never change DK points. Keep it simple: don't ask for types or timestamps. Segment 1 2026 used the old rule (top golfer, typed credits); leave those as they are.
- "No Cut" teams or bonus = all 6 golfers made the cut (owner's term).
- Open reminders are in `league/to-do.md`. Read it at the start of data work and remind the owner.
- Next: website features (website chat, `site/` only; never changes scores or the database), then 2027 setup and the starter kit. Status and history: `league/2026-build-plan.md`.
- `withdrawal_exceptions`: one-off override that skips one team's withdrawal credit. Used once, for Amex 2026. Don't use it again unless the owner asks. Leave it out of the shared starter kit.
- The GitHub repo is public. Never commit team names, league files, `League Sharing Advice*`, or `.env`. Website is served from the `gh-pages` branch.
- Points never carry over. Each season stands alone (owner confirmed).
