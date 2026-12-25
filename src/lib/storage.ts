import type { Category, Operation } from './generator';

export interface GameConfig {
  category: Category;
  /** Sign setting; only meaningful for the decimal/fraction categories. */
  allowNegatives: boolean;
  operations: Operation[];
}

const BEST_KEY = 'mathpractice.best.v2';
const CONFIG_KEY = 'mathpractice.config.v2';

export function configKey(config: GameConfig): string {
  const effectiveSign =
    config.category === 'whole'
      ? false
      : config.category === 'integer'
        ? true
        : config.allowNegatives;
  const ops = [...config.operations].sort().join(',');
  return `${config.category}|${effectiveSign ? 'neg' : 'pos'}|${ops}`;
}

export function loadBestScores(): Record<string, number> {
  try {
    const raw = localStorage.getItem(BEST_KEY);
    return raw ? (JSON.parse(raw) as Record<string, number>) : {};
  } catch {
    return {};
  }
}

export function saveBestScores(scores: Record<string, number>): void {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(scores));
  } catch {
    /* ignore quota / privacy-mode errors */
  }
}

export function loadConfig(): Partial<GameConfig> | null {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    return raw ? (JSON.parse(raw) as Partial<GameConfig>) : null;
  } catch {
    return null;
  }
}

export function saveConfig(config: GameConfig): void {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(config));
  } catch {
    /* ignore */
  }
}
