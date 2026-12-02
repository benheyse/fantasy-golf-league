# Fantasy golf league

Run a season-long fantasy golf league on weekly DraftKings contests. Scores live in Supabase.

1. Install Node 22.18 or newer, then run `npm install`
2. Create a free Supabase project and run each file in `supabase/migrations/`, in order
3. Copy `.env.example` to `.env` and fill it in
4. Copy `league/example.json` to `league/2027.json`, add your members, and run `npm run league -- setup league/2027.json`
5. Each week, follow `.claude/skills/weekly-update/SKILL.md`, or just ask Claude Code

Run `npm test` to check everything.
