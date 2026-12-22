# PlayerPanel

The player profile: a panel that slides up from the bottom on phones (a centered card on wider screens). Five tabs: Overview, Results, Bonus, Lineups and Stats.

**Markup** (built by `openSheet()` in `site/sheet.js`): `dialog.sheet > .sheet-grip` + `button.sheet-close` (an SVG ✕) + `.sheet-top` + `.sheet-body`.
- `.sheet-top` stays put: `header.sheet-head > h2.t-sheet-title` (team name, then any major winner badges), then `div.tabs.sheet-nav[role=tablist] > button.t-tab[role=tab][aria-selected]` (the PageTabs look: on phones the five tabs share the width; on wider screens they start at the left, `space-24` apart).
- `.sheet-body` scrolls and holds one `div[role=tabpanel]` per tab; closed tabs are `hidden`.

**Cards.** Every card has `card` gray, `radius-xl` corners and `space-12` padding. Every gap between cards is `space-12`.
- `statTiles()`: `div.stat-cards.three > div.stat-tile`, one centered number (`.stat-value.t-card-stat`) over a small label (`.stat-unit.t-card-unit`). Padding is `space-22` above and below.
- `statCards()`: `div.stat-cards > button.stat-card` × 2: `span.stat-card-head.t-sheet-stat` (title + chevron), then one `span.stat-card-body` per number (`span.stat-card-icon` blue tile + number + label). Tapping a card opens its tab.
- `summaryCards()`: `div.stat-cards > section.summary-card`: centered title (`h3.t-sheet-stat`), a thin line, then one or two numbers (`.summary-stats`).

**Pills and lists.** `pillTabs()`: `section.sheet-section` (thin line on top, `space-16` above and below it) `> div.pills[role=tablist]` (SegmentPills look, centered, `space-12` side padding), then the open pill's list: a LeaderboardTable with `space-12` row padding, `t-sheet-cell` rows (medium weight) and a `t-detail-total` Total row, and a Pos column `sheet-rank-width` wide, or `p.sheet-empty.t-small`. A Total row goes in `tfoot`.

**What each tab shows**
- Overview: tiles for Position, Points (season total) and Earnings; then the Results and Bonus cards.
- Results: Starts (events played, missed) and Earnings; pills Money, Wins, Top 10s, Missed. A win also counts as a top 10. Money spells out "Segment 1" (stored as "Seg 1") and says "Playoffs" for "Final". Wins lists Date first.
- Bonus: Winner and 6/6 (events, points); pills Winner bonus and 6/6 bonus.
- Event rows open their lineup: tapping a row in Money (tournament prizes only), Wins, Top 10s, Winner bonus or 6/6 bonus opens the Lineups tab on that event. These rows are `tr.tappable` with the event name in a `button.row-open`, and look like any other row (no chevron, by the owner's choice). Segment, season, playoff and side prizes and Missed rows stay plain. There is no back link; the panel tabs go back, and each tab keeps its open pill.
- Stats: two groups, each a `cardGroup()` (`section.card-group > h3.t-sheet-heading`, then cards `space-12` apart; the second also has `.sheet-section` for its thin line).
  - Most Drafted: two summary cards for the team's two most-picked golfers (golfer name; Picks and average DK points; a tie goes to the higher average).
  - Draft Style, from the `draft_styles` view: `scaleCard()` (Contrarian, Balanced or Chalky, the share of low-owned picks, and a `brand-blue` dot `scale-dot-size` wide on a `grip` line; the ends are the league's highest and lowest low-owned share, with that player's name ("2 tied" if shared): the % in `ink-strong` on the outside edge, the name in `ink-muted`); `verdictCards()` for Low-owned picks and Chalk picks (`span.verdict`: "Paid off" `move-up`, "Backfired" `move-down`, "Broke even" `ink-muted`; then two short lines, "3.9 DK pts" / "better per pick"); two `statTiles()` (Golfers used, Solo picks); `highlightCard()` for the best low-owned pick; `cardNote()` with the definitions, under a thin line.
  - Low owned = on 3 or fewer teams that week. Chalk = on 25% or more (the view calls these rare and popular). Use the league's ownership words, not "rare", "popular" or "long shot".
- Lineups (Lineups and Stats load together, the first time either is opened). First `div.picker.labeled-picker.t-picker`: a white pill with `shadow-raised`, the label "Event" in `ink-strong`, the chosen event in `ink-muted` and a down arrow; an invisible `select` covers it, so a tap opens the device's own list (events oldest first, the first one selected). Under it `div.lineup-title`: `h3.t-sheet-heading` (event name, then a `span.badge.lineup-badge.manual-badge.t-tag` "Manual" in `ink-muted` / `surface`, only for a lineup the owner typed in) on the left, and `p.lineup-finish.t-small` ("Finish: T5", the team's league finish that week, `ink-strong`; "DQ" for a missed week) on the right. A missed week shows "No Lineup Submitted" instead of a table. Then the lineup table: Golfer, Drafted (whole %), DK pts, sorted by points, and a `tfoot` row "DK points" (the column's sum: DK score plus W/D points, the Adjusted score on Events).
  - The tournament winner gets a `span.badge.lineup-badge.t-tag` "Winner" (`accent` / `on-accent`) after the name.
  - A golfer who withdrew keeps their row, `tr.wd` (all `move-down` red), with their own DK points. Under it: their substitute's row (black, a `.sub-badge` "Sub" badge in `brand-blue` / `on-brand-blue`, Drafted "–", the substitute's points) or a `tr.credit` "W/D credit" row (all `brand-blue`, Drafted "–", points as "+19").

**Tokens:** `scale-dot-size`, `surface`, `radius-xl`, `shadow-sheet`, `scrim`, `sheet-max` (width), `sheet-height-phone` (height on phones, 70% of the screen), `sheet-height` / `sheet-max-height` (height on wider screens: the smaller of the two), `grip` + `grip-width`/`grip-height`/`radius-xs`, `shadow-raised` (close), `card` / `card-hover`, `brand-blue` + `on-brand-blue` + `radius-tile` + `card-icon-size` (icon tile, 18px icon), `line` + `border-hairline`, `ink-strong` (numbers), `ink-muted` (labels, empty note), `move-up` / `move-down` / `ink-faint` (movement; `move-down` also marks a withdrawn golfer), `accent` / `on-accent` (Winner badge), `t-tag` (lineup badges), `space-2`…`space-52`.

- Opens when a player row is tapped. Closes with the ✕, Esc, a tap outside, or a page change.
- The panel keeps one height on every tab, so it doesn't jump.
- A prize with no place (such as a side prize) shows – under Pos and its full words under Event.
- Say "6/6", not "No Cut", for the all-six-made-the-cut bonus.
- All four Results pills must fit on one line on a 375px phone.
- New per-player features go here, so tables can stay narrow on phones.
- The preview shows all five tabs one above the other, without motion.
