import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    mode: 'dark',
    primary: { main: '#6aa1ff' },
    secondary: { main: '#35c07a' },
    background: { default: '#0b1020', paper: '#151b30' },
    success: { main: '#35c07a' },
    error: { main: '#ef5350' },
    divider: 'rgba(255, 255, 255, 0.12)',
    text: { primary: '#e8ecf6', secondary: '#9aa4c0' },
  },
  shape: { borderRadius: 14 },
  typography: {
    fontFamily:
      '"Roboto", system-ui, -apple-system, "Segoe UI", Helvetica, Arial, sans-serif',
    h6: { fontWeight: 700, letterSpacing: '-0.01em' },
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiPaper: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiAppBar: {
      styleOverrides: { root: { backgroundImage: 'none' } },
    },
    MuiToggleButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600 },
      },
    },
  },
});
