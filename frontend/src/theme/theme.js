import { createTheme } from '@mui/material/styles';

/**
 * SRM brand palette mapped from the original CSS OKLCH tokens:
 * - Primary: SRM Royal Blue  (oklch(0.42 0.16 258) ≈ #1447a6)
 * - Secondary: SRM Gold      (oklch(0.78 0.14 85)  ≈ #d9a726)
 * - Destructive / Error:     (oklch(0.577 0.245 27.325) ≈ #dc2626)
 */
export const chartColors = {
  light: [
    '#1447a6', // chart-1  Royal Blue
    '#2563eb', // chart-2  Blue
    '#3b82f6', // chart-3  Light Blue
    '#60a5fa', // chart-4  Sky Blue
    '#d9a726', // chart-5  SRM Gold
    '#ca8a04', // chart-6  Amber Gold
    '#b45309', // chart-7  Deep Amber
    '#eab308', // chart-8  Bright Gold
    '#8b5cf6', // chart-9  Purple
    '#a855f7', // chart-10 Violet
    '#22c55e', // chart-11 Green
    '#16a34a', // chart-12 Emerald
    '#15803d', // chart-13 Deep Green
    '#ef4444', // chart-14 Red
    '#dc2626', // chart-15 Deep Red
    '#14b8a6', // chart-16 Teal
    '#06b6d4', // chart-17 Cyan
    '#9ca3af', // chart-18 Neutral
    '#6b7280', // chart-19 Slate
    '#4b5563', // chart-20 Dark Slate
  ],
  dark: [
    '#60a5fa',
    '#e0b443',
    '#fbbf24',
    '#c084fc',
    '#fb7185',
  ],
};

const commonTypography = {
  fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
  h1: { fontSize: '2.25rem', fontWeight: 600, letterSpacing: '-0.025em' },
  h2: { fontSize: '1.875rem', fontWeight: 600, letterSpacing: '-0.025em' },
  h3: { fontSize: '1.5rem', fontWeight: 600, letterSpacing: '-0.02em' },
  h4: { fontSize: '1.25rem', fontWeight: 600, letterSpacing: '-0.015em' },
  h5: { fontSize: '1.125rem', fontWeight: 600 },
  h6: { fontSize: '1rem', fontWeight: 600 },
  button: { textTransform: 'none', fontWeight: 500 },
};

const commonComponents = {
  MuiButton: {
    defaultProps: {
      disableElevation: true,
    },
    styleOverrides: {
      root: {
        borderRadius: 8,
      },
    },
  },
  MuiCard: {
    defaultProps: {
      variant: 'outlined',
    },
    styleOverrides: {
      root: {
        borderRadius: 10,
      },
    },
  },
  MuiPaper: {
    styleOverrides: {
      rounded: {
        borderRadius: 10,
      },
    },
  },
  MuiDialog: {
    styleOverrides: {
      paper: {
        borderRadius: 12,
      },
    },
  },
  MuiOutlinedInput: {
    styleOverrides: {
      root: {
        borderRadius: 8,
      },
    },
  },
  MuiChip: {
    styleOverrides: {
      root: {
        fontWeight: 500,
      },
    },
  },
};

export function createAppTheme(mode = 'light') {
  const isDark = mode === 'dark';

  return createTheme({
    palette: {
      mode,
      primary: isDark
        ? {
            main: '#60a5fa',
            light: '#93c5fd',
            dark: '#2563eb',
            contrastText: '#0f172a',
          }
        : {
            main: '#1447a6',
            light: '#2563eb',
            dark: '#0f3680',
            contrastText: '#fafafa',
          },
      secondary: isDark
        ? {
            main: '#e0b443',
            light: '#facc15',
            dark: '#b48a1e',
            contrastText: '#171717',
          }
        : {
            main: '#d9a726',
            light: '#eab308',
            dark: '#b48414',
            contrastText: '#171717',
          },
      error: isDark
        ? { main: '#f87171', contrastText: '#171717' }
        : { main: '#dc2626', contrastText: '#fafafa' },
      background: isDark
        ? { default: '#171717', paper: '#262626' }
        : { default: '#f9fafb', paper: '#ffffff' },
      text: isDark
        ? { primary: '#fafafa', secondary: '#a3a3a3' }
        : { primary: '#171717', secondary: '#737373' },
      divider: isDark ? 'rgba(255, 255, 255, 0.12)' : '#e5e7eb',
    },
    shape: {
      borderRadius: 10,
    },
    typography: commonTypography,
    components: commonComponents,
  });
}

export const lightTheme = createAppTheme('light');
export const darkTheme = createAppTheme('dark');
export default lightTheme;
