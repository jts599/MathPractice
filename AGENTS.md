# AGENTS.md

Instructions for coding agents working in this repository.

## What this is

**Math Practice** — a client-only React + Vite + TypeScript single-page app for
middle-school arithmetic drills. Students answer as many generated problems as
they can before a per-round timer runs out; a new problem appears only after a
correct answer. The UI is Material UI (MUI v6, React 18).

There is no backend. All state is in memory or `localStorage`.

## Commands

```bash
npm install
npm run dev      # Vite dev server (http://localhost:5173)
npm run build    # tsc type-check + production build into dist/
npm run preview  # serve the production build
```

No test framework, linter, or formatter is configured. `npm run build` must pass
before committing.

## Architecture

```
src/
  main.tsx               ThemeProvider + CssBaseline + App
  theme.ts               MUI dark theme
  App.tsx                phase machine (setup | playing | done), timer, scoring
  index.css              custom fraction rendering only
  profiles.json          built-in profiles
  lib/rational.ts        exact BigInt rational arithmetic
  lib/generator.ts       problem generation
  lib/answer.ts          answer parsing + simplest-form checking
  lib/profiles.ts        profile types, built-ins, user-profile storage
  lib/storage.ts         localStorage (best scores, settings), configKey
  components/NumberDisplay.tsx
  components/SettingsDrawer.tsx
```

## Core rules (important)

- **Never use floating point for math.** Everything goes through
  `src/lib/rational.ts` (BigInt numerators/denominators) so problems, answers,
  and comparisons are exact. Decimals must terminate to be generated.
- **Answer grading** (`src/lib/answer.ts`): free text. Fraction answers must be
  in simplest form; improper, mixed, proper, and integer forms are all accepted
  for fractions. Decimal/integer inputs are compared by exact value.
- **Generation** (`src/lib/generator.ts`): fraction operands are proper
  fractions or mixed numbers, never improper. Decimals use 1–3 decimal places.
  `mul`/`div` results are constrained so the answer is always typeable.
  `generateProblem` takes a `GeneratorOptions` object.
- **Settings and best scores** (`src/lib/storage.ts`): `GameConfig` =
  `{ category, allowNegatives, operations, sameDenominator, timeLimit }`.
  `configKey` normalizes sign for whole/integer and includes `sameDenominator`
  (fractions only), sorted operations, and `timeLimit`. Storage keys:
  - best scores: `mathpractice.best.v4`
  - settings: `mathpractice.config.v3`
  - user profiles: `mathpractice.profiles.v1`
  - last selected profile: `mathpractice.profile.v1`

  If you change a persisted shape, bump its version key and handle the old one.
- **Profiles**: built-ins are JSON (`src/profiles.json`); user profiles are
  saved in `localStorage`. The active profile can be set with `?profile=<name|id>`
  and otherwise falls back to the last selected profile. See the `math-profiles`
  skill (`.pi/skills/math-profiles/SKILL.md`) for the schema, rules, and
  validation script before editing profiles.

## UI conventions

- Use MUI v6 components and the theme in `src/theme.ts`. Do not add a second
  styling system; custom CSS is reserved for the stacked fraction display in
  `index.css`.
- Mobile-first and responsive.
- Settings live **only** in the right-side `SettingsDrawer`, opened by the gear
  icon in the app bar. The start screen shows the selected profile name (or
  "Custom") and best score — not raw settings.
- Keep the practice loop fast: the answer field auto-focuses, Enter submits, and
  a correct answer advances immediately.
- Settings are snapshotted into `RoundConfig` at round start, so changing them
  mid-round cannot break grading.

## Deployment

- `vite.config.ts` sets `base: './'`, so the app works at any GitHub Pages
  project path.
- Pushing to `main` triggers `.github/workflows/deploy.yml`, which builds and
  publishes `dist/` to GitHub Pages. Pages source must be **GitHub Actions**.
- Never commit `dist/` or `node_modules/` (gitignored).

## Environment notes

- The repo may live on a Windows drive under WSL, where inotify is unreliable;
  Vite uses polling (`server.watch.usePolling`) for that reason. Keep it.
- Restart the dev server after adding dependencies or changing
  `vite.config.ts`.
- To stop the dev server, kill the process listening on port 5173. Avoid
  `pkill -f vite` — it matches its own command line.
