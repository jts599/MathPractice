import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  ALL_OPERATIONS,
  generateProblem,
  OPERATION_SYMBOL,
  type Category,
  type NumberType,
  type Operation,
  type Problem,
} from './lib/generator';
import { answerPlaceholder, isCorrect } from './lib/answer';
import {
  configKey,
  loadBestScores,
  loadConfig,
  saveBestScores,
  saveConfig,
  type GameConfig,
} from './lib/storage';
import { NumberDisplay } from './components/NumberDisplay';

const ROUND_SECONDS = 60;

type Phase = 'setup' | 'playing' | 'done';
type Flash = 'correct' | 'wrong' | null;

const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'whole', label: 'Whole' },
  { value: 'integer', label: 'Integer' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'fraction', label: 'Fraction' },
];

interface ActiveType {
  numberType: NumberType;
  allowNegatives: boolean;
}

/** Map the top-level category (plus the sign setting) to a generator mode. */
function resolveCategory(
  category: Category,
  signAllowsNegatives: boolean,
): ActiveType {
  switch (category) {
    case 'whole':
      return { numberType: 'integer', allowNegatives: false };
    case 'integer':
      return { numberType: 'integer', allowNegatives: true };
    case 'decimal':
      return { numberType: 'decimal', allowNegatives: signAllowsNegatives };
    case 'fraction':
      return { numberType: 'fraction', allowNegatives: signAllowsNegatives };
  }
}

interface RoundResult {
  score: number;
  best: number;
  isNewBest: boolean;
}

export default function App() {
  const stored = loadConfig();
  const storedOperations =
    stored?.operations && stored.operations.length > 0
      ? stored.operations
      : ALL_OPERATIONS;

  const [phase, setPhase] = useState<Phase>('setup');
  const [category, setCategory] = useState<Category>(stored?.category ?? 'whole');
  const [signAllowsNegatives, setSignAllowsNegatives] = useState(
    stored?.allowNegatives ?? false,
  );
  const [operations, setOperations] = useState<Operation[]>(storedOperations);

  const [problem, setProblem] = useState<Problem | null>(null);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [flash, setFlash] = useState<Flash>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [bestScores, setBestScores] = useState<Record<string, number>>(() =>
    loadBestScores(),
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const flashTimer = useRef<number | undefined>(undefined);

  const config: GameConfig = {
    category,
    allowNegatives: signAllowsNegatives,
    operations,
  };
  const currentKey = configKey(config);
  const best = bestScores[currentKey] ?? 0;

  const { numberType, allowNegatives } = resolveCategory(
    category,
    signAllowsNegatives,
  );
  const showsSignToggle = category === 'decimal' || category === 'fraction';

  // Remember the student's preferred settings between visits.
  useEffect(() => {
    saveConfig({ category, allowNegatives: signAllowsNegatives, operations });
  }, [category, signAllowsNegatives, operations]);

  const flashFeedback = (kind: Flash) => {
    setFlash(kind);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 500);
  };

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const toggleOperation = (op: Operation) => {
    setOperations((prev) => {
      if (prev.includes(op)) {
        // Keep at least one operation selected.
        return prev.length === 1 ? prev : prev.filter((item) => item !== op);
      }
      return [...prev, op];
    });
  };

  const start = useCallback(() => {
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setFlash(null);
    setResult(null);
    setProblem(generateProblem(numberType, allowNegatives, operations));
    setInput('');
    setPhase('playing');
  }, [numberType, allowNegatives, operations]);

  const finish = useCallback(() => {
    setPhase('done');
    const previous = bestScores[currentKey] ?? 0;
    const isNewBest = score > previous;
    setResult({ score, best: Math.max(previous, score), isNewBest });
    if (isNewBest) {
      const updated = { ...bestScores, [currentKey]: score };
      setBestScores(updated);
      saveBestScores(updated);
    }
  }, [score, currentKey, bestScores]);

  // One-second countdown while a round is active.
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((t) => (t <= 1 ? 0 : t - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) finish();
  }, [phase, timeLeft, finish]);

  // Keep the answer field focused so students can just keep typing.
  useEffect(() => {
    if (phase === 'playing') inputRef.current?.focus();
  }, [phase, problem]);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (phase !== 'playing' || !problem || input.trim() === '') return;

    if (isCorrect(problem, numberType, input)) {
      setScore((s) => s + 1);
      flashFeedback('correct');
      setProblem(generateProblem(numberType, allowNegatives, operations));
      setInput('');
    } else {
      flashFeedback('wrong');
      setInput('');
    }
    inputRef.current?.focus();
  };

  const inputMode =
    numberType === 'decimal'
      ? 'decimal'
      : numberType === 'integer' && !allowNegatives
        ? 'numeric'
        : 'text';

  const timePercent = (timeLeft / ROUND_SECONDS) * 100;

  return (
    <main className="app">
      <header className="app__header">
        <h1>Math Practice</h1>
        <p className="app__tagline">
          How many problems can you solve in one minute?
        </p>
      </header>

      {phase === 'setup' && (
        <section className="card">
          <div className="field">
            <span className="field__label">Numbers</span>
            <div className="segmented segmented--grid">
              {CATEGORIES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={category === option.value ? 'active' : ''}
                  onClick={() => setCategory(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          {showsSignToggle && (
            <div className="field">
              <span className="field__label">Sign</span>
              <div className="segmented">
                <button
                  type="button"
                  className={!signAllowsNegatives ? 'active' : ''}
                  onClick={() => setSignAllowsNegatives(false)}
                >
                  Positive only
                </button>
                <button
                  type="button"
                  className={signAllowsNegatives ? 'active' : ''}
                  onClick={() => setSignAllowsNegatives(true)}
                >
                  Positive &amp; negative
                </button>
              </div>
            </div>
          )}

          <div className="field">
            <span className="field__label">Operations</span>
            <div className="segmented">
              {ALL_OPERATIONS.map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={operations.includes(option)}
                  className={operations.includes(option) ? 'active' : ''}
                  onClick={() => toggleOperation(option)}
                >
                  {OPERATION_SYMBOL[option]}
                </button>
              ))}
            </div>
            <span className="field__hint">Pick one or more.</span>
          </div>

          <div className="best">Best for these settings: {best} solved</div>

          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={start}
          >
            Start 60-second round
          </button>
        </section>
      )}

      {phase === 'playing' && (
        <>
          <div className="hud">
            <div className="hud__stat">
              <span className="hud__value">{timeLeft}</span>
              <span className="hud__label">seconds</span>
            </div>
            <div className="hud__stat">
              <span className="hud__value">{score}</span>
              <span className="hud__label">solved</span>
            </div>
          </div>

          <div className="timebar" aria-hidden="true">
            <div className="timebar__fill" style={{ width: `${timePercent}%` }} />
          </div>

          {problem && (
            <section className="card card--problem">
              <div className="problem">
                <NumberDisplay operand={problem.a} />
                <span className="problem__op">{OPERATION_SYMBOL[problem.op]}</span>
                <NumberDisplay operand={problem.b} />
                <span className="problem__op">=</span>
              </div>

              <form
                className={`answer ${flash ? `answer--${flash}` : ''}`}
                onSubmit={submit}
              >
                <input
                  ref={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  inputMode={inputMode}
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  enterKeyHint="go"
                  placeholder={answerPlaceholder(numberType)}
                  aria-label="Your answer"
                />
                <button type="submit" className="btn btn--primary">
                  Check
                </button>
              </form>

              <div
                className={`feedback ${flash ? `feedback--${flash}` : ''}`}
                role="status"
                aria-live="polite"
              >
                {flash === 'correct' && '\u2713 Correct'}
                {flash === 'wrong' && '\u2717 Try again'}
              </div>

              {numberType === 'fraction' && (
                <p className="hint">
                  Answers in simplest form &middot; improper or mixed fraction both
                  OK
                </p>
              )}
            </section>
          )}

          <button type="button" className="btn btn--ghost" onClick={finish}>
            End round
          </button>
        </>
      )}

      {phase === 'done' && result && (
        <section className="card card--done">
          <h2>Time&rsquo;s up</h2>
          <div className="result">{result.score}</div>
          <p className="result__label">problems solved</p>
          <p className="best-line">
            {result.isNewBest ? 'New best!' : `Best: ${result.best}`}
          </p>
          <button
            type="button"
            className="btn btn--primary btn--block"
            onClick={start}
          >
            Go again
          </button>
          <button
            type="button"
            className="btn btn--ghost btn--block"
            onClick={() => setPhase('setup')}
          >
            Change settings
          </button>
        </section>
      )}
    </main>
  );
}
