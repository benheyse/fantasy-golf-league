# Badges

Five kinds of badge. Use these names when asking for a change, so the right one changes and the others stay the same.

| Badge | Looks like | Means | Where |
|---|---|---|---|
| **Season badge** | Black pill, league golfer in a white circle, "2026" | The season is finished | Beside each page's first heading |
| **Winner badge** | Small green, "Winner" | This golfer won the tournament | Player profile > Lineups, after the golfer |
| **Sub badge** | Small blue, "Sub" | This golfer replaced one who withdrew | Player profile > Lineups, after the golfer |
| **Manual badge** | Small gray, "Manual" | The owner typed this lineup in | Player profile > Lineups, after the event name |
| **Major winner badge** | The major's own logo | This team won that event | After the team name, on Standings and at the top of the player profile |

The Major winner badge has five logos: The Players, Masters, PGA Champ, U.S. Open and The Open.

## Easy to mix up

- **Season (green spare) and Winner** are both green (`accent`), but they are separate. Season is bigger and shows a year. Winner is small and sits in a lineup.
- **Winner and Major winner** are about different people. Winner is a golfer who won the real tournament. Major winner is a team that won that week in our league.

## For building

| Badge | Classes | Fill and text | Text style |
|---|---|---|---|
| Season (in use) | `season-badge t-season-badge` | `ink-strong`, `surface`; tile `brand-blue`, `on-brand-blue` | `t-season-badge` (11.7px, 13.5px wide) |
| Season, green (spare) | `badge heading-badge t-badge` | `accent`, `on-accent` | `t-badge` (12px) |
| Winner | `badge lineup-badge t-tag` | `accent`, `on-accent` | `t-tag` (9px) |
| Sub | `badge lineup-badge sub-badge t-tag` | `brand-blue`, `on-brand-blue` | `t-tag` (9px) |
| Manual | `badge lineup-badge manual-badge t-tag` | `ink-muted`, `surface` | `t-tag` (9px) |
| Major winner | `major-badge` (add `large` for the PGA logo) | Logo's own colors | None (it is a picture) |

- The Season badge has two looks: black (`season-badge.png`, in use) and the original green (`season-badge-green.png`, spare). To switch the site, set `seasonBadge` in `site/config.js` to `'black'` or `'green'`. SeasonTitle has the markup for both.
- Winner, Sub, Manual and the green Season badge share `.badge` (corners `radius-sm`, capitals). To restyle one, change only its own class (`heading-badge`, `lineup-badge`, `sub-badge` or `manual-badge`), never `.badge`. `lineup-badge` is shared by Winner, Sub and Manual.
- The Season (both), Winner, Sub and Manual badges here are pictures, all at the same scale. The real ones are drawn by the site's CSS. After a badge changes, run `npm run badges` to redo the pictures.

## Not badges

- The round golfer button at the top left opens the past seasons menu (see TopBar).
- The red "Signature Event" words on Schedule are a text style, `t-signature`.
