import { useId } from 'react';
import type { ReactNode } from 'react';
import FormControl from '@mui/material/FormControl';
import InputLabel from '@mui/material/InputLabel';
import Select from '@mui/material/Select';
import MenuItem from '@mui/material/MenuItem';
import ListSubheader from '@mui/material/ListSubheader';
import { BUILTIN_PROFILES, type Profile } from '../lib/profiles';

const CUSTOM_ID = '__custom__';

/** Small, muted, uppercase label that reads clearly as a group heading. */
function GroupHeader({ children }: { children: ReactNode }) {
  return (
    <ListSubheader
      sx={{
        bgcolor: 'background.paper',
        color: 'text.secondary',
        fontSize: 11,
        fontWeight: 700,
        letterSpacing: '0.09em',
        textTransform: 'uppercase',
        lineHeight: '30px',
      }}
    >
      {children}
    </ListSubheader>
  );
}

interface ProfileSelectProps {
  profileName: string;
  activeProfileId: string | null;
  userProfiles: Profile[];
  onLoadProfile: (profile: Profile) => void;
  size?: 'small' | 'medium';
}

/**
 * Dropdown that shows the current profile and lets the user pick another.
 * Selecting a profile loads its settings.
 */
export function ProfileSelect({
  profileName,
  activeProfileId,
  userProfiles,
  onLoadProfile,
  size = 'small',
}: ProfileSelectProps) {
  const labelId = useId();
  const profiles = [...BUILTIN_PROFILES, ...userProfiles];
  const isKnown = profiles.some((profile) => profile.id === activeProfileId);
  const value = isKnown ? (activeProfileId as string) : CUSTOM_ID;

  return (
    <FormControl fullWidth size={size}>
      <InputLabel id={labelId}>Profile</InputLabel>
      <Select
        labelId={labelId}
        label="Profile"
        value={value}
        renderValue={() => profileName}
        onChange={(event) => {
          const profile = profiles.find(
            (item) => item.id === event.target.value,
          );
          if (profile) onLoadProfile(profile);
        }}
      >
        {/* Hidden sentinel: keeps the Select value valid when settings are
            custom, without offering "Custom" as a selectable option. */}
        <MenuItem value={CUSTOM_ID} sx={{ display: 'none' }} />
        <GroupHeader>Class</GroupHeader>
        {BUILTIN_PROFILES.map((profile) => (
          <MenuItem key={profile.id} value={profile.id}>
            {profile.name}
          </MenuItem>
        ))}
        {userProfiles.length > 0 && <GroupHeader>Saved</GroupHeader>}
        {userProfiles.map((profile) => (
          <MenuItem key={profile.id} value={profile.id}>
            {profile.name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
}
