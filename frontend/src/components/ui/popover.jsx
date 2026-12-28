import * as React from 'react';
import MuiPopover from '@mui/material/Popover';
import { cn } from '@/lib/utils';

const PopoverContext = React.createContext({
  open: false,
  anchorEl: null,
  setOpen: () => {},
  setAnchorEl: () => {},
});

function Popover({ open: controlledOpen, defaultOpen = false, onOpenChange, children }) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const [anchorEl, setAnchorEl] = React.useState(null);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const setOpen = React.useCallback(
    (next) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  return (
    <PopoverContext.Provider value={{ open, anchorEl, setOpen, setAnchorEl }}>
      {children}
    </PopoverContext.Provider>
  );
}

function PopoverTrigger({ asChild = false, children, onClick, ...props }) {
  const { open, setOpen, setAnchorEl } = React.useContext(PopoverContext);

  const handleClick = (e) => {
    setAnchorEl(e.currentTarget);
    onClick?.(e);
    setOpen(!open);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      'aria-expanded': open,
      'aria-haspopup': 'dialog',
      'data-slot': 'popover-trigger',
      'data-state': open ? 'open' : 'closed',
      onClick: (e) => {
        children.props.onClick?.(e);
        handleClick(e);
      },
    });
  }

  return (
    <button
      type="button"
      data-slot="popover-trigger"
      data-state={open ? 'open' : 'closed'}
      aria-expanded={open}
      aria-haspopup="dialog"
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
}

function PopoverContent({ className, align = 'center', sideOffset = 4, children, ...props }) {
  const { open, anchorEl, setOpen } = React.useContext(PopoverContext);
  const horizontal = align === 'start' ? 'left' : align === 'end' ? 'right' : 'center';

  return (
    <MuiPopover
      open={Boolean(open && anchorEl)}
      anchorEl={anchorEl}
      onClose={() => setOpen(false)}
      anchorOrigin={{ vertical: 'bottom', horizontal }}
      transformOrigin={{ vertical: 'top', horizontal }}
      slotProps={{
        paper: {
          'data-slot': 'popover-content',
          className: cn('p-4 mt-1', className),
          sx: {
            mt: `${sideOffset}px`,
            minWidth: 220,
          },
          ...props,
        },
      }}
    >
      {children}
    </MuiPopover>
  );
}

function PopoverAnchor({ children }) {
  return <>{children}</>;
}

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
