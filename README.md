# Math Practice

A client-only, mobile-friendly web app for drilling middle-school arithmetic.
Built with **React + Vite** and **Material UI**. Students race a **per-round
timer** (default 60s, adjustable 15–300s) and try to solve as many problems as
they can. Problems are generated endlessly; a new problem appears only after
the current one is answered **correctly**.

Settings live behind a gear icon in the top-right app bar (a slide-in drawer).
The start screen shows the **selected profile** name (or **Custom**), not the raw
settings.

## Features

- **Number category** (pick one): **Whole**, **Integer**, **Decimal**, or **Fraction**.
- **Sign** toggle (Decimal/Fraction only): **Positive only** vs. **Positive &
  negative**. Whole/Integer fix the sign at the top level.
- **Fractions**: optional **Same denominator** toggle — both fractions in a
  problem share one denominator.
- **Operations** (multi-select): `+`, `−`, `×`, and/or `÷` — no "all" option;
  at least one stays selected.
- **Time limit**: configurable round length (15–300 seconds, 15-second steps),
  saved as part of the settings and each profile.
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

## Profiles

A *profile* is just a named set of settings. The app supports two kinds:

- **Built-in profiles** — defined in [`src/profiles.json`](src/profiles.json) and
  shipped with the app. Add an entry to that file to add a built-in profile; any
  omitted fields fall back to sensible defaults.
- **User profiles** — created from the drawer via **Save current as profile**,
  stored in `localStorage`, and can be updated or deleted.

The current profile is shown in a **Profile** dropdown on the start screen and
in the settings drawer. Selecting a profile applies its settings; any manual
tweak switches the selection to **Custom**.

The profile can also be set from a URL parameter, which is handy for sharing a
link to a class (matches by name or id, case-insensitive):

- `?profile=8C`
- `?profile=class-8c`

On load the app uses, in order: the `?profile=` parameter, then the last profile
the user selected, then their persisted settings. An invalid value is ignored.

```json
{
  "id": "class-8c",
  "name": "8C",
  "config": {
    "category": "fraction",
    "allowNegatives": false,
    "operations": ["add", "sub"],
    "sameDenominator": true,
    "timeLimit": 90
  }
}
```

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
  profiles.json          built-in profile definitions
  theme.ts               MUI dark theme
  lib/rational.ts        exact BigInt rational arithmetic
  lib/generator.ts       problem generation per number type / operation
  lib/answer.ts          answer parsing + simplest-form checking
  lib/profiles.ts        profile types, built-ins, user-profile storage
  lib/storage.ts         localStorage (best scores, settings)
  components/NumberDisplay.tsx
  components/SettingsDrawer.tsx
  App.tsx
  index.css
```
