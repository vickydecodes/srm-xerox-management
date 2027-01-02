import { useMemo } from 'react';
import { Box, Chip, MenuItem } from '@mui/material';

// Pure MUI helper returning <MenuItem> elements for MUI <Select> / <TextField select>
export function useMuiSelectItems(items = [], options = {}) {
  const {
    getKey = (i) => i._id,
    getValue = (i) => i._id,
    getLabel = (i) => i.name,
    badge = { need: false, getBadge: (i) => i.name },
    emptyText = 'No items available',
    placeholder = 'Select the item',
    emptyValue = '__empty__',
  } = options;

  const hasItems = Array.isArray(items) && items.length > 0;

  const renderedItems = useMemo(() => {
    if (!hasItems) {
      return (
        <MenuItem value={emptyValue} disabled>
          {emptyText}
        </MenuItem>
      );
    }

    return items.map((item) => {
      const badgeText = badge?.need && badge?.getBadge ? badge.getBadge(item) : null;
      return (
        <MenuItem key={getKey(item)} value={String(getValue(item))}>
          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', gap: 2 }}>
            <span>{getLabel(item)}</span>
            {badgeText && (
              <Chip
                label={badgeText}
                size="small"
                color="primary"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.6875rem' }}
              />
            )}
          </Box>
        </MenuItem>
      );
    });
  }, [items, hasItems, getKey, getValue, getLabel, badge?.need, badge?.getBadge, emptyText, emptyValue]);

  return {
    items: renderedItems,
    disabled: !hasItems,
    hasItems,
    placeholder,
  };
}
