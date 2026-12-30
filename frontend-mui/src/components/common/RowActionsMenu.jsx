import * as React from 'react';
import { Divider, IconButton, Menu, MenuItem } from '@mui/material';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

/**
 * Reusable MUI table row action menu used across module columns.
 * items: [{ label, onClick, color, dividerBefore, hidden, disabled }]
 */
export function RowActionsMenu({ items = [], ariaLabel = 'Row actions' }) {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const visibleItems = items.filter((item) => !item.hidden);

  if (visibleItems.length === 0) return null;

  return (
    <>
      <IconButton
        size="small"
        aria-label={ariaLabel}
        onClick={(e) => setAnchorEl(e.currentTarget)}
      >
        <MoreHorizIcon fontSize="small" />
      </IconButton>
      <Menu
        anchorEl={anchorEl}
        open={Boolean(anchorEl)}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        {visibleItems.map((item, idx) => (
          <React.Fragment key={item.key || item.label || idx}>
            {item.dividerBefore && <Divider />}
            <MenuItem
              disabled={item.disabled}
              sx={item.color === 'error' ? { color: 'error.main' } : undefined}
              onClick={() => {
                setAnchorEl(null);
                item.onClick?.();
              }}
            >
              {item.label}
            </MenuItem>
          </React.Fragment>
        ))}
      </Menu>
    </>
  );
}
