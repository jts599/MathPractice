import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  generateProblem,
  OPERATION_SYMBOL,
  type NumberType,
  type OperationChoice,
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

const NUMBER_TYPES: { value: NumberType; label: string }[] = [
  { value: 'integer', label: 'Whole / integer' },
  { value: 'decimal', label: 'Decimals' },
  { value: 'mixed', label: 'Mixed numbers' },
];

const OPERATION_CHOICES: { value: OperationChoice; label: string }[] = [
  { value: 'mixed', label: 'Mixed' },
  { value: 'add', label: '+' },
  { value: 'sub', label: '\u2212' },
  { value: 'mul', label: '\u00d7' },
  { value: 'div', label: '\u00f7' },
];

interface RoundResult {
  score: number;
  best: number;
  isNewBest: boolean;
}

export default function App() {
  const stored = loadConfig();

  const [phase, setPhase] = useState<Phase>('setup');
  const [numberType, setNumberType] = useState<NumberType>(
    stored?.numberType ?? 'integer',
  );
  const [allowNegatives, setAllowNegatives] = useState(
    stored?.allowNegatives ?? false,
  );
  const [opChoice, setOpChoice] = useState<OperationChoice>(
    stored?.opChoice ?? 'mixed',
  );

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

  const config: GameConfig = { numberType, allowNegatives, opChoice };
  const currentKey = configKey(config);
  const best = bestScores[currentKey] ?? 0;

  // Remember the student's preferred settings between visits.
  useEffect(() => {
    saveConfig({ numberType, allowNegatives, opChoice });
  }, [numberType, allowNegatives, opChoice]);

  const flashFeedback = (kind: Flash) => {
    setFlash(kind);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 500);
  };

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const start = useCallback(() => {
    setScore(0);
    setTimeLeft(ROUND_SECONDS);
    setFlash(null);
    setResult(null);
    setProblem(generateProblem(numberType, allowNegatives, opChoice));
    setInput('');
    setPhase('playing');
  }, [numberType, allowNegatives, opChoice]);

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
      setProblem(generateProblem(numberType, allowNegatives, opChoice));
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
            <div className="segmented">
              {NUMBER_TYPES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={numberType === option.value ? 'active' : ''}
                  onClick={() => setNumberType(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="field">
            <span className="field__label">Sign</span>
            <div className="segmented">
              <button
                type="button"
                className={!allowNegatives ? 'active' : ''}
                onClick={() => setAllowNegatives(false)}
              >
                Whole numbers
              </button>
              <button
                type="button"
                className={allowNegatives ? 'active' : ''}
                onClick={() => setAllowNegatives(true)}
              >
                Integers (&minus;)
              </button>
            </div>
          </div>

          <div className="field">
            <span className="field__label">Operation</span>
            <div className="segmented">
              {OPERATION_CHOICES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  className={opChoice === option.value ? 'active' : ''}
                  onClick={() => setOpChoice(option.value)}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>

          <div className="best">Best for these settings: {best} solved</div>

          <button type="button" className="btn btn--primary btn--block" onClick={start}>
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
          <button type="button" className="btn btn--primary btn--block" onClick={start}>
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
