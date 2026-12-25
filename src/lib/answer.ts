import {
  eq,
  fromDecimalString,
  gcd,
  neg,
  rat,
  type Rational,
} from './rational';
import type { NumberType, Problem } from './generator';

interface Parsed {
  value: Rational;
  /** Whether a fraction answer was already expressed in lowest terms. */
  simplest: boolean;
}

const INTEGER_RE = /^[+-]?\d+$/;
const MIXED_RE = /^(-?)(\d+)\s+(\d+)\s*\/\s*(\d+)$/;
const IMPROPER_RE = /^(-?\d+)\s*\/\s*(\d+)$/;

function parseInteger(input: string): Rational | null {
  const s = input.trim();
  if (!INTEGER_RE.test(s)) return null;
  return rat(BigInt(s));
}

function parseFraction(input: string): Parsed | null {
  const s = input.trim().replace(/\s+/g, ' ');

  const mixed = s.match(MIXED_RE);
  if (mixed) {
    const negative = mixed[1] === '-';
    const whole = BigInt(mixed[2]);
    const num = BigInt(mixed[3]);
    const den = BigInt(mixed[4]);
    if (den === 0n || num >= den) return null;
    const simplest = gcd(num, den) === 1n;
    let value = rat(whole * den + num, den);
    if (negative) value = neg(value);
    return { value, simplest };
  }

  const improper = s.match(IMPROPER_RE);
  if (improper) {
    const num = BigInt(improper[1]);
    const den = BigInt(improper[2]);
    if (den === 0n) return null;
    return { value: rat(num, den), simplest: gcd(num, den) === 1n };
  }

  const integer = parseInteger(s);
  if (integer) return { value: integer, simplest: true };
  return null;
}

/**
 * Decide whether a student's free-text answer is correct.
 *
 * Fraction answers must already be in simplest form; equivalent but unreduced
 * answers (e.g. 2/4 for 1/2) are marked wrong.
 */
export function isCorrect(
  problem: Problem,
  numberType: NumberType,
  raw: string,
): boolean {
  const input = raw.trim();
  if (input === '') return false;

  let parsed: Parsed | null;
  if (numberType === 'integer') {
    const value = parseInteger(input);
    parsed = value ? { value, simplest: true } : null;
  } else if (numberType === 'decimal') {
    const value = fromDecimalString(input);
    parsed = value ? { value, simplest: true } : null;
  } else {
    parsed = parseFraction(input);
  }

  if (!parsed) return false;
  if (numberType === 'mixed' && !parsed.simplest) return false;
  return eq(parsed.value, problem.answer);
}

/** Placeholder text that hints at the expected answer format. */
export function answerPlaceholder(numberType: NumberType): string {
  switch (numberType) {
    case 'integer':
      return 'e.g. -12';
    case 'decimal':
      return 'e.g. 3.75';
    case 'mixed':
      return 'e.g. 2 1/3  or  7/3';
  }
}
