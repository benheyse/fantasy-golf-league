# PillButton

The rounded button used for every control: menu triggers, pickers, actions and the round close button.

**Markup:** any `button`, `summary` or `.picker` with the `t-button` class. The round close button is `button.sheet-close` holding an SVG ✕ (`icon(icons.close)` in `site/sheet.js`); no border, `ink-strong` icon.

**Tokens:** `control-height`, `radius-pill`, `border-hairline` + `line` (rest), `line-strong` (hover), `surface`, `ink`, `space-8` (gap), `space-18` (sides), `shadow-raised` (close button), `focus-width` + `focus-ring` (keyboard focus).

- One button style for the whole site. If a new feature needs a different kind (for example a filled primary button), add it to the design system first as a variant.
- Keyboard focus shows the soft `focus-ring` halo; mouse clicks show nothing.
