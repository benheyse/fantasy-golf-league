# Site versions

How we number the website. Each version is a git tag (`v1.0.0`) and a GitHub release.

- **Patch (1.0.1):** a fix, or a small wording or style change.
- **Minor (1.1.0):** a new feature that fits the current site (for example, the 2027 Rules page or a new card).
- **Major (2.0.0):** a big change in what the site is (for example, playoffs or lineups).

The Claude Design system and site canvas get the same version label when they are updated for a release.

## 1.3.0 (December 2026)

**Stats tab** in the player profile:
- A "Most Drafted" title above the two most-picked golfers.
- New Draft Style section: Contrarian, Balanced or Chalky, whether low-owned and chalk picks paid off, golfers used, solo picks and the best low-owned pick.
- The numbers come from a new database view, `draft_styles`. It stores nothing and does not touch scoring.

## 1.2.1 (December 2026)

- New season badge beside each page heading: black, with the league golfer in a white circle and the year. Finished seasons only, as before.
- The original green badge is kept as a spare. `seasonBadge` in `site/config.js` switches between `'black'` and `'green'`.
- The design system has a Badges section in Assets that names every badge.

## 1.2.0 (December 2026)

**Stats tab** in the player profile:
- The two most-picked golfer cards moved here from Lineups. More stats will be added later.

**Lineups tab**
- A new "Event" dropdown at the top: the label in black, the tournament name in gray.
- The tournament name is now a heading above the table, with the team's finish on the same row.
- The Manual badge sits next to the heading.

## 1.1.1 (December 2026)

- In the player profile, tapping an event row in Results (Money, Wins, Top 10s) or Bonus (Winner bonus, 6/6 bonus) opens the Lineups tab on that event.
- Only tournament prizes open a lineup; segment, season, playoff and side prizes stay plain. Missed rows stay plain.

## 1.1.0 (December 2026)

**Lineups tab** in the player profile (loads only when opened):
- Two cards for the team's most-picked golfers: picks and average DK points.
- An event list (oldest first, starting on the Sony) and the team's finish that week ("DQ" for a missed week).
- That week's golfers with % drafted and DK points, and a DK points total.
- A green Winner badge for the tournament winner, and a gray Manual badge for lineups the owner typed in.
- A golfer who withdrew stays on a red row with their own points. Under it: their substitute (blue Sub badge) or a blue W/D credit row.
- A missed week says "No Lineup Submitted".

## 1.0.0 (December 2026)

The first stable version. The 2026 season is fully loaded, and the site is ready for 2027.

**Pages**
- Standings: season table with movement arrows, major winner badges, a profile tip row and the playoff line.
- Segments: one table per segment, picked with pills, with the "Top 3 are paid" line.
- Events: every published event, with Points next to Player; the other columns scroll sideways on phones.
- Schedule: the full season, posted or not, with event types, Signature Events and planned prizes.
- Rules: each season's rules from its own file, with bold text and links.

**Player profile** (tap any name on Standings)
- Overview: Position, Points and Earnings, then Results and Bonus cards.
- Results: Starts and Earnings, then Money, Wins, Top 10s and Missed lists.
- Bonus: Winner and 6/6 bonus lists.
- Slides up over 70% of a phone screen; a centered card on wider screens.

**Seasons**
- One link per season (`/2026/`, `/2027/`); the home page opens the current season.
- Past Seasons menu (closes on an outside tap or Escape); finished seasons show a green season badge.
- Pages show "No results yet" before a season's first event.

**Design**
- Every color, size and text style is a token in `design/system/project/tokens.json`.
- The design system and the site canvas in Claude Design match the live site.

**Not in 1.0:** playoffs, lineups, the 2027 rules, finished seasons saved as files.
