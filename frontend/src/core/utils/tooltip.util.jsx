import { Box, Tooltip } from '@mui/material';
import HelpOutlineOutlinedIcon from '@mui/icons-material/HelpOutlineOutlined';
import SwapVertIcon from '@mui/icons-material/SwapVert';

export const Hint = (
  label,
  tip = '',
  sortable = false,
  icon = false,
  opts = { side: 'top' }
) => {
  const isString = typeof label === 'string';
  const content = tip || (isString ? label : 'Info');
  const title = `${content}${sortable ? ' (sortable)' : ''}`;

  return (
    <Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5 }}>
      {icon && label && <span>{label}</span>}

      <Tooltip title={title} placement={opts.side || 'top'}>
        {icon ? (
          <Box
            component="span"
            sx={{
              cursor: 'pointer',
              color: 'text.secondary',
              display: 'inline-flex',
              alignItems: 'center',
              '&:hover': { color: 'text.primary' },
            }}
          >
            <HelpOutlineOutlinedIcon sx={{ fontSize: 16 }} />
          </Box>
        ) : (
          <Box
            component="span"
            sx={{
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 0.5,
            }}
          >
            {label}
            {sortable && <SwapVertIcon sx={{ fontSize: 16 }} />}
          </Box>
        )}
      </Tooltip>
    </Box>
  );
};
