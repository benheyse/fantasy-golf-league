# Picker

A pill-shaped dropdown for choosing an event (Segments uses SegmentPills). On Events it sits in the title row, on the same line as the season badge.

**Markup** (built by `picker()` in `site/ui.js`): `div.field > label.sr-only[for]` (e.g. "Select Event", heard by screen readers, not shown) + `span.picker > select.t-small`. The Events page hands it to the page frame (`site/app.js`), which puts it right after the badge and adds `title-with-picker` to `.inner.title` (flex row: badge left, picker right, centered, `space-12` gap). With no badge (active seasons) the picker sits alone at the left.

The event's date line (`p.detail.t-event-detail`, 12px on phones and 14px from `breakpoint-wide`: dates and segment, then a line break and "Winner: " with the golfer in `span.winner`) sits inside the results table's `caption`, under "<Event> results", `space-4` below it.

**Tokens:** everything from PillButton, plus `ink-muted` (selected value and date line), `t-event-detail` / `t-event-detail-wide` (date line), `space-12` (gap beside the badge), `space-4` (date line under the event name), `brand-blue` (winner name).

- The consumer supplies the label, the options as value/text pairs, the selected value, and what happens on change. Options keep the week number ("11. Houston Open") so people can find an event.
- The winner comes from the event's `winner_golfer_id` (read with the schedule).
- Changing the picker changes the page address, so the choice can be shared as a link.
