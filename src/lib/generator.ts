import {
  add,
  cmp,
  decimalPlaces,
  div,
  gcd,
  isTerminating,
  mul,
  neg,
  rat,
  sub,
  toDecimalString,
  toNumber,
  type Rational,
} from './rational';

/** The arithmetic domain a problem is generated in. */
export type NumberType = 'integer' | 'decimal' | 'fraction';

/** Top-level choice shown to the student. */
export type Category = 'whole' | 'integer' | 'decimal' | 'fraction';

export type Operation = 'add' | 'sub' | 'mul' | 'div';

export const ALL_OPERATIONS: Operation[] = ['add', 'sub', 'mul', 'div'];

export interface FractionParts {
  whole: bigint;
  num: bigint;
  den: bigint;
  negative: boolean;
}

export interface Operand {
  value: Rational;
  kind: NumberType;
  /** Display text for integer/decimal operands. */
  text: string;
  /** Structured parts for fraction display. */
  frac?: FractionParts;
}

export interface Problem {
  a: Operand;
  b: Operand;
  op: Operation;
  answer: Rational;
}

const randInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const choice = <T>(items: readonly T[]): T =>
  items[Math.floor(Math.random() * items.length)];

const chance = (p: number): boolean => Math.random() < p;

/** Max operand magnitude rules keep problems answerable mentally. */
const ADD_SUB_MAX = 20;
const MUL_MAX = 12;
const DIV_QUOTIENT_MAX = 12;

export function pickOperation(operations: readonly Operation[]): Operation {
  return choice(operations);
}

function applyOp(a: Rational, b: Rational, op: Operation): Rational {
  switch (op) {
    case 'add':
      return add(a, b);
    case 'sub':
      return sub(a, b);
    case 'mul':
      return mul(a, b);
    case 'div':
      return div(a, b);
  }
}

function applySign(operand: Operand, negative: boolean): Operand {
  if (!negative) return operand;
  return {
    ...operand,
    value: neg(operand.value),
    text: `-${operand.text}`,
    frac: operand.frac ? { ...operand.frac, negative: true } : undefined,
  };
}

function intOperand(value: bigint): Operand {
  return { value: rat(value), kind: 'integer', text: value.toString() };
}

/* ------------------------------------------------------------------ */
/* Whole numbers & integers                                            */
/* ------------------------------------------------------------------ */

function genInteger(allowNegatives: boolean, op: Operation): Problem {
  let a: bigint;
  let b: bigint;

  switch (op) {
    case 'add': {
      a = BigInt(randInt(1, ADD_SUB_MAX));
      b = BigInt(randInt(1, ADD_SUB_MAX));
      if (allowNegatives) {
        if (chance(0.5)) a = -a;
        if (chance(0.5)) b = -b;
      }
      break;
    }
    case 'sub': {
      let x = BigInt(randInt(1, ADD_SUB_MAX));
      let y = BigInt(randInt(1, ADD_SUB_MAX));
      if (allowNegatives) {
        if (chance(0.5)) x = -x;
        if (chance(0.5)) y = -y;
      } else if (x < y) {
        [x, y] = [y, x];
      }
      a = x;
      b = y;
      break;
    }
    case 'mul': {
      a = BigInt(randInt(2, MUL_MAX));
      b = BigInt(randInt(2, MUL_MAX));
      if (allowNegatives) {
        if (chance(0.5)) a = -a;
        if (chance(0.5)) b = -b;
      }
      break;
    }
    case 'div': {
      const quotient = BigInt(randInt(2, DIV_QUOTIENT_MAX));
      const divisor = BigInt(randInt(2, DIV_QUOTIENT_MAX));
      a = quotient * divisor;
      b = divisor;
      if (allowNegatives) {
        if (chance(0.5)) a = -a;
        if (chance(0.5)) b = -b;
      }
      break;
    }
    default:
      throw new Error(`Unsupported operation: ${String(op)}`);
  }

  const av = intOperand(a);
  const bv = intOperand(b);
  return { a: av, b: bv, op, answer: applyOp(av.value, bv.value, op) };
}

/* ------------------------------------------------------------------ */
/* Decimals                                                            */
/* ------------------------------------------------------------------ */

/** Build a positive decimal with an exact number of decimal places. */
function makeDecimal(maxIntPart: number, places: number): Operand {
  const intPart = randInt(0, maxIntPart);
  let frac = '';
  for (let i = 0; i < places; i += 1) {
    // Force the final digit non-zero so `places` is genuinely the precision.
    frac += String(i === places - 1 ? randInt(1, 9) : randInt(0, 9));
  }
  const scale = 10n ** BigInt(places);
  const value = rat(BigInt(intPart) * scale + BigInt(frac), scale);
  return { value, kind: 'decimal', text: `${intPart}.${frac}` };
}

function operandsForDecimalDivision(): { a: Operand; b: Operand } | null {
  const divisor = makeDecimal(9, randInt(1, 2));
  const quotient = makeDecimal(9, randInt(1, 2));
  const dividend = mul(quotient.value, divisor.value);
  if (!isTerminating(dividend)) return null;
  const places = decimalPlaces(dividend);
  if (places < 1 || places > 3) return null;
  const text = toDecimalString(dividend);
  if (!text) return null;
  return { a: { value: dividend, kind: 'decimal', text }, b: divisor };
}

const DECIMAL_FALLBACKS: Record<Operation, { a: string; b: string }> = {
  add: { a: '1.5', b: '2.5' },
  sub: { a: '5.5', b: '2.5' },
  mul: { a: '1.5', b: '0.5' },
  div: { a: '7.5', b: '2.5' },
};

function decimalOperandFromText(text: string): Operand {
  const [intPart, frac = ''] = text.split('.');
  const places = frac.length;
  const scale = 10n ** BigInt(places);
  const value = rat(BigInt(intPart) * scale + BigInt(frac || '0'), scale);
  return { value, kind: 'decimal', text };
}

function genDecimal(allowNegatives: boolean, op: Operation): Problem {
  for (let attempt = 0; attempt < 400; attempt += 1) {
    let a: Operand;
    let b: Operand;

    if (op === 'div') {
      const pair = operandsForDecimalDivision();
      if (!pair) continue;
      a = pair.a;
      b = pair.b;
    } else {
      a = makeDecimal(9, randInt(1, 3));
      b = makeDecimal(9, randInt(1, 3));
    }

    if (op === 'sub' && !allowNegatives && cmp(a.value, b.value) < 0) {
      [a, b] = [b, a];
    }
    if (allowNegatives) {
      a = applySign(a, chance(0.35));
      b = applySign(b, chance(0.35));
    }

    const answer = applyOp(a.value, b.value, op);
    if (!isTerminating(answer)) continue;
    if ((op === 'mul' || op === 'div') && decimalPlaces(answer) > 4) continue;
    if (op === 'div' && Math.abs(toNumber(answer)) > 1000) continue;

    return { a, b, op, answer };
  }

  const fallback = DECIMAL_FALLBACKS[op];
  const a = decimalOperandFromText(fallback.a);
  const b = decimalOperandFromText(fallback.b);
  return { a, b, op, answer: applyOp(a.value, b.value, op) };
}

/* ------------------------------------------------------------------ */
/* Fractions & mixed numbers (never improper as an operand)            */
/* ------------------------------------------------------------------ */

function properNumerator(den: bigint): bigint {
  const max = Math.max(1, Number(den) - 1);
  let num = BigInt(randInt(1, max));
  while (gcd(num, den) !== 1n) {
    num = BigInt(randInt(1, max));
  }
  return num;
}

function makeFractionWithDen(maxWhole: number, den: bigint): Operand {
  const num = properNumerator(den);
  const whole = BigInt(randInt(0, maxWhole));
  const value = rat(whole * den + num, den);
  return {
    value,
    kind: 'fraction',
    text: '',
    frac: { whole, num, den, negative: false },
  };
}

function makeFraction(maxWhole: number, denChoices: readonly number[]): Operand {
  return makeFractionWithDen(maxWhole, BigInt(choice(denChoices)));
}

function divisorsOf(n: number): number[] {
  const out: number[] = [];
  for (let i = 2; i <= n; i += 1) {
    if (n % i === 0) out.push(i);
  }
  return out;
}

const ADD_SUB_BASES = [2, 3, 4, 5, 6, 8, 10, 12];
const MUL_DIV_DENOMS = [2, 3, 4, 5, 6];

function genFraction(
  allowNegatives: boolean,
  op: Operation,
  sameDenominator: boolean,
): Problem {
  let a: Operand;
  let b: Operand;

  if (sameDenominator) {
    // Force both operands to share one denominator.
    const choices =
      op === 'add' || op === 'sub' ? ADD_SUB_BASES : MUL_DIV_DENOMS;
    const den = BigInt(choice(choices));
    a = makeFractionWithDen(3, den);
    b = makeFractionWithDen(3, den);
  } else if (op === 'add' || op === 'sub') {
    // Share a common base so the LCM (and the mental arithmetic) stays small.
    const base = choice(ADD_SUB_BASES);
    const divisors = divisorsOf(base);
    a = makeFraction(3, divisors);
    b = makeFraction(3, divisors);
  } else {
    a = makeFraction(3, MUL_DIV_DENOMS);
    b = makeFraction(3, MUL_DIV_DENOMS);
  }

  if (op === 'sub' && !allowNegatives && cmp(a.value, b.value) < 0) {
    [a, b] = [b, a];
  }
  if (allowNegatives) {
    a = applySign(a, chance(0.4));
    b = applySign(b, chance(0.4));
  }

  return { a, b, op, answer: applyOp(a.value, b.value, op) };
}

/* ------------------------------------------------------------------ */

export interface GeneratorOptions {
  numberType: NumberType;
  allowNegatives: boolean;
  operations: readonly Operation[];
  sameDenominator?: boolean;
}

export function generateProblem(options: GeneratorOptions): Problem {
  const {
    numberType,
    allowNegatives,
    operations,
    sameDenominator = false,
  } = options;
  const op = pickOperation(operations);
  switch (numberType) {
    case 'integer':
      return genInteger(allowNegatives, op);
    case 'decimal':
      return genDecimal(allowNegatives, op);
    case 'fraction':
      return genFraction(allowNegatives, op, sameDenominator);
  }
}

export const OPERATION_SYMBOL: Record<Operation, string> = {
  add: '+',
  sub: '\u2212',
  mul: '\u00d7',
  div: '\u00f7',
};
