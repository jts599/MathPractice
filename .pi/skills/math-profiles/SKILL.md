---
name: math-profiles
description: Add, edit, remove, or validate Math Practice practice profiles (presets) in src/profiles.json, and adjust user-profile rules in src/lib/profiles.ts. Use when asked to create or change practice profiles/presets, difficulty presets, or the built-in profile list for this app.
---

# Math Practice profiles

A *profile* is a named bundle of practice settings. Built-in profiles live in
`src/profiles.json`; user-saved profiles live in `localStorage` and are managed
by the app UI. This skill covers the **built-in JSON profiles** and the rules
around user profiles.

## Where things live

- `src/profiles.json` — the built-in profiles array. **Edit this to add/change
  built-ins.**
- `src/lib/profiles.ts` — `Profile` type, `normalizeConfig`, `configKey`
  matching, user-profile storage. Edit only for user-profile rule changes.
- `src/lib/generator.ts` — `Category`, `Operation`, and generation semantics.
- `src/lib/storage.ts` — `GameConfig` and `configKey`.
- `scripts/validate-profiles.mjs` — bundled validator for this skill.

## Profile schema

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

| Field | Required | Rules |
| --- | --- | --- |
| `id` | yes | Unique, lowercase, hyphen-separated (`^[a-z0-9]+(-[a-z0-9]+)*$`). Stable. |
| `name` | yes | Unique and human-readable; shown on the start screen and load menu. |
| `config.category` | yes | One of `whole`, `integer`, `decimal`, `fraction`. |
| `config.allowNegatives` | no | Boolean. Only meaningful for `decimal`/`fraction`. `whole` forces `false`; `integer` forces `true`. |
| `config.operations` | no | Non-empty subset of `add`, `sub`, `mul`, `div`. Omit to default to all four. |
| `config.sameDenominator` | no | Boolean, `fraction` only. Both operands share one denominator. |
| `config.timeLimit` | no | Integer seconds per round, 15–300. Defaults to `60`. Drawn from a 15-second grid in the UI. |

Omitted fields default via `normalizeConfig`: `allowNegatives=false`,
`operations=[add,sub,mul,div]`, `sameDenominator=false`, `timeLimit=60`.

## Semantics worth knowing

- `whole` = non-negative integers. `integer` = negatives allowed. The sign is
  encoded by the category, not a separate field.
- For `decimal`/`fraction`, `allowNegatives` is the "Positive only" vs
  "Positive & negative" sign option.
- Fraction operands are always proper fractions or mixed numbers — never
  improper. `sameDenominator` forces both fraction operands to share one
  denominator.
- Decimals use 1–3 random decimal places; `mul`/`div` answers are constrained to
  terminate.
- Best scores are keyed by `configKey(config)` = category + effective sign +
  `sameDenominator` (fractions only) + sorted operations + `timeLimit`. Two
  profiles with the same effective key share a best score.

## Workflow

1. Edit `src/profiles.json`.
2. Validate the JSON:

   ```bash
   node .pi/skills/math-profiles/scripts/validate-profiles.mjs
   ```

   Pass an explicit path as the first argument to validate another file.
3. Type-check and build:

   ```bash
   npm run build
   ```

4. Spot-check with `npm run dev` if you changed anything beyond the JSON.

## Changing user-profile rules

User profiles are created/updated/deleted at runtime. For changes there (for
example duplicate-name handling, the storage key, or migration), edit
`src/lib/profiles.ts`. Keep `normalizeConfig` backward compatible with profiles
already stored under `mathpractice.profiles.v1`.

## Optional logic self-test

There is no test framework. To exercise generation/answer logic, bundle a
scratch file with the already-installed esbuild and run it, then delete it:

```bash
npx esbuild scripts/selftest.ts --bundle --platform=node --format=esm \
  --outfile=/tmp/selftest.mjs && node /tmp/selftest.mjs
```

## See also

- `src/lib/generator.ts` — authoritative generation rules.
- `AGENTS.md` at the repo root — overall project conventions.
