import { useState } from 'react';
import type { ReactNode } from 'react';
import Drawer from '@mui/material/Drawer';
import Box from '@mui/material/Box';
import Stack from '@mui/material/Stack';
import Divider from '@mui/material/Divider';
import Typography from '@mui/material/Typography';
import IconButton from '@mui/material/IconButton';
import Button from '@mui/material/Button';
import Chip from '@mui/material/Chip';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import ListSubheader from '@mui/material/ListSubheader';
import ToggleButton from '@mui/material/ToggleButton';
import FormControlLabel from '@mui/material/FormControlLabel';
import Switch from '@mui/material/Switch';
import Slider from '@mui/material/Slider';
import Dialog from '@mui/material/Dialog';
import DialogTitle from '@mui/material/DialogTitle';
import DialogContent from '@mui/material/DialogContent';
import DialogActions from '@mui/material/DialogActions';
import TextField from '@mui/material/TextField';
import CloseIcon from '@mui/icons-material/Close';
import {
  ALL_OPERATIONS,
  OPERATION_SYMBOL,
  type Category,
  type Operation,
} from '../lib/generator';
import type { GameConfig } from '../lib/storage';
import {
  BUILTIN_PROFILES,
  isNameTaken,
  type Profile,
} from '../lib/profiles';

const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'whole', label: 'Whole' },
  { value: 'integer', label: 'Integer' },
  { value: 'decimal', label: 'Decimal' },
  { value: 'fraction', label: 'Fraction' },
];

const OPERATION_LABEL: Record<Operation, string> = {
  add: 'Add',
  sub: 'Subtract',
  mul: 'Multiply',
  div: 'Divide',
};

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  settings: GameConfig;
  onChange: (next: GameConfig) => void;
  best: number;
  profileName: string;
  activeProfileId: string | null;
  userProfiles: Profile[];
  onLoadProfile: (profile: Profile) => void;
  onSaveAsProfile: (name: string) => void;
  onUpdateProfile: () => void;
  onDeleteProfile: () => void;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <Stack spacing={1.25}>
      <Typography variant="overline" color="text.secondary">
        {title}
      </Typography>
      {children}
    </Stack>
  );
}

export function SettingsDrawer({
  open,
  onClose,
  settings,
  onChange,
  best,
  profileName,
  activeProfileId,
  userProfiles,
  onLoadProfile,
  onSaveAsProfile,
  onUpdateProfile,
  onDeleteProfile,
}: SettingsDrawerProps) {
  const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const [newName, setNewName] = useState('');

  const update = (patch: Partial<GameConfig>) => onChange({ ...settings, ...patch });

  const toggleOperation = (op: Operation) => {
    const has = settings.operations.includes(op);
    if (has && settings.operations.length === 1) return; // keep at least one
    update({
      operations: has
        ? settings.operations.filter((item) => item !== op)
        : [...settings.operations, op],
    });
  };

  const activeUserProfile =
    userProfiles.find((profile) => profile.id === activeProfileId) ?? null;

  const trimmedName = newName.trim();
  const nameTaken = trimmedName.length > 0 && isNameTaken(trimmedName, userProfiles);

  const openSaveDialog = () => {
    setNewName(profileName === 'Custom' ? '' : `${profileName} copy`);
    setSaveOpen(true);
  };

  const handleSave = () => {
    if (!trimmedName || nameTaken) return;
    onSaveAsProfile(trimmedName);
    setSaveOpen(false);
  };

  const showsSignToggle =
    settings.category === 'decimal' || settings.category === 'fraction';

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={onClose}
      PaperProps={{ sx: { width: { xs: '100%', sm: 380 } } }}
    >
      <Stack sx={{ p: 3, height: '100%' }} spacing={3}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="h6">Settings</Typography>
          <IconButton onClick={onClose} aria-label="Close settings" edge="end">
            <CloseIcon />
          </IconButton>
        </Stack>

        <Section title="Profile">
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            spacing={1}
          >
            <Typography variant="body2" color="text.secondary">
              Selected
            </Typography>
            <Chip
              size="small"
              color={profileName === 'Custom' ? 'default' : 'primary'}
              label={profileName}
            />
          </Stack>

          <Button
            variant="outlined"
            fullWidth
            onClick={(event) => setMenuAnchor(event.currentTarget)}
          >
            Load profile
          </Button>
          <Menu
            anchorEl={menuAnchor}
            open={Boolean(menuAnchor)}
            onClose={() => setMenuAnchor(null)}
          >
            <ListSubheader>Built-in</ListSubheader>
            {BUILTIN_PROFILES.map((profile) => (
              <MenuItem
                key={profile.id}
                selected={profile.id === activeProfileId}
                onClick={() => {
                  onLoadProfile(profile);
                  setMenuAnchor(null);
                }}
              >
                {profile.name}
              </MenuItem>
            ))}
            {userProfiles.length > 0 && <ListSubheader>Saved</ListSubheader>}
            {userProfiles.map((profile) => (
              <MenuItem
                key={profile.id}
                selected={profile.id === activeProfileId}
                onClick={() => {
                  onLoadProfile(profile);
                  setMenuAnchor(null);
                }}
              >
                {profile.name}
              </MenuItem>
            ))}
          </Menu>

          <Button variant="text" fullWidth onClick={openSaveDialog}>
            Save current as profile
          </Button>

          {activeUserProfile && (
            <Stack direction="row" spacing={1}>
              <Button variant="text" fullWidth onClick={onUpdateProfile}>
                Update &ldquo;{activeUserProfile.name}&rdquo;
              </Button>
              <Button variant="text" color="error" fullWidth onClick={onDeleteProfile}>
                Delete
              </Button>
            </Stack>
          )}
        </Section>

        <Divider />

        <Section title="Numbers">
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            {CATEGORIES.map((option) => (
              <ToggleButton
                key={option.value}
                value={option.value}
                selected={settings.category === option.value}
                onChange={() => update({ category: option.value })}
                sx={{ py: 1.25 }}
              >
                {option.label}
              </ToggleButton>
            ))}
          </Box>
        </Section>

        {showsSignToggle && (
          <Section title="Sign">
            <Stack direction="row" spacing={1}>
              <ToggleButton
                value="positive"
                selected={!settings.allowNegatives}
                onChange={() => update({ allowNegatives: false })}
                sx={{ flex: 1, py: 1.25 }}
              >
                Positive only
              </ToggleButton>
              <ToggleButton
                value="both"
                selected={settings.allowNegatives}
                onChange={() => update({ allowNegatives: true })}
                sx={{ flex: 1, py: 1.25 }}
              >
                Positive &amp; negative
              </ToggleButton>
            </Stack>
          </Section>
        )}

        {settings.category === 'fraction' && (
          <Section title="Fractions">
            <FormControlLabel
              control={
                <Switch
                  checked={settings.sameDenominator}
                  onChange={(event) =>
                    update({ sameDenominator: event.target.checked })
                  }
                />
              }
              label="Same denominator"
            />
            <Typography variant="caption" color="text.secondary">
              Both fractions in a problem share one denominator.
            </Typography>
          </Section>
        )}

        <Section title="Operations">
          <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1 }}>
            {ALL_OPERATIONS.map((op) => (
              <ToggleButton
                key={op}
                value={op}
                selected={settings.operations.includes(op)}
                onChange={() => toggleOperation(op)}
                sx={{ py: 1.25, gap: 1 }}
              >
                <Box component="span" sx={{ fontSize: '1.15rem', lineHeight: 1 }}>
                  {OPERATION_SYMBOL[op]}
                </Box>
                <Box component="span">{OPERATION_LABEL[op]}</Box>
              </ToggleButton>
            ))}
          </Box>
          <Typography variant="caption" color="text.secondary">
            Pick one or more.
          </Typography>
        </Section>

        <Section title="Time limit">
          <Slider
            value={settings.timeLimit}
            min={15}
            max={300}
            step={15}
            marks={[
              { value: 60, label: '1m' },
              { value: 180, label: '3m' },
              { value: 300, label: '5m' },
            ]}
            valueLabelDisplay="auto"
            valueLabelFormat={(value) => `${value}s`}
            onChange={(_, value) => update({ timeLimit: value as number })}
            sx={{ mx: 1 }}
          />
          <Typography variant="caption" color="text.secondary">
            {settings.timeLimit} seconds per round.
          </Typography>
        </Section>

        <Box sx={{ flexGrow: 1 }} />

        <Divider />
        <Stack direction="row" justifyContent="space-between" alignItems="baseline">
          <Typography variant="body2" color="text.secondary">
            Best for these settings
          </Typography>
          <Typography variant="h6">{best}</Typography>
        </Stack>
      </Stack>

      <Dialog open={saveOpen} onClose={() => setSaveOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>Save profile</DialogTitle>
        <DialogContent>
          <TextField
            autoFocus
            margin="dense"
            fullWidth
            label="Profile name"
            value={newName}
            error={nameTaken}
            helperText={nameTaken ? 'That name is already in use.' : ' '}
            onChange={(event) => setNewName(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleSave();
            }}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSaveOpen(false)}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSave}
            disabled={!trimmedName || nameTaken}
          >
            Save
          </Button>
        </DialogActions>
      </Dialog>
    </Drawer>
  );
}
