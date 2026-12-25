import rawProfiles from '../profiles.json';
import { ALL_OPERATIONS } from './generator';
import { configKey, type GameConfig } from './storage';

export interface Profile {
  id: string;
  name: string;
  config: GameConfig;
}

interface RawProfile {
  id: string;
  name: string;
  config: Partial<GameConfig> & { category: GameConfig['category'] };
}

/** Fill in defaults so partially-specified JSON profiles are always valid. */
export function normalizeConfig(
  config: Partial<GameConfig> & { category: GameConfig['category'] },
): GameConfig {
  return {
    category: config.category,
    allowNegatives: config.allowNegatives ?? false,
    operations:
      config.operations && config.operations.length > 0
        ? [...config.operations]
        : [...ALL_OPERATIONS],
    sameDenominator: config.sameDenominator ?? false,
    timeLimit: config.timeLimit ?? 60,
  };
}

/** Profiles shipped with the app, defined in `src/profiles.json`. */
export const BUILTIN_PROFILES: Profile[] = (rawProfiles as RawProfile[]).map(
  (profile) => ({
    id: profile.id,
    name: profile.name,
    config: normalizeConfig(profile.config),
  }),
);

const PROFILES_KEY = 'mathpractice.profiles.v1';

export function loadUserProfiles(): Profile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as RawProfile[];
    return parsed.map((profile) => ({
      id: profile.id,
      name: profile.name,
      config: normalizeConfig(profile.config),
    }));
  } catch {
    return [];
  }
}

export function saveUserProfiles(profiles: Profile[]): void {
  try {
    localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

export function allProfiles(userProfiles: Profile[]): Profile[] {
  return [...BUILTIN_PROFILES, ...userProfiles];
}

export function findProfileById(
  id: string | null,
  userProfiles: Profile[],
): Profile | null {
  if (!id) return null;
  return allProfiles(userProfiles).find((profile) => profile.id === id) ?? null;
}

/** The named profile whose settings exactly match `settings`, if any. */
export function findMatchingProfile(
  settings: GameConfig,
  userProfiles: Profile[],
): Profile | null {
  const key = configKey(settings);
  return (
    userProfiles.find((profile) => configKey(profile.config) === key) ??
    BUILTIN_PROFILES.find((profile) => configKey(profile.config) === key) ??
    null
  );
}

export function isNameTaken(
  name: string,
  userProfiles: Profile[],
): boolean {
  const target = name.trim().toLowerCase();
  return allProfiles(userProfiles).some(
    (profile) => profile.name.toLowerCase() === target,
  );
}

export function newProfileId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID();
  }
  return `p-${Date.now()}-${Math.floor(Math.random() * 1_000_000)}`;
}

const LAST_PROFILE_KEY = 'mathpractice.profile.v1';

/** Id of the profile the user last selected, if any. */
export function loadLastProfileId(): string | null {
  try {
    return localStorage.getItem(LAST_PROFILE_KEY);
  } catch {
    return null;
  }
}

export function saveLastProfileId(id: string | null): void {
  try {
    if (id) localStorage.setItem(LAST_PROFILE_KEY, id);
    else localStorage.removeItem(LAST_PROFILE_KEY);
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

/**
 * Resolve a profile reference from a URL parameter to a profile. Matches a
 * profile id or name, case-insensitively (e.g. `8c`, `8C`, `class-8c`).
 */
export function resolveProfileRef(
  ref: string,
  userProfiles: Profile[],
): Profile | null {
  const target = ref.trim().toLowerCase();
  if (!target) return null;
  return (
    allProfiles(userProfiles).find(
      (profile) =>
        profile.id.toLowerCase() === target ||
        profile.name.toLowerCase() === target,
    ) ?? null
  );
}
