'use client';

import * as React from 'react';
import Drawer from '@mui/material/Drawer';
import MuiIconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import { XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const SheetContext = React.createContext({
  open: false,
  setOpen: () => {},
});

function Sheet({
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  children,
}) {
  const [uncontrolledOpen, setUncontrolledOpen] = React.useState(defaultOpen);
  const isControlled = controlledOpen !== undefined;
  const open = isControlled ? controlledOpen : uncontrolledOpen;

  const setOpen = React.useCallback(
    (next) => {
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  const ctx = React.useMemo(() => ({ open, setOpen }), [open, setOpen]);

  return <SheetContext.Provider value={ctx}>{children}</SheetContext.Provider>;
}

function SheetTrigger({ asChild = false, children, onClick, ...props }) {
  const { setOpen } = React.useContext(SheetContext);
  const handleClick = (e) => {
    onClick?.(e);
    setOpen(true);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      'data-slot': 'sheet-trigger',
      onClick: (e) => {
        children.props.onClick?.(e);
        handleClick(e);
      },
    });
  }

  return (
    <button
      type="button"
      data-slot="sheet-trigger"
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
}

function SheetClose({ asChild = false, children, onClick, ...props }) {
  const { setOpen } = React.useContext(SheetContext);
  const handleClick = (e) => {
    onClick?.(e);
    setOpen(false);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      'data-slot': 'sheet-close',
      onClick: (e) => {
        children.props.onClick?.(e);
        handleClick(e);
      },
    });
  }

  return (
    <button
      type="button"
      data-slot="sheet-close"
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
}

function SheetPortal({ children }) {
  return <>{children}</>;
}

function SheetOverlay() {
  return null;
}

function SheetContent({ className, children, side = 'right', ...props }) {
  const { open, setOpen } = React.useContext(SheetContext);

  return (
    <Drawer
      anchor={side}
      open={Boolean(open)}
      onClose={() => setOpen(false)}
      data-slot="sheet"
      slotProps={{
        paper: {
          'data-slot': 'sheet-content',
          className: cn(
            'relative flex flex-col gap-4 shadow-lg',
            (side === 'left' || side === 'right') && 'w-3/4 sm:max-w-sm h-full',
            className
          ),
          ...props,
        },
      }}
    >
      {children}
      <MuiIconButton
        data-slot="sheet-close"
        aria-label="Close"
        size="small"
        onClick={() => setOpen(false)}
        sx={{
          position: 'absolute',
          top: 12,
          right: 12,
          opacity: 0.7,
          '&:hover': { opacity: 1 },
        }}
      >
        <XIcon className="size-4" />
      </MuiIconButton>
    </Drawer>
  );
}

function SheetHeader({ className, ...props }) {
  return (
    <Box
      data-slot="sheet-header"
      className={cn('flex flex-col gap-1.5 p-4', className)}
      {...props}
    />
  );
}

function SheetFooter({ className, ...props }) {
  return (
    <Box
      data-slot="sheet-footer"
      className={cn('mt-auto flex flex-col gap-2 p-4', className)}
      {...props}
    />
  );
}

function SheetTitle({ className, ...props }) {
  return (
    <Box
      component="h2"
      data-slot="sheet-title"
      className={cn('text-foreground font-semibold m-0', className)}
      {...props}
    />
  );
}

function SheetDescription({ className, ...props }) {
  return (
    <Box
      component="p"
      data-slot="sheet-description"
      className={cn('text-muted-foreground text-sm m-0', className)}
      {...props}
    />
  );
}

export {
  Sheet,
  SheetTrigger,
  SheetClose,
  SheetContent,
  SheetHeader,
  SheetFooter,
  SheetTitle,
  SheetDescription,
  SheetPortal,
  SheetOverlay,
};
