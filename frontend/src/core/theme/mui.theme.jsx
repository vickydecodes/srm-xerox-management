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
          dark: '#163b82',
          light: '#3b6fd4',
          contrastText: '#fafafa',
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
          default: '#ffffff',
          paper: '#ffffff',
        },
        text: {
          primary: '#171717',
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
          contrastText: '#fafafa',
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
          primary: '#fafafa',
          secondary: '#94a3b8',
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
      letterSpacing: '-0.01em',
    },
  },
  components: {
    MuiButton: {
      defaultProps: {
        disableElevation: false,
      },
      styleOverrides: {
        root: {
          borderRadius: 8,
          fontSize: '0.875rem',
          fontWeight: 500,
          lineHeight: 1,
          paddingInline: 14,
          transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
          '&:active': {
            transform: 'scale(0.98)',
          },
          variants: [
            {
              props: { variant: 'contained', color: 'primary' },
              style: {
                border: 'none',
                color: '#fafafa',
                background: 'linear-gradient(180deg, #2d60c4 0%, #1f4ea8 100%)',
                boxShadow: '0 1px 2px rgba(15, 23, 42, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.2)',
                '&:hover': {
                  background: '#163b82',
                  boxShadow: '0 4px 12px -2px rgba(31, 78, 168, 0.38)',
                },
                '&.Mui-disabled': {
                  background: '#e2e8f0',
                  color: '#94a3b8',
                  boxShadow: 'none',
                },
              },
            },
            {
              props: { variant: 'contained', color: 'secondary' },
              style: {
                border: 'none',
                color: '#171717',
                background: 'linear-gradient(180deg, #ecc75e 0%, #e0b12e 100%)',
                boxShadow: '0 1px 2px rgba(15, 23, 42, 0.12)',
                '&:hover': {
                  background: '#c2931b',
                },
              },
            },
            {
              props: { variant: 'contained', color: 'error' },
              style: {
                border: 'none',
                color: '#ffffff',
                background: 'linear-gradient(180deg, #ef4444 0%, #dc2626 100%)',
                boxShadow: '0 1px 2px rgba(220, 38, 38, 0.2)',
                '&:hover': {
                  background: '#b91c1c',
                  boxShadow: '0 4px 12px -2px rgba(220, 38, 38, 0.35)',
                },
              },
            },
            {
              props: { variant: 'outlined' },
              style: ({ theme }) => ({
                borderColor: theme.vars.palette.divider,
                backgroundColor: theme.vars.palette.background.paper,
                color: theme.vars.palette.text.primary,
                boxShadow: '0 1px 2px rgba(15, 23, 42, 0.05)',
                '&:hover': {
                  borderColor: theme.vars.palette.primary.main,
                  backgroundColor: 'rgba(31, 78, 168, 0.06)',
                },
              }),
            },
            {
              props: { variant: 'text' },
              style: {
                '&:hover': {
                  backgroundColor: 'rgba(15, 23, 42, 0.06)',
                },
              },
            },
          ],
        },
      },
    },
    MuiIconButton: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          transition: 'all 150ms cubic-bezier(0.4, 0, 0.2, 1)',
          '&:active': {
            transform: 'scale(0.95)',
          },
        },
      },
    },
    MuiOutlinedInput: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderRadius: 8,
          transition: 'box-shadow 150ms ease, border-color 150ms ease',
          '& .MuiOutlinedInput-notchedOutline': {
            borderColor: theme.vars.palette.divider,
          },
          '&:hover .MuiOutlinedInput-notchedOutline': {
            borderColor: '#94a3b8',
          },
          '&.Mui-focused': {
            boxShadow: '0 0 0 3px rgba(31, 78, 168, 0.14)',
          },
          '&.Mui-focused .MuiOutlinedInput-notchedOutline': {
            borderWidth: 1,
            borderColor: theme.vars.palette.primary.main,
          },
        }),
      },
    },
    MuiPaper: {
      styleOverrides: {
        outlined: ({ theme }) => ({
          borderColor: theme.vars.palette.divider,
          boxShadow: '0 1px 3px rgba(15, 23, 42, 0.05), 0 1px 2px rgba(15, 23, 42, 0.03)',
        }),
      },
    },
    MuiChip: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 500,
          letterSpacing: '0.01em',
        },
      },
    },
    MuiAlert: {
      styleOverrides: {
        root: {
          borderRadius: 10,
          fontWeight: 400,
        },
      },
    },
    MuiDialog: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRadius: 14,
          border: `1px solid ${theme.vars.palette.divider}`,
          boxShadow: '0 20px 45px -12px rgba(15, 23, 42, 0.25)',
          backgroundImage: 'none',
        }),
      },
    },
    MuiTabs: {
      styleOverrides: {
        root: {
          minHeight: 38,
        },
        indicator: {
          display: 'none',
        },
      },
    },
    MuiTab: {
      styleOverrides: {
        root: ({ theme }) => ({
          minHeight: 32,
          borderRadius: 7,
          padding: '6px 12px',
          fontSize: '0.875rem',
          fontWeight: 500,
          textTransform: 'none',
          color: theme.vars.palette.text.secondary,
          transition: 'all 150ms ease',
          '&.Mui-selected': {
            color: theme.vars.palette.text.primary,
            backgroundColor: theme.vars.palette.background.paper,
            boxShadow: '0 1px 3px rgba(15, 23, 42, 0.1)',
          },
        }),
      },
    },
    MuiCheckbox: {
      styleOverrides: {
        root: {
          borderRadius: 5,
          padding: 4,
        },
      },
    },
    MuiSwitch: {
      styleOverrides: {
        root: {
          padding: 6,
        },
        track: {
          borderRadius: 999,
        },
      },
    },
    MuiDivider: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderColor: theme.vars.palette.divider,
        }),
      },
    },
    MuiMenu: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRadius: 10,
          border: `1px solid ${theme.vars.palette.divider}`,
          backgroundImage: 'none',
          boxShadow: '0 10px 30px -8px rgba(15, 23, 42, 0.16), 0 2px 6px rgba(15, 23, 42, 0.06)',
        }),
      },
    },
    MuiMenuItem: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          padding: '7px 10px',
          fontSize: '0.875rem',
          transition: 'background-color 120ms ease',
          '&:hover': {
            backgroundColor: 'rgba(31, 78, 168, 0.08)',
          },
          '&.Mui-selected': {
            backgroundColor: 'rgba(31, 78, 168, 0.12)',
            fontWeight: 500,
          },
        },
      },
    },
    MuiPopover: {
      styleOverrides: {
        paper: ({ theme }) => ({
          borderRadius: 10,
          border: `1px solid ${theme.vars.palette.divider}`,
          backgroundImage: 'none',
          boxShadow: '0 12px 32px -10px rgba(15, 23, 42, 0.18)',
        }),
      },
    },
    MuiTooltip: {
      styleOverrides: {
        tooltip: {
          borderRadius: 6,
          fontSize: '0.75rem',
          padding: '5px 10px',
          backgroundColor: '#0f172a',
        },
        arrow: {
          color: '#0f172a',
        },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: ({ theme }) => ({
          backgroundColor: theme.vars.palette.action.hover,
        }),
      },
    },
    MuiTableCell: {
      styleOverrides: {
        root: ({ theme }) => ({
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
          padding: '12px 16px',
          fontSize: '0.875rem',
        }),
        head: ({ theme }) => ({
          color: theme.vars.palette.text.secondary,
          fontWeight: 600,
          fontSize: '0.78rem',
          letterSpacing: '0.02em',
          textTransform: 'uppercase',
          padding: '12px 16px',
          borderBottom: `1px solid ${theme.vars.palette.divider}`,
        }),
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          transition: 'background-color 120ms ease',
          '&:last-child td': {
            borderBottom: 0,
          },
        },
      },
    },
  },
});
