#!/usr/bin/env node
/**
 * Validate the Math Practice built-in profile config.
 *
 * Usage:
 *   node .pi/skills/math-profiles/scripts/validate-profiles.mjs [path/to/profiles.json]
 *
 * With no argument, locates the repository root and validates src/profiles.json.
 * Exits 0 when valid, 1 on validation errors, 2 on missing/invalid input.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const CATEGORIES = new Set(['whole', 'integer', 'decimal', 'fraction']);
const OPERATIONS = new Set(['add', 'sub', 'mul', 'div']);
const ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

function findRepoRoot(start) {
  let dir = resolve(start);
  for (;;) {
    if (
      existsSync(join(dir, 'package.json')) &&
      existsSync(join(dir, 'src', 'profiles.json'))
    ) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) return null;
    dir = parent;
  }
}

function resolveTarget() {
  if (process.argv[2]) return resolve(process.argv[2]);
  const here = dirname(fileURLToPath(import.meta.url));
  const root = findRepoRoot(process.cwd()) ?? findRepoRoot(here);
  if (!root) {
    console.error('Could not locate repo root (package.json + src/profiles.json).');
    process.exit(2);
  }
  return join(root, 'src', 'profiles.json');
}

const target = resolveTarget();

let raw;
try {
  raw = JSON.parse(readFileSync(target, 'utf8'));
} catch (error) {
  console.error(`Failed to read/parse ${target}: ${error.message}`);
  process.exit(2);
}

if (!Array.isArray(raw)) {
  console.error(`${target} must contain a JSON array of profiles.`);
  process.exit(2);
}

const errors = [];
const warnings = [];
const ids = new Map();
const names = new Map();

raw.forEach((profile, index) => {
  const label = `profile[${index}]${
    profile && typeof profile.name === 'string' ? ` (${profile.name})` : ''
  }`;

  if (!profile || typeof profile !== 'object') {
    errors.push(`${label}: not an object`);
    return;
  }
  if (typeof profile.id !== 'string' || !ID_RE.test(profile.id)) {
    errors.push(`${label}: "id" must be lowercase and hyphen-separated`);
  }
  if (typeof profile.name !== 'string' || profile.name.trim() === '') {
    errors.push(`${label}: "name" is required`);
  }

  const config = profile.config;
  if (!config || typeof config !== 'object') {
    errors.push(`${label}: "config" object is required`);
    return;
  }
  if (!CATEGORIES.has(config.category)) {
    errors.push(
      `${label}: "category" must be one of ${[...CATEGORIES].join(', ')}`,
    );
  }
  if (
    config.allowNegatives !== undefined &&
    typeof config.allowNegatives !== 'boolean'
  ) {
    errors.push(`${label}: "allowNegatives" must be a boolean`);
  }
  if (
    config.sameDenominator !== undefined &&
    typeof config.sameDenominator !== 'boolean'
  ) {
    errors.push(`${label}: "sameDenominator" must be a boolean`);
  }
  if (config.timeLimit !== undefined) {
    if (
      typeof config.timeLimit !== 'number' ||
      !Number.isInteger(config.timeLimit)
    ) {
      errors.push(`${label}: "timeLimit" must be an integer number of seconds`);
    } else if (config.timeLimit < 15 || config.timeLimit > 300) {
      errors.push(`${label}: "timeLimit" must be between 15 and 300 seconds`);
    }
  }
  if (config.operations !== undefined) {
    if (!Array.isArray(config.operations) || config.operations.length === 0) {
      errors.push(
        `${label}: "operations" must be a non-empty array (omit it for all)`,
      );
    } else {
      for (const op of config.operations) {
        if (!OPERATIONS.has(op)) {
          errors.push(`${label}: unknown operation "${op}"`);
        }
      }
      if (new Set(config.operations).size !== config.operations.length) {
        errors.push(`${label}: "operations" contains duplicates`);
      }
    }
  }

  // Semantic warnings: fields that are ignored for the chosen category.
  if (config.category === 'whole' && config.allowNegatives === true) {
    warnings.push(
      `${label}: "whole" ignores allowNegatives; use "integer" for negatives`,
    );
  }
  if (config.category === 'integer' && config.allowNegatives === false) {
    warnings.push(
      `${label}: "integer" always allows negatives; use "whole" instead`,
    );
  }
  if (
    config.sameDenominator !== undefined &&
    config.category !== 'fraction'
  ) {
    warnings.push(
      `${label}: "sameDenominator" only applies to the "fraction" category`,
    );
  }

  if (typeof profile.id === 'string') {
    if (ids.has(profile.id)) {
      errors.push(`${label}: duplicate id "${profile.id}" (also ${ids.get(profile.id)})`);
    } else {
      ids.set(profile.id, label);
    }
  }
  if (typeof profile.name === 'string') {
    const key = profile.name.trim().toLowerCase();
    if (names.has(key)) {
      errors.push(`${label}: duplicate name "${profile.name}" (also ${names.get(key)})`);
    } else {
      names.set(key, label);
    }
  }
});

for (const warning of warnings) console.warn(`\u26a0 ${warning}`);

if (errors.length > 0) {
  console.error(`\u2717 ${errors.length} problem(s) in ${target}`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`\u2713 ${raw.length} profile(s) valid (${target})`);
