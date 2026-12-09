# Picker

A pill-shaped dropdown for choosing an event (Segments uses SegmentPills), with a small label above it.

**Markup** (built by `picker()` in `site/ui.js`): `div.field > label.field-label.t-label[for]` (e.g. "Select Event") + `span.picker > select.t-small`. On Events it is followed by `p.detail.t-small`: dates and segment, then a line break and "Winner: " with the golfer in `span.winner`.

**Tokens:** everything from PillButton, plus `ink-muted` (label, selected value and date line), `space-8` (under the label), `space-16` (below the pill), `space-4`/`space-20` (date line), `brand-blue` (winner name).

- The consumer supplies the label, the options as value/text pairs, the selected value, and what happens on change. Options keep the week number ("11. Houston Open") so people can find an event.
- The winner comes from the event's `winner_golfer_id` (read with the schedule).
- Changing the picker changes the page address, so the choice can be shared as a link.
