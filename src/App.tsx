import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import AppBar from '@mui/material/AppBar';
import Toolbar from '@mui/material/Toolbar';
import IconButton from '@mui/material/IconButton';
import Typography from '@mui/material/Typography';
import Container from '@mui/material/Container';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Paper from '@mui/material/Paper';
import Button from '@mui/material/Button';
import TextField from '@mui/material/TextField';
import LinearProgress from '@mui/material/LinearProgress';
import SettingsIcon from '@mui/icons-material/Settings';
import {
  ALL_OPERATIONS,
  generateProblem,
  OPERATION_SYMBOL,
  type Category,
  type GeneratorOptions,
  type NumberType,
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
import {
  findMatchingProfile,
  findProfileById,
  loadLastProfileId,
  loadUserProfiles,
  newProfileId,
  resolveProfileRef,
  saveLastProfileId,
  saveUserProfiles,
  type Profile,
} from './lib/profiles';
import { NumberDisplay } from './components/NumberDisplay';
import { ProfileSelect } from './components/ProfileSelect';
import { SettingsDrawer } from './components/SettingsDrawer';

type Phase = 'setup' | 'playing' | 'done';
type Flash = 'correct' | 'wrong' | null;

interface RoundConfig extends GeneratorOptions {
  /** Round length in seconds, snapshotted when the round starts. */
  timeLimit: number;
  key: string;
}

interface RoundResult {
  score: number;
  best: number;
  isNewBest: boolean;
}

function resolveCategory(
  category: Category,
  signAllowsNegatives: boolean,
): { numberType: NumberType; allowNegatives: boolean } {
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

function initialSettings(): GameConfig {
  const stored = loadConfig();
  return {
    category: stored?.category ?? 'whole',
    allowNegatives: stored?.allowNegatives ?? false,
    operations:
      stored?.operations && stored.operations.length > 0
        ? stored.operations
        : ALL_OPERATIONS,
    sameDenominator: stored?.sameDenominator ?? false,
    timeLimit: stored?.timeLimit ?? 60,
  };
}

interface InitialState {
  settings: GameConfig;
  activeProfileId: string | null;
  userProfiles: Profile[];
}

/**
 * Profile precedence on load: `?profile=` URL parameter, then the last profile
 * the user selected, then their persisted settings.
 */
function resolveInitialState(): InitialState {
  const userProfiles = loadUserProfiles();

  const requested = new URLSearchParams(window.location.search).get('profile');
  if (requested) {
    const profile = resolveProfileRef(requested, userProfiles);
    if (profile) {
      return {
        settings: { ...profile.config },
        activeProfileId: profile.id,
        userProfiles,
      };
    }
  }

  const lastId = loadLastProfileId();
  if (lastId) {
    const profile = findProfileById(lastId, userProfiles);
    if (profile) {
      return {
        settings: { ...profile.config },
        activeProfileId: profile.id,
        userProfiles,
      };
    }
  }

  const stored = initialSettings();
  const match = findMatchingProfile(stored, userProfiles);
  return { settings: stored, activeProfileId: match?.id ?? null, userProfiles };
}

export default function App() {
  const [initial] = useState(resolveInitialState);
  const [settings, setSettings] = useState<GameConfig>(initial.settings);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [phase, setPhase] = useState<Phase>('setup');
  const [round, setRound] = useState<RoundConfig | null>(null);
  const [problem, setProblem] = useState<Problem | null>(null);
  const [input, setInput] = useState('');
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(settings.timeLimit);
  const [flash, setFlash] = useState<Flash>(null);
  const [result, setResult] = useState<RoundResult | null>(null);
  const [bestScores, setBestScores] = useState<Record<string, number>>(() =>
    loadBestScores(),
  );
  const [userProfiles, setUserProfiles] = useState<Profile[]>(initial.userProfiles);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(
    initial.activeProfileId,
  );

  const inputRef = useRef<HTMLInputElement>(null);
  const flashTimer = useRef<number | undefined>(undefined);

  const best = bestScores[configKey(settings)] ?? 0;
  const activeProfile = findProfileById(activeProfileId, userProfiles);
  const profileName = activeProfile?.name ?? 'Custom';

  // Persist settings whenever they change.
  useEffect(() => {
    saveConfig(settings);
  }, [settings]);

  // Remember the last selected profile (null = custom settings).
  useEffect(() => {
    saveLastProfileId(activeProfileId);
  }, [activeProfileId]);

  const flashFeedback = (kind: Flash) => {
    setFlash(kind);
    window.clearTimeout(flashTimer.current);
    flashTimer.current = window.setTimeout(() => setFlash(null), 500);
  };

  useEffect(() => () => window.clearTimeout(flashTimer.current), []);

  const start = useCallback(() => {
    const active = resolveCategory(settings.category, settings.allowNegatives);
    const nextRound: RoundConfig = {
      numberType: active.numberType,
      allowNegatives: active.allowNegatives,
      operations: settings.operations,
      sameDenominator: settings.sameDenominator,
      timeLimit: settings.timeLimit,
      key: configKey(settings),
    };
    setRound(nextRound);
    setScore(0);
    setTimeLeft(settings.timeLimit);
    setFlash(null);
    setResult(null);
    setProblem(generateProblem(nextRound));
    setInput('');
    setPhase('playing');
    setDrawerOpen(false);
  }, [settings]);

  const finish = useCallback(() => {
    setPhase('done');
    const key = round?.key ?? configKey(settings);
    const previous = bestScores[key] ?? 0;
    const isNewBest = score > previous;
    setResult({ score, best: Math.max(previous, score), isNewBest });
    if (isNewBest) {
      const updated = { ...bestScores, [key]: score };
      setBestScores(updated);
      saveBestScores(updated);
    }
  }, [score, round, bestScores, settings]);

  const profileKey = activeProfile?.id ?? null;

  const handleManualChange = useCallback((next: GameConfig) => {
    setSettings(next);
    setActiveProfileId(null);
  }, []);

  const handleLoadProfile = useCallback((profile: Profile) => {
    setSettings({ ...profile.config });
    setActiveProfileId(profile.id);
  }, []);

  const handleSaveAsProfile = useCallback(
    (name: string) => {
      const profile: Profile = {
        id: newProfileId(),
        name,
        config: { ...settings },
      };
      setUserProfiles((prev) => {
        const updated = [...prev, profile];
        saveUserProfiles(updated);
        return updated;
      });
      setActiveProfileId(profile.id);
    },
    [settings],
  );

  const handleUpdateProfile = useCallback(() => {
    if (!profileKey) return;
    setUserProfiles((prev) => {
      const updated = prev.map((profile) =>
        profile.id === profileKey
          ? { ...profile, config: { ...settings } }
          : profile,
      );
      saveUserProfiles(updated);
      return updated;
    });
  }, [profileKey, settings]);

  const handleDeleteProfile = useCallback(() => {
    if (!profileKey) return;
    setUserProfiles((prev) => {
      const updated = prev.filter((profile) => profile.id !== profileKey);
      saveUserProfiles(updated);
      return updated;
    });
    setActiveProfileId(null);
  }, [profileKey]);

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
    if (phase !== 'playing' || !round || !problem || input.trim() === '') return;

    if (isCorrect(problem, round.numberType, input)) {
      setScore((s) => s + 1);
      flashFeedback('correct');
      setProblem(generateProblem(round));
      setInput('');
    } else {
      flashFeedback('wrong');
      setInput('');
    }
    inputRef.current?.focus();
  };

  const inputMode: 'decimal' | 'numeric' | 'text' =
    round?.numberType === 'decimal'
      ? 'decimal'
      : round?.numberType === 'integer' && !round.allowNegatives
        ? 'numeric'
        : 'text';

  const timePercent = round ? (timeLeft / round.timeLimit) * 100 : 0;

  return (
    <Box sx={{ minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          bgcolor: 'rgba(21, 27, 48, 0.85)',
          backdropFilter: 'blur(8px)',
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Toolbar>
          <Typography variant="h6" sx={{ flexGrow: 1 }}>
            Math Practice
          </Typography>
          <IconButton
            color="inherit"
            edge="end"
            aria-label="Open settings"
            onClick={() => setDrawerOpen(true)}
          >
            <SettingsIcon />
          </IconButton>
        </Toolbar>
      </AppBar>

      <Container
        maxWidth="sm"
        sx={{
          flexGrow: 1,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          gap: 3,
          py: 4,
        }}
      >
        {phase === 'setup' && (
          <Stack spacing={3} alignItems="center" textAlign="center">
            <Stack spacing={1}>
              <Typography variant="h4" fontWeight={800}>
                Ready to practice?
              </Typography>
              <Typography color="text.secondary">
                Solve as many problems as you can before time runs out.
              </Typography>
            </Stack>

            <Stack
              spacing={1}
              alignItems="center"
              sx={{ width: '100%', maxWidth: 280 }}
            >
              <ProfileSelect
                profileName={profileName}
                activeProfileId={activeProfileId}
                userProfiles={userProfiles}
                onLoadProfile={handleLoadProfile}
                size="medium"
              />
              <Typography variant="body2" color="text.secondary">
                Best: {best}
              </Typography>
            </Stack>

            <Button
              variant="contained"
              size="large"
              onClick={start}
              sx={{ px: 6, py: 1.5, borderRadius: 3, fontSize: '1.05rem' }}
            >
              Start {settings.timeLimit}-second round
            </Button>
          </Stack>
        )}

        {phase === 'playing' && round && problem && (
          <Stack spacing={3}>
            <Box sx={{ display: 'flex', gap: 2 }}>
              <Paper
                variant="outlined"
                sx={{ flex: 1, py: 1.5, textAlign: 'center' }}
              >
                <Typography variant="h4" fontWeight={800}>
                  {timeLeft}
                </Typography>
                <Typography variant="overline" color="text.secondary">
                  Seconds
                </Typography>
              </Paper>
              <Paper
                variant="outlined"
                sx={{ flex: 1, py: 1.5, textAlign: 'center' }}
              >
                <Typography variant="h4" fontWeight={800}>
                  {score}
                </Typography>
                <Typography variant="overline" color="text.secondary">
                  Solved
                </Typography>
              </Paper>
            </Box>

            <LinearProgress
              variant="determinate"
              value={timePercent}
              sx={{ height: 8, borderRadius: 4 }}
            />

            <Paper variant="outlined" sx={{ p: 3, borderRadius: 3 }}>
              <Box
                className="problem"
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexWrap: 'wrap',
                  gap: 2,
                  minHeight: '3.4rem',
                  mb: 3,
                  fontSize: '2.5rem',
                  fontWeight: 700,
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                <NumberDisplay operand={problem.a} />
                <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                  {OPERATION_SYMBOL[problem.op]}
                </Box>
                <NumberDisplay operand={problem.b} />
                <Box component="span" sx={{ color: 'text.secondary', fontWeight: 500 }}>
                  =
                </Box>
              </Box>

              <Box
                component="form"
                onSubmit={submit}
                className={flash === 'wrong' ? 'shake' : undefined}
                sx={{ display: 'flex', gap: 1.5 }}
              >
                <TextField
                  inputRef={inputRef}
                  value={input}
                  onChange={(event) => setInput(event.target.value)}
                  placeholder={answerPlaceholder(round.numberType)}
                  fullWidth
                  autoComplete="off"
                  color={
                    flash === 'correct'
                      ? 'success'
                      : flash === 'wrong'
                        ? 'error'
                        : 'primary'
                  }
                  inputProps={{
                    inputMode,
                    autoCorrect: 'off',
                    autoCapitalize: 'off',
                    spellCheck: false,
                    enterKeyHint: 'go',
                    'aria-label': 'Your answer',
                    style: {
                      textAlign: 'center',
                      fontSize: '1.5rem',
                      fontWeight: 700,
                    },
                  }}
                />
                <Button type="submit" variant="contained" size="large">
                  Check
                </Button>
              </Box>

              <Box sx={{ minHeight: 28, mt: 1, textAlign: 'center' }}>
                {flash === 'correct' && (
                  <Typography color="success.main" fontWeight={700}>
                    {'\u2713'} Correct
                  </Typography>
                )}
                {flash === 'wrong' && (
                  <Typography color="error.main" fontWeight={700}>
                    {'\u2717'} Try again
                  </Typography>
                )}
              </Box>

              {round.numberType === 'fraction' && (
                <Typography
                  variant="caption"
                  color="text.secondary"
                  display="block"
                  textAlign="center"
                >
                  Answers in simplest form &middot; improper or mixed both OK
                </Typography>
              )}
            </Paper>

            <Button variant="text" color="inherit" onClick={finish}>
              End round
            </Button>
          </Stack>
        )}

        {phase === 'done' && result && (
          <Stack spacing={2} alignItems="center" textAlign="center">
            <Typography variant="overline" color="text.secondary">
              Time&rsquo;s up
            </Typography>
            <Typography variant="h2" fontWeight={900} lineHeight={1}>
              {result.score}
            </Typography>
            <Typography color="text.secondary">problems solved</Typography>
            <Typography color="primary" fontWeight={700}>
              {result.isNewBest ? 'New best!' : `Best: ${result.best}`}
            </Typography>
            <Button
              variant="contained"
              size="large"
              fullWidth
              onClick={start}
              sx={{ py: 1.5, borderRadius: 3 }}
            >
              Go again
            </Button>
            <Button fullWidth onClick={() => setPhase('setup')}>
              Back to start
            </Button>
          </Stack>
        )}
      </Container>

      <SettingsDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        settings={settings}
        onChange={handleManualChange}
        best={best}
        profileName={profileName}
        activeProfileId={activeProfileId}
        userProfiles={userProfiles}
        onLoadProfile={handleLoadProfile}
        onSaveAsProfile={handleSaveAsProfile}
        onUpdateProfile={handleUpdateProfile}
        onDeleteProfile={handleDeleteProfile}
      />
    </Box>
  );
}
