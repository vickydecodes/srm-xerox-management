'use client';

import * as React from 'react';
import MuiRadioGroup from '@mui/material/RadioGroup';
import MuiRadio from '@mui/material/Radio';
import { cn } from '@/lib/utils';

const RadioGroupValueContext = React.createContext({
  value: undefined,
  disabled: false,
});

function RadioGroup({
  className,
  value: controlledValue,
  defaultValue,
  onValueChange,
  onChange,
  disabled = false,
  children,
  ...props
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : uncontrolledValue;

  const handleChange = React.useCallback(
    (event, nextValue) => {
      if (!isControlled) setUncontrolledValue(nextValue);
      onChange?.(event, nextValue);
      onValueChange?.(nextValue);
    },
    [isControlled, onChange, onValueChange]
  );

  const ctx = React.useMemo(
    () => ({ value: currentValue, disabled }),
    [currentValue, disabled]
  );

  return (
    <RadioGroupValueContext.Provider value={ctx}>
      <MuiRadioGroup
        data-slot="radio-group"
        value={currentValue ?? ''}
        onChange={handleChange}
        className={cn('grid gap-3', className)}
        sx={{
          display: 'grid',
          flexDirection: 'unset',
          flexWrap: 'unset',
        }}
        {...props}
      >
        {children}
      </MuiRadioGroup>
    </RadioGroupValueContext.Provider>
  );
}

const RadioGroupItem = React.forwardRef(function RadioGroupItem(
  { className, value, id, disabled: itemDisabled, ...props },
  ref
) {
  const { value: groupValue, disabled: groupDisabled } = React.useContext(
    RadioGroupValueContext
  );
  const isChecked =
    groupValue !== undefined && String(groupValue) === String(value);
  const disabled = Boolean(groupDisabled || itemDisabled);

  return (
    <MuiRadio
      data-slot="radio-group-item"
      data-state={isChecked ? 'checked' : 'unchecked'}
      value={value}
      disabled={disabled}
      size="small"
      className={cn(className)}
      slotProps={{
        input: {
          ref,
          id,
        },
      }}
      sx={{
        p: 0.25,
      }}
      {...props}
    />
  );
});

export { RadioGroup, RadioGroupItem };
