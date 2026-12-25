import type { NumberType, OperationChoice } from './generator';

export interface GameConfig {
  numberType: NumberType;
  allowNegatives: boolean;
  opChoice: OperationChoice;
}

const BEST_KEY = 'mathpractice.best.v1';
const CONFIG_KEY = 'mathpractice.config.v1';

export function configKey(config: GameConfig): string {
  return `${config.numberType}|${config.allowNegatives ? 'int' : 'whole'}|${config.opChoice}`;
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
