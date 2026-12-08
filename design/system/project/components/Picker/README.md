# Picker

A pill-shaped dropdown for choosing an event (Segments uses SegmentPills), with a label inside the pill.

**Markup** (built by `picker()` in `site/ui.js`): `label.picker.t-button` containing the label text and `select.t-small`. On Events it is followed by `p.detail.t-small` (dates and segment).

**Tokens:** everything from PillButton, plus `ink-muted` (selected value and date line), `space-16` (below), `space-4`/`space-20` (date line).

- The consumer supplies the label, the options as value/text pairs, the selected value, and what happens on change.
- Changing the picker changes the page address, so the choice can be shared as a link.
