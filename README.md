# Math Practice

A client-only, mobile-friendly web app for drilling middle-school arithmetic.
Students race a **60-second timer** and try to solve as many problems as they
can. Problems are generated endlessly; a new problem appears only after the
current one is answered **correctly**.

## Features

- **Number types**: whole numbers / integers, decimals, or mixed numbers.
- **Sign toggle**: whole numbers (non-negative) vs integers (allow negatives).
- **Operation**: mixed, `+`, `−`, `×`, or `÷`.
- Decimals use a random 1–3 decimal places; division/multiplication answers are
  constrained to terminate so they can always be typed.
- Free-text entry. **Fraction answers must be in simplest form** (`2 1/2` or
  `5/2` both accepted).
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
