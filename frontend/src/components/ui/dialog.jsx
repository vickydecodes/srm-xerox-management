'use client';

import * as React from 'react';
import MuiDialog from '@mui/material/Dialog';
import MuiDialogTitle from '@mui/material/DialogTitle';
import MuiIconButton from '@mui/material/IconButton';
import Box from '@mui/material/Box';
import { XIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const DialogContext = React.createContext({
  open: false,
  setOpen: () => {},
});

function Dialog({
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

  return (
    <DialogContext.Provider value={{ open, setOpen }}>
      {children}
    </DialogContext.Provider>
  );
}

function DialogTrigger({ asChild = false, children, onClick, ...props }) {
  const { setOpen } = React.useContext(DialogContext);
  const handleClick = (e) => {
    onClick?.(e);
    setOpen(true);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      onClick: (e) => {
        children.props.onClick?.(e);
        handleClick(e);
      },
    });
  }

  return (
    <button type="button" data-slot="dialog-trigger" onClick={handleClick} {...props}>
      {children}
    </button>
  );
}

function DialogPortal({ children }) {
  return <>{children}</>;
}

function DialogOverlay() {
  return null;
}

function DialogClose({ asChild = false, children, onClick, className, ...props }) {
  const { setOpen } = React.useContext(DialogContext);
  const handleClick = (e) => {
    onClick?.(e);
    setOpen(false);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      onClick: (e) => {
        children.props.onClick?.(e);
        handleClick(e);
      },
    });
  }

  return (
    <button
      type="button"
      data-slot="dialog-close"
      className={className}
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
}

function DialogContent({
  className,
  children,
  showCloseButton = true,
  ...props
}) {
  const { open, setOpen } = React.useContext(DialogContext);

  return (
    <MuiDialog
      open={Boolean(open)}
      onClose={() => setOpen(false)}
      maxWidth={false}
      data-slot="dialog"
      slotProps={{
        paper: {
          'data-slot': 'dialog-content',
          role: 'dialog',
          className: cn(
            'relative w-fit max-w-[92vw] max-h-[92vh] overflow-y-auto p-6 flex flex-col',
            className
          ),
          sx: {
            m: 2,
          },
          ...props,
        },
      }}
    >
      {children}
      {showCloseButton && (
        <MuiIconButton
          data-slot="dialog-close"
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
      )}
    </MuiDialog>
  );
}

function DialogHeader({ className, ...props }) {
  return (
    <Box
      data-slot="dialog-header"
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }) {
  return (
    <Box
      data-slot="dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end mt-5',
        className
      )}
      {...props}
    />
  );
}

function DialogTitle({ className, ...props }) {
  return (
    <MuiDialogTitle
      data-slot="dialog-title"
      className={cn('text-lg leading-none font-semibold p-0', className)}
      sx={{ p: 0 }}
      {...props}
    />
  );
}

function DialogDescription({ className, ...props }) {
  return (
    <Box
      component="p"
      data-slot="dialog-description"
      className={cn('text-muted-foreground text-sm m-0', className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogTrigger,
};
