# ScorecardList

A list of label / value rows under a heavy black rule, styled after a golf scorecard.

**Markup** (built by `block()` in `site/pages/rules.js`): `dl.details > dt` / `dd` pairs with the Rules page's text styles.

**Tokens:** `border-rule` + `ink-strong` (top rule), `line` + `border-hairline` (row lines), `ink-muted` (labels, capitals from the component), `space-12` (row padding).

- The consumer supplies the label / value pairs.
- Used on the Rules page. The PlayerPanel uses tables instead.
