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
const FRACTION_RE = /^(-?\d+)\s*\/\s*(\d+)$/;

function parseInteger(input: string): Rational | null {
  const s = input.trim();
  if (!INTEGER_RE.test(s)) return null;
  return rat(BigInt(s));
}

/**
 * Fraction answers must be in simplest form. Proper fractions, improper
 * fractions (`5/2`), mixed numbers (`2 1/2`), and integers are all accepted.
 */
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

  const fraction = s.match(FRACTION_RE);
  if (fraction) {
    const num = BigInt(fraction[1]);
    const den = BigInt(fraction[2]);
    if (den === 0n) return null;
    return { value: rat(num, den), simplest: gcd(num, den) === 1n };
  }

  const integer = parseInteger(s);
  if (integer) return { value: integer, simplest: true };
  return null;
}

/** Decide whether a student's free-text answer is correct. */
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
  if (numberType === 'fraction' && !parsed.simplest) return false;
  return eq(parsed.value, problem.answer);
}

/** Placeholder text that hints at the expected answer format. */
export function answerPlaceholder(numberType: NumberType): string {
  switch (numberType) {
    case 'integer':
      return 'e.g. -12';
    case 'decimal':
      return 'e.g. 3.75';
    case 'fraction':
      return 'e.g. 5/2  or  2 1/2';
  }
}
