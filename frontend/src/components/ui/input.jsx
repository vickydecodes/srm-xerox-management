import * as React from 'react';
import OutlinedInput from '@mui/material/OutlinedInput';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(function Input(
  {
    className,
    type,
    id,
    name,
    placeholder,
    value,
    defaultValue,
    onChange,
    onBlur,
    onFocus,
    onKeyDown,
    disabled,
    required,
    readOnly,
    autoComplete,
    autoFocus,
    min,
    max,
    step,
    accept,
    multiple,
    pattern,
    maxLength,
    minLength,
    inputMode,
    sx,
    slotProps,
    ...props
  },
  ref
) {
  return (
    <OutlinedInput
      data-slot="input"
      size="small"
      fullWidth
      type={type}
      placeholder={placeholder}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      onBlur={onBlur}
      onFocus={onFocus}
      onKeyDown={onKeyDown}
      disabled={disabled}
      required={required}
      readOnly={readOnly}
      autoComplete={autoComplete}
      autoFocus={autoFocus}
      inputRef={ref}
      className={cn(
        'h-9 w-full min-w-0 rounded-md text-base md:text-sm',
        className
      )}
      slotProps={{
        ...slotProps,
        input: {
          id,
          name,
          min,
          max,
          step,
          accept,
          multiple,
          pattern,
          maxLength,
          minLength,
          inputMode,
          ...slotProps?.input,
        },
      }}
      sx={{
        height: 36,
        borderRadius: 1.5,
        backgroundColor: 'transparent',
        '& .MuiOutlinedInput-input': {
          py: '6px',
          px: '12px',
          fontSize: '0.875rem',
        },
        ...sx,
      }}
      {...props}
    />
  );
});

export { Input };
