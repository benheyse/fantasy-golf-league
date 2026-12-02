# Fantasy golf league

- Audience: the owner is learning Supabase. Use plain, short language.
- `supabase/migrations/`: database. Add a new file for each change; never edit one already applied.
- `scripts/league.ts`: all league commands. `scripts/lib/parse.ts`: reads DraftKings files.
- All scoring lives in the `event_results` view. Never store calculated scores.
- Weekly work: use the `weekly-update` skill. Tests: `npm test`.
- Code must work for any league. League data goes in `league/` and `imports/`, which git ignores.
- `2026 Fantasy Golf Examples/` is reference only. `league/answer-key-2026.json` is only for comparing, never for loading.
- Event loading: Sony and Amex are published. The owner loads the 7 remaining segment 1 events one at a time, then decides on a better way for the rest of 2026. Do not build batch importing before that.
- Website: read `docs/website-plan.md`. Build in `site/` only.
- Not yet: playoffs, WD calculator, older seasons, golf data feed, prize money.
- WD rule (owner confirmed): target = top golfer's DK points x 18%, rounded to nearest 0.5. Credit = target minus the golfer's own DK points (Amex: 28.5 - 12 = 16.5). Save the credit with `wd`; never change the golfer's DK points. Every team with that golfer gets it. The 27% no-cut version and withdrawals above the target are not confirmed yet.
