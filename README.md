# Math Practice

A client-only, mobile-friendly web app for drilling middle-school arithmetic.
Students race a **60-second timer** and try to solve as many problems as they
can. Problems are generated endlessly; a new problem appears only after the
current one is answered **correctly**.

## Features

- **Number category** (pick one): **Whole**, **Integer**, **Decimal**, or **Fraction**.
- **Sign** toggle (Decimal/Fraction only): **Positive only** vs. **Positive &
  negative**. Whole/Integer fix the sign at the top level.
- **Operations** (multi-select): `+`, `−`, `×`, and/or `÷` — no "all" option;
  at least one stays selected.
- Decimals use a random 1–3 decimal places; division/multiplication answers are
  constrained to terminate so they can always be typed.
- Free-text entry. Fraction answers must be in **simplest form**; improper
  fractions (`5/2`), mixed numbers (`2 1/2`), proper fractions, and integers are
  all accepted. Problems never *show* improper fractions — operands are proper
  fractions or mixed numbers (mixed is optional).
- Correct answer advances; wrong answer keeps the same problem and clears the
  input. Feedback is simply right/wrong.
- Best score per settings saved in `localStorage`, along with your last used
  settings.

All arithmetic is done with exact `BigInt` rationals, so decimals and fractions
never drift due to floating point.

## Development

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build locally
```

## Deployment

Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds the app
and publishes `dist/` to GitHub Pages.

`vite.config.ts` uses `base: './'`, so the app works at any project-page path
(`https://<user>.github.io/<repo>/`) with no configuration changes.

> If this is the first deploy, open **Settings → Pages** and set **Source** to
> **GitHub Actions** once. Subsequent pushes deploy automatically.

## Project layout

```
src/
  lib/rational.ts        exact BigInt rational arithmetic
  lib/generator.ts       problem generation per number type / operation
  lib/answer.ts          answer parsing + simplest-form checking
  lib/storage.ts         localStorage (best scores, settings)
  components/NumberDisplay.tsx
  App.tsx
  index.css
```
