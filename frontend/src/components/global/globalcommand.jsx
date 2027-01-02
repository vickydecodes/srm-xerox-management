import * as React from 'react';
import {
  Box,
  Chip,
  Dialog,
  DialogContent,
  InputAdornment,
  List,
  ListItemButton,
  ListItemText,
  ListSubheader,
  TextField,
  Typography,
} from '@mui/material';
import SearchIcon from '@mui/icons-material/Search';
import { useNavigate } from 'react-router-dom';
import { capitalize } from '@/core/utils/helper.utils';

const ROLE_CHIP_COLOR_MAP = {
  super_admin: '#2563eb',
  branch_admin: '#9333ea',
  manager: '#4f46e5',
  department_admin: '#d97706',
  shop_admin: '#059669',
  staff: '#475569',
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

  const filtered = commands.filter((cmd) =>
    (cmd.label || '').toLowerCase().includes(query.trim().toLowerCase())
  );

  const roleLabel = role
    ? role.replace(/_/g, ' ').split(' ').map(capitalize).join(' ')
    : null;

  return (
    <Dialog
      open={open}
      onClose={() => setOpen(false)}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { overflow: 'hidden' } }}
    >
      <Box sx={{ p: 2, borderBottom: 1, borderColor: 'divider' }}>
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
      <DialogContent sx={{ p: 0, maxHeight: 360 }}>
        {filtered.length === 0 ? (
          <Box sx={{ py: 4, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              No results found.
            </Typography>
          </Box>
        ) : (
          <List
            subheader={
              <ListSubheader sx={{ bgcolor: 'background.paper', py: 1 }}>
                {roleLabel ? (
                  <Chip
                    size="small"
                    label={`${roleLabel} Navigation`}
                    sx={{
                      bgcolor: ROLE_CHIP_COLOR_MAP[role] || 'primary.main',
                      color: '#fff',
                    }}
                  />
                ) : (
                  'Navigation'
                )}
              </ListSubheader>
            }
          >
            {filtered.map((cmd) => (
              <ListItemButton key={cmd.path} onClick={() => navigateTo(cmd.path)}>
                <ListItemText primary={cmd.label} />
              </ListItemButton>
            ))}
          </List>
        )}
      </DialogContent>
    </Dialog>
  );
}
