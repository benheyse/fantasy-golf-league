# Design workflow (Claude Code ⇄ Claude Design)

There are two things in Claude Design. Claude Code knows both links.

- **Design system** ("Fantasy Golf League"): tokens (colors, type, spacing, lines)
  and component cards. A copy of `design/system/project/`.
- **Site canvas** ("Fantasy Golf League site"): an exact copy of the real site, with
  real data, on phone (390px) and desktop (1280px) artboards: Standings, Segments,
  Events, Schedule, Rules and each tab of the player panel. Made by `npm run snapshot` into
  `league/site-canvas/project/` (git ignores it: it holds team names).

The canvas uses the site's real CSS and class names, so it looks exactly like the site.

## The rules that keep the code clean

- Every color, size, space, radius, shadow and line width is a token. `site/style.css`
  only uses `var(--token)`.
- Text styling is only the `t-*` type styles (classes on the markup). No font sizes or
  weights in `style.css`. A `-wide` style replaces its base style on screens 601px and up.
- `npm run design` rebuilds the CSS from the tokens and checks `style.css`. It fails on a
  typed color, font setting or length, an unknown token, or an unknown `t-*` class.
  A real exception needs a `token-exempt` comment on its line.
- When a design change has no token, we add a token. We do not add a one-off value.
- Edits on the canvas are read as design intent, never copied as-is. A change made on
  one table row means "all rows"; a padding change on the phone header means "the
  header's padding on phones".

## 1. Code → Design (Claude Code)

1. `npm run design` (refreshes the design system copy).
   If a badge changed, also `npm run badges` (its pictures in Assets > Badges).
2. `npm run snapshot` (fresh canvas screens from the real site).
3. Claude publishes both: the design system's changed files (index last), and the
   canvas's artboards. The canvas also gets fresh uploads of `tokens.css` and
   `style.css` when they changed (upload `league/site-canvas/style.css`, which snapshot
   writes with the golfer picture built in; new `/_blob/` urls go in `league/site-canvas/config.json`,
   then snapshot again).

## 2. Polish (owner, in Claude Design)

- On the **canvas**: change what you see (spacing, sizes, colors, lines, text, layout).
  You don't need to ask Claude Design to update the design system.
- In the **design system**: change token values directly if you prefer.
- Leave comments or stickies for bigger ideas.

## 3. Design → Code (Claude Code)

Tell Claude: "pull the design". Claude:

If Claude Design made a new design file instead of editing the site canvas (it may be
named just "Design"), Claude finds it in the list of recent artifacts and pulls from there.

1. Reads the canvas artboards into `league/site-canvas/pulled/` and compares them with
   `league/site-canvas/project/` (what was sent). If Claude Design changed the CSS, the
   artboards point at a new `/_blob/` stylesheet: Claude reads it and compares it with
   `site/style.css`. Reads the design system files into
   `design/system/project/` and checks `git diff`.
2. Lists every change it found, and how it will make each one (token value, new token,
   CSS rule, or markup). Anything that would need a one-off is raised with you first.
3. `bundle.css` changes go into `site/style.css` first (`npm run design` refuses to
   run while `bundle.css` has edits not yet copied).
4. Token changes: `npm run design -- --force`.
5. Checks the site at phone and desktop sizes, runs `npm test`, commits, and asks
   before publishing. Then step 1 again, so both copies match the new site.

## 4. New features

Build V1 in code with existing tokens and type styles, add a component card for it,
then go back to step 1 for polish.
