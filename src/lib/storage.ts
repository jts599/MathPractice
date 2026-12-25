import type { Category, Operation } from './generator';

export interface GameConfig {
  category: Category;
  /** Sign setting; only meaningful for the decimal/fraction categories. */
  allowNegatives: boolean;
  operations: Operation[];
  /** Force fractions to share a denominator (fraction category only). */
  sameDenominator: boolean;
  /** Round length in seconds. */
  timeLimit: number;
}

const BEST_KEY = 'mathpractice.best.v4';
const CONFIG_KEY = 'mathpractice.config.v3';

export function configKey(config: GameConfig): string {
  const effectiveSign =
    config.category === 'whole'
      ? false
      : config.category === 'integer'
        ? true
        : config.allowNegatives;
  const ops = [...config.operations].sort().join(',');
  const den =
    config.category === 'fraction' && config.sameDenominator ? 'same' : 'diff';
  return `${config.category}|${effectiveSign ? 'neg' : 'pos'}|${den}|${ops}|${config.timeLimit}s`;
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
