import * as React from 'react';
import { LocalizationProvider } from '@mui/x-date-pickers/LocalizationProvider';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { DatePicker as XDatePicker } from '@mui/x-date-pickers/DatePicker';

const parseToDate = (val) => {
  if (!val) return null;
  if (val instanceof Date) return isNaN(val.getTime()) ? null : val;
  try {
    const parsed =
      typeof val === 'string' && val.length === 10
        ? new Date(`${val}T00:00:00`)
        : new Date(val);
    return isNaN(parsed.getTime()) ? null : parsed;
  } catch {
    return null;
  }
};

export function MuiDatePicker({
  value,
  onChange,
  disabled,
  minDate,
  maxDate,
  label,
  placeholder = 'Pick a date',
  error,
  helperText,
  id,
}) {
  const selectedDate = React.useMemo(() => parseToDate(value), [value]);
  const min = React.useMemo(() => parseToDate(minDate), [minDate]);
  const max = React.useMemo(() => parseToDate(maxDate), [maxDate]);

  const handleChange = (date) => {
    if (!date || isNaN(date.getTime())) {
      onChange?.('');
      return;
    }
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    onChange?.(`${year}-${month}-${day}`);
  };

  return (
    <LocalizationProvider dateAdapter={AdapterDateFns}>
      <XDatePicker
        label={label}
        value={selectedDate}
        onChange={handleChange}
        disabled={Boolean(disabled)}
        minDate={min ?? undefined}
        maxDate={max ?? undefined}
        slotProps={{
          textField: {
            id,
            fullWidth: true,
            size: 'small',
            placeholder,
            error: Boolean(error),
            helperText,
          },
        }}
      />
    </LocalizationProvider>
  );
}

export default MuiDatePicker;
