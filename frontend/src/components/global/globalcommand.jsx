import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import Box from '@mui/material/Box';
import Chip from '@mui/material/Chip';
import Dialog from '@mui/material/Dialog';
import Divider from '@mui/material/Divider';
import InputAdornment from '@mui/material/InputAdornment';
import List from '@mui/material/List';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import SearchIcon from '@mui/icons-material/Search';
import { capitalize } from '@/core/utils/helper.utils';

const ROLE_CHIP_COLORS = {
  super_admin: 'primary',
  branch_admin: 'secondary',
  manager: 'info',
  department_admin: 'warning',
  shop_admin: 'success',
  staff: 'default',
};

export function CommandMenu({ open, setOpen, role, commands }) {
  const navigate = useNavigate();
  const [query, setQuery] = React.useState('');

  React.useEffect(() => {
    const down = (e) => {
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
    };
    document.addEventListener('keydown', down);
    return () => document.removeEventListener('keydown', down);
  }, [setOpen]);

  React.useEffect(() => {
    if (!open) setQuery('');
  }, [open]);

  const navigateTo = (path) => {
    setOpen(false);
    navigate(path);
  };

  if (!commands || commands.length === 0) return null;

  const roleLabel = role
    ? role.replace(/_/g, ' ').split(' ').map(capitalize).join(' ')
    : null;

  const filtered = commands.filter((cmd) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      cmd.label?.toLowerCase().includes(q) ||
      cmd.path?.toLowerCase().includes(q)
    );
  });

  return (
    <Dialog
      open={Boolean(open)}
      onClose={() => setOpen(false)}
      fullWidth
      maxWidth="sm"
      slotProps={{
        paper: { sx: { overflow: 'hidden' } },
      }}
    >
      <Box sx={{ p: 2, pb: 1.5 }}>
        <TextField
          autoFocus
          fullWidth
          size="small"
          placeholder="Type a command or search..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" color="action" />
                </InputAdornment>
              ),
            },
          }}
        />
      </Box>

      <Divider />

      <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
        {roleLabel ? (
          <Chip
            size="small"
            color={ROLE_CHIP_COLORS[role] || 'default'}
            label={`${roleLabel} Navigation`}
          />
        ) : (
          <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 600 }}>
            Navigation
          </Typography>
        )}
      </Box>

      <List sx={{ maxHeight: 320, overflowY: 'auto', px: 1, pb: 1 }}>
        {filtered.length === 0 ? (
          <Typography
            variant="body2"
            color="text.secondary"
            sx={{ py: 4, textAlign: 'center' }}
          >
            No results found.
          </Typography>
        ) : (
          filtered.map((cmd) => (
            <ListItemButton
              key={cmd.path}
              onClick={() => navigateTo(cmd.path)}
              sx={{ borderRadius: 1 }}
            >
              {cmd.icon && (
                <ListItemIcon sx={{ minWidth: 36 }}>{cmd.icon}</ListItemIcon>
              )}
              <ListItemText primary={cmd.label} />
            </ListItemButton>
          ))
        )}
      </List>
    </Dialog>
  );
}
