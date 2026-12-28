import { createTheme } from '@mui/material/styles';

/**
 * Material UI theme aligned with SRM Xerox brand tokens in src/index.css:
 * - Primary: SRM Royal Blue (oklch(0.42 0.16 258))
 * - Secondary: SRM Gold (oklch(0.78 0.14 85))
 * - Font: Inter
 * - Radius: 10px (0.625rem)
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
          contrastText: '#fafafa',
        },
        secondary: {
          main: '#e0b12e',
          contrastText: '#171717',
        },
        error: {
          main: '#dc2626',
        },
        background: {
          default: '#ffffff',
          paper: '#ffffff',
        },
        text: {
          primary: '#171717',
          secondary: '#737373',
        },
        divider: '#e5e5e5',
      },
    },
    dark: {
      palette: {
        primary: {
          main: '#3b82f6',
          contrastText: '#fafafa',
        },
        secondary: {
          main: '#e0b12e',
          contrastText: '#171717',
        },
        error: {
          main: '#ef4444',
        },
        background: {
          default: '#0a0a0a',
          paper: '#171717',
        },
        text: {
          primary: '#fafafa',
          secondary: '#a3a3a3',
        },
        divider: '#262626',
      },
    },
  },
  shape: {
    borderRadius: 10,
  },
  typography: {
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
    button: {
      textTransform: 'none',
      fontWeight: 500,
    },
  },
});
