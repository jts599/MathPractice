import type { Operand } from '../lib/generator';

/** Renders an integer/decimal/fraction operand in a readable form. */
export function NumberDisplay({ operand }: { operand: Operand }) {
  const { frac } = operand;

  if (operand.kind === 'fraction' && frac) {
    const isNegative = frac.negative && (frac.whole !== 0n || frac.num !== 0n);
    return (
      <span className="number number--fraction">
        {isNegative && <span className="number__sign">{'\u2212'}</span>}
        {frac.whole > 0n && (
          <span className="number__whole">{frac.whole.toString()}</span>
        )}
        {frac.num > 0n && (
          <span className="frac">
            <span className="frac__num">{frac.num.toString()}</span>
            <span className="frac__den">{frac.den.toString()}</span>
          </span>
        )}
      </span>
    );
  }

  return <span className="number">{operand.text}</span>;
}
