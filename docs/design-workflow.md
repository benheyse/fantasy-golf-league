# Design workflow (Claude Code ⇄ Claude Design)

The look of the website lives in one place: `design/system/project/tokens.json`.
The design system in Claude (Design System artifact, "Fantasy Golf League") is a copy
of `design/system/project/`. Claude Code knows its link.

## The rules that keep the code clean

- Every color, size, space, radius, shadow and line width is a token. `site/style.css`
  only uses `var(--token)`.
- Text styling is only the `t-*` type styles (classes on the markup). No font sizes or
  weights in `style.css`. A `-wide` style replaces its base style on screens 601px and up.
- `npm run design` rebuilds the CSS from the tokens and checks `style.css`. It fails on a
  typed color, font setting or length, an unknown token, or an unknown `t-*` class.
  A real exception needs a `token-exempt` comment on its line (there are four today).
- When a design change has no token, we add a token. We do not add a one-off value.

## 1. Code → Design (Claude Code)

1. Run `npm run design` (refreshes the copy in `design/system/project/`).
2. Claude publishes the changed files to the design system (index last).

## 2. Polish (owner, in Claude Design)

- Change tokens (colors, type styles, spacing, lines) in the Tokens view.
- Change a component's look in `components/bundle.css` or its preview.
- Write notes for bigger ideas in a component's README or as a comment.

## 3. Design → Code (Claude Code)

Tell Claude: "pull the design system". Claude:

1. Reads every file back into `design/system/project/`.
2. Shows the git diff so we both see what changed.
3. `bundle.css` changes: copies them into `site/style.css` first, tokens only.
   (`npm run design` refuses to run while `bundle.css` has edits not yet copied.)
4. Preview markup changes (new classes, layout): changes the JS in `site/`.
5. Token changes: `npm run design -- --force` rebuilds the CSS. No code changes needed.
6. Anything that would need a one-off value is listed and discussed first.
7. Checks the site at phone and desktop sizes, runs `npm test`, commits, and asks
   before publishing.

## 4. New features

Build V1 in code with existing tokens and type styles, add a component preview and
README for it, then go back to step 1 for polish.
