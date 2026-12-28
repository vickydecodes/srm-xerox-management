import * as React from 'react';
import MuiMenu from '@mui/material/Menu';
import MuiMenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import ListSubheader from '@mui/material/ListSubheader';
import { CheckIcon, ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const SelectContext = React.createContext({
  open: false,
  anchorEl: null,
  value: undefined,
  onValueChange: () => {},
  setOpen: () => {},
  setAnchorEl: () => {},
  labels: new Map(),
  registerLabel: () => {},
});

function Select({
  value: controlledValue,
  defaultValue,
  onValueChange,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  disabled,
  children,
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const [anchorEl, setAnchorEl] = React.useState(null);
  const labelsRef = React.useRef(new Map());
  const [, forceUpdate] = React.useReducer((x) => x + 1, 0);

  const isControlledVal = controlledValue !== undefined;
  const value = isControlledVal ? controlledValue : uncontrolledValue;
  const isControlledOpen = controlledOpen !== undefined;
  const open = isControlledOpen ? controlledOpen : uncontrolledOpen;

  const handleValueChange = React.useCallback(
    (next) => {
      if (!isControlledVal) setUncontrolledValue(next);
      onValueChange?.(next);
    },
    [isControlledVal, onValueChange]
  );

  const setOpen = React.useCallback(
    (next) => {
      if (!isControlledOpen) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlledOpen, onOpenChange]
  );

  const registerLabel = React.useCallback((val, label) => {
    const key = String(val);
    if (labelsRef.current.get(key) !== label) {
      labelsRef.current.set(key, label);
      forceUpdate();
    }
  }, []);

  const contextValue = React.useMemo(
    () => ({
      open,
      anchorEl,
      value,
      disabled,
      onValueChange: handleValueChange,
      setOpen,
      setAnchorEl,
      labels: labelsRef.current,
      registerLabel,
    }),
    [open, anchorEl, value, disabled, handleValueChange, setOpen, registerLabel]
  );

  return (
    <SelectContext.Provider value={contextValue}>
      {children}
    </SelectContext.Provider>
  );
}

function SelectGroup({ children }) {
  return <>{children}</>;
}

function SelectValue({ placeholder, children }) {
  const { value, labels } = React.useContext(SelectContext);
  if (children) return <span data-slot="select-value">{children}</span>;
  const hasVal = value !== undefined && value !== null && value !== '';
  const display = hasVal ? labels.get(String(value)) ?? String(value) : placeholder;

  return (
    <span
      data-slot="select-value"
      className={cn(!hasVal && 'text-muted-foreground', 'truncate')}
    >
      {display}
    </span>
  );
}

const SelectTrigger = React.forwardRef(function SelectTrigger(
  { className, size = 'default', disabled: propDisabled, children, onClick, ...props },
  ref
) {
  const { open, setOpen, setAnchorEl, disabled: ctxDisabled } = React.useContext(SelectContext);
  const isDisabled = propDisabled || ctxDisabled;

  return (
    <button
      ref={ref}
      type="button"
      role="combobox"
      data-slot="select-trigger"
      data-size={size}
      data-state={open ? 'open' : 'closed'}
      aria-expanded={open}
      disabled={isDisabled}
      onClick={(e) => {
        setAnchorEl(e.currentTarget);
        onClick?.(e);
        setOpen(!open);
      }}
      className={cn(
        'border-input bg-background text-foreground inline-flex h-9 w-fit items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm shadow-xs transition-all outline-none hover:border-primary/60 focus-visible:border-primary focus-visible:ring-3 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50',
        size === 'sm' && 'h-8 text-xs',
        className
      )}
      {...props}
    >
      {children}
      <ChevronDownIcon className="size-4 opacity-50 shrink-0" />
    </button>
  );
});

function SelectContent({ className, children, ...props }) {
  const { open, anchorEl, setOpen } = React.useContext(SelectContext);
  const minWidth = anchorEl ? anchorEl.getBoundingClientRect().width : undefined;

  return (
    <MuiMenu
      open={Boolean(open && anchorEl)}
      anchorEl={anchorEl}
      onClose={() => setOpen(false)}
      slotProps={{
        paper: {
          'data-slot': 'select-content',
          className: cn('mt-1 max-h-72 overflow-y-auto', className),
          sx: { minWidth, mt: 0.5 },
          ...props,
        },
        list: {
          dense: true,
          sx: { p: 0.5 },
        },
      }}
    >
      {children}
    </MuiMenu>
  );
}

function SelectLabel({ className, children, ...props }) {
  return (
    <ListSubheader
      data-slot="select-label"
      className={cn('text-xs font-medium text-muted-foreground leading-7', className)}
      {...props}
    >
      {children}
    </ListSubheader>
  );
}

function SelectItem({ className, value, disabled, children, ...props }) {
  const { value: selectedValue, onValueChange, setOpen, registerLabel } = React.useContext(SelectContext);
  const isSelected = String(selectedValue) === String(value);

  React.useEffect(() => {
    if (value !== undefined && (typeof children === 'string' || typeof children === 'number')) {
      registerLabel(value, String(children));
    }
  }, [value, children, registerLabel]);

  return (
    <MuiMenuItem
      role="option"
      data-slot="select-item"
      selected={isSelected}
      disabled={disabled}
      onClick={() => {
        onValueChange(value);
        setOpen(false);
      }}
      className={cn('flex items-center justify-between gap-2 text-sm', className)}
      {...props}
    >
      <span className="truncate">{children}</span>
      {isSelected && <CheckIcon className="size-4 text-primary shrink-0" />}
    </MuiMenuItem>
  );
}

function SelectSeparator({ className, ...props }) {
  return <Divider data-slot="select-separator" className={cn('my-1', className)} {...props} />;
}

function SelectScrollUpButton() {
  return null;
}

function SelectScrollDownButton() {
  return null;
}

export {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectScrollDownButton,
  SelectScrollUpButton,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
};
