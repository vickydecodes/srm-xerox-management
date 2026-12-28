import { createTheme } from '@mui/material/styles';

/**
 * Pure Material UI theme with SRM Xerox brand palette:
 * - Primary: SRM Royal Blue (#1f4ea8)
 * - Secondary: SRM Gold (#e0b12e)
 * - Font: Inter
 * Uses native Material Design component defaults & spacing.
 */
export const muiTheme = createTheme({
  cssVariables: {
    colorSchemeSelector: 'class',
  },
  colorSchemes: {
    light: {
      palette: {
        primary: {
          main: '#1f4ea8',
          dark: '#163b82',
          light: '#3b6fd4',
          contrastText: '#ffffff',
        },
        secondary: {
          main: '#e0b12e',
          dark: '#c2931b',
          light: '#ecc75e',
          contrastText: '#171717',
        },
        error: {
          main: '#dc2626',
          dark: '#b91c1c',
          contrastText: '#ffffff',
        },
        background: {
          default: '#f8fafc',
          paper: '#ffffff',
        },
        text: {
          primary: '#0f172a',
          secondary: '#64748b',
        },
        divider: '#e2e8f0',
      },
    },
    dark: {
      palette: {
        primary: {
          main: '#3b82f6',
          dark: '#2563eb',
          light: '#60a5fa',
          contrastText: '#ffffff',
        },
        secondary: {
          main: '#e0b12e',
          dark: '#c2931b',
          light: '#ecc75e',
          contrastText: '#171717',
        },
        error: {
          main: '#ef4444',
          dark: '#dc2626',
          contrastText: '#ffffff',
        },
        background: {
          default: '#0a0a0a',
          paper: '#171717',
        },
        text: {
          primary: '#f8fafc',
          secondary: '#94a3b8',
        },
        divider: '#262626',
      },
    },
  },
  shape: {
    borderRadius: 8,
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    button: {
      textTransform: 'none',
      fontWeight: 500,
    },
  },
});
