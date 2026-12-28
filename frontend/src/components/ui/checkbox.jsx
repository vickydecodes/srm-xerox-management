import * as React from 'react';
import MuiCheckbox from '@mui/material/Checkbox';
import { cn } from '@/lib/utils';

const Checkbox = React.forwardRef(function Checkbox(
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
    <MuiCheckbox
      data-slot="checkbox"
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

export { Checkbox };
