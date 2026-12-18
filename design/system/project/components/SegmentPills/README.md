# SegmentPills

A row of small pill buttons for choosing a segment; the selected one is filled league blue (`brand-blue`) with white text.

**Markup** (built by `pills()` in `site/ui.js`): `div.pills[role=group][aria-label]` > `button.pill.t-pill[aria-pressed]` per option.

**Tokens:** `pill-height`, `t-pill`, `space-14` / `space-22` (side padding, phone / wider), `space-8` / `space-12` (gap), `space-24` (below), `line` (border, `line-strong` on hover), `shadow-raised`, `brand-blue` + `on-brand-blue` (selected), `ink-strong` (text when not selected).

- The consumer supplies the label, the options as value/text pairs, the selected value, and what happens on tap.
- Choosing a pill changes the page address, so the choice can be shared as a link.
- Use for a few short choices. For long lists (Events) use the Picker.
- The PlayerPanel uses the same pills as tabs: `button.pill[role=tab][aria-selected]`, with 12px side padding.
