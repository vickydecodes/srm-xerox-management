import { useState } from 'react';
import { Box, Button, Popover, Stack, Typography } from '@mui/material';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import CloseIcon from '@mui/icons-material/Close';
import { format } from 'date-fns';
import { MuiDatePicker } from './MuiDatePicker';

export function MuiDateRangePicker({ date = {}, setDate }) {
  const [anchorEl, setAnchorEl] = useState(null);

  const fromDate = date?.from ? new Date(date.from) : null;
  const toDate = date?.to ? new Date(date.to) : null;

  const formatYmd = (val) => {
    if (!val) return '';
    if (val instanceof Date && !isNaN(val.getTime())) {
      const y = val.getFullYear();
      const m = String(val.getMonth() + 1).padStart(2, '0');
      const d = String(val.getDate()).padStart(2, '0');
      return `${y}-${m}-${d}`;
    }
    return String(val);
  };

  const label =
    fromDate && !isNaN(fromDate.getTime())
      ? toDate && !isNaN(toDate.getTime())
        ? `${format(fromDate, 'LLL dd, y')} - ${format(toDate, 'LLL dd, y')}`
        : format(fromDate, 'LLL dd, y')
      : 'Pick a date range';

  return (
    <>
      <Button
        variant="outlined"
        size="small"
        startIcon={<CalendarTodayOutlinedIcon fontSize="small" />}
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{ minWidth: 220, justifyContent: 'flex-start', textTransform: 'none' }}
      >
        {label}
      </Button>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ p: 2, width: 300 }}>
          <Stack spacing={2}>
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography variant="subtitle2" fontWeight={600}>
                Select Date Range
              </Typography>
              {(date?.from || date?.to) && (
                <Button
                  size="small"
                  color="inherit"
                  startIcon={<CloseIcon fontSize="small" />}
                  onClick={() => {
                    setDate?.({ from: undefined, to: undefined });
                    setAnchorEl(null);
                  }}
                >
                  Clear
                </Button>
              )}
            </Stack>

            <MuiDatePicker
              label="From"
              value={formatYmd(date?.from)}
              maxDate={formatYmd(date?.to) || undefined}
              onChange={(val) =>
                setDate?.({
                  ...date,
                  from: val ? new Date(`${val}T00:00:00`) : undefined,
                })
              }
            />

            <MuiDatePicker
              label="To"
              value={formatYmd(date?.to)}
              minDate={formatYmd(date?.from) || undefined}
              onChange={(val) =>
                setDate?.({
                  ...date,
                  to: val ? new Date(`${val}T23:59:59`) : undefined,
                })
              }
            />
          </Stack>
        </Box>
      </Popover>
    </>
  );
}

export default MuiDateRangePicker;
