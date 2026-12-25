/**
 * Exact rational arithmetic backed by BigInt.
 *
 * Everything in the app (generation, validation, comparison) uses rationals so
 * that decimals like 0.1 + 0.2 are exact and division never silently drifts
 * due to floating point.
 *
 * Invariants: `d > 0n` and `n`/`d` are in lowest terms.
 */
export interface Rational {
  n: bigint;
  d: bigint;
}

export function gcd(a: bigint, b: bigint): bigint {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b !== 0n) {
    const t = a % b;
    a = b;
    b = t;
  }
  return a;
}

export function rat(n: bigint | number, d: bigint | number = 1n): Rational {
  let nn = BigInt(n);
  let dd = BigInt(d);
  if (dd === 0n) throw new Error('Rational with zero denominator');
  if (dd < 0n) {
    nn = -nn;
    dd = -dd;
  }
  const g = gcd(nn, dd);
  return { n: nn / g, d: dd / g };
}

export const add = (a: Rational, b: Rational): Rational =>
  rat(a.n * b.d + b.n * a.d, a.d * b.d);
export const sub = (a: Rational, b: Rational): Rational =>
  rat(a.n * b.d - b.n * a.d, a.d * b.d);
export const mul = (a: Rational, b: Rational): Rational =>
  rat(a.n * b.n, a.d * b.d);
export const div = (a: Rational, b: Rational): Rational =>
  rat(a.n * b.d, a.d * b.n);
export const neg = (a: Rational): Rational => ({ n: -a.n, d: a.d });
export const eq = (a: Rational, b: Rational): boolean =>
  a.n === b.n && a.d === b.d;

export function cmp(a: Rational, b: Rational): number {
  const l = a.n * b.d;
  const r = b.n * a.d;
  return l === r ? 0 : l < r ? -1 : 1;
}

export const toNumber = (a: Rational): number => Number(a.n) / Number(a.d);

/** True when the rational has a finite decimal expansion. */
export function isTerminating(a: Rational): boolean {
  let d = a.d;
  while (d % 2n === 0n) d /= 2n;
  while (d % 5n === 0n) d /= 5n;
  return d === 1n;
}

/** Number of decimal places needed to write a terminating rational exactly. */
export function decimalPlaces(a: Rational): number {
  let d = a.d;
  let twos = 0;
  let fives = 0;
  while (d % 2n === 0n) {
    d /= 2n;
    twos += 1;
  }
  while (d % 5n === 0n) {
    d /= 5n;
    fives += 1;
  }
  return Math.max(twos, fives);
}

/** Render a terminating rational as a plain decimal string, or null. */
export function toDecimalString(a: Rational): string | null {
  if (!isTerminating(a)) return null;
  const negative = a.n < 0n;
  const n = negative ? -a.n : a.n;
  const intPart = n / a.d;
  let rem = n % a.d;
  if (rem === 0n) return `${negative ? '-' : ''}${intPart.toString()}`;

  let frac = '';
  let guard = 0;
  while (rem !== 0n && guard < 64) {
    rem *= 10n;
    frac += (rem / a.d).toString();
    rem %= a.d;
    guard += 1;
  }
  return `${negative ? '-' : ''}${intPart.toString()}.${frac}`;
}

/** Parse a decimal string into a rational, or null when malformed. */
export function fromDecimalString(input: string): Rational | null {
  const s = input.trim();
  if (!/^-?(\d+(\.\d*)?|\.\d+)$/.test(s)) return null;
  const negative = s.startsWith('-');
  const body = negative ? s.slice(1) : s;
  const [rawInt, rawFrac = ''] = body.split('.');
  const intPart = rawInt === '' ? '0' : rawInt;
  const digits = intPart + rawFrac;
  const numerator = BigInt(digits.length > 0 ? digits : '0');
  const denominator = 10n ** BigInt(rawFrac.length);
  return rat(negative ? -numerator : numerator, denominator);
}
