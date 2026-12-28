import * as React from 'react';
import MuiSwitch from '@mui/material/Switch';
import { cn } from '@/lib/utils';

const Switch = React.forwardRef(function Switch(
  {
    className,
    checked,
    defaultChecked,
    onCheckedChange,
    onChange,
    id,
    name,
    disabled,
    required,
    slotProps,
    ...props
  },
  ref
) {
  const handleChange = (event, isChecked) => {
    onChange?.(event, isChecked);
    onCheckedChange?.(isChecked);
  };

  return (
    <MuiSwitch
      data-slot="switch"
      size="small"
      color="primary"
      checked={checked}
      defaultChecked={defaultChecked}
      onChange={handleChange}
      disabled={disabled}
      required={required}
      className={cn('shrink-0', className)}
      slotProps={{
        ...slotProps,
        input: {
          ref,
          id,
          name,
          ...slotProps?.input,
        },
      }}
      {...props}
    />
  );
});

export { Switch };
