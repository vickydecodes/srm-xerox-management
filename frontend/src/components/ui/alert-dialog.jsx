'use client';

import * as React from 'react';
import MuiDialog from '@mui/material/Dialog';
import MuiDialogTitle from '@mui/material/DialogTitle';
import Box from '@mui/material/Box';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

const AlertDialogContext = React.createContext({
  open: false,
  setOpen: () => {},
});

function AlertDialog({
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

  return (
    <AlertDialogContext.Provider value={ctx}>
      {children}
    </AlertDialogContext.Provider>
  );
}

function AlertDialogTrigger({ asChild = false, children, onClick, ...props }) {
  const { setOpen } = React.useContext(AlertDialogContext);
  const handleClick = (e) => {
    onClick?.(e);
    setOpen(true);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      'data-slot': 'alert-dialog-trigger',
      onClick: (e) => {
        children.props.onClick?.(e);
        handleClick(e);
      },
    });
  }

  return (
    <button
      type="button"
      data-slot="alert-dialog-trigger"
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
}

function AlertDialogPortal({ children }) {
  return <>{children}</>;
}

function AlertDialogOverlay() {
  return null;
}

function AlertDialogContent({ className, children, ...props }) {
  const { open, setOpen } = React.useContext(AlertDialogContext);

  return (
    <MuiDialog
      open={Boolean(open)}
      onClose={(_event, reason) => {
        // Alert dialogs require explicit action/cancel, not backdrop dismissal.
        if (reason === 'backdropClick') return;
        setOpen(false);
      }}
      maxWidth={false}
      data-slot="alert-dialog"
      slotProps={{
        paper: {
          'data-slot': 'alert-dialog-content',
          role: 'alertdialog',
          className: cn(
            'relative grid w-full max-w-[calc(100%-2rem)] gap-4 rounded-lg border p-6 shadow-lg sm:max-w-lg',
            className
          ),
          sx: { m: 2 },
          ...props,
        },
      }}
    >
      {children}
    </MuiDialog>
  );
}

function AlertDialogHeader({ className, ...props }) {
  return (
    <Box
      data-slot="alert-dialog-header"
      className={cn('flex flex-col gap-2 text-center sm:text-left', className)}
      {...props}
    />
  );
}

function AlertDialogFooter({ className, ...props }) {
  return (
    <Box
      data-slot="alert-dialog-footer"
      className={cn(
        'flex flex-col-reverse gap-2 sm:flex-row sm:justify-end',
        className
      )}
      {...props}
    />
  );
}

function AlertDialogTitle({ className, ...props }) {
  return (
    <MuiDialogTitle
      data-slot="alert-dialog-title"
      className={cn('text-lg font-semibold p-0', className)}
      sx={{ p: 0 }}
      {...props}
    />
  );
}

function AlertDialogDescription({ className, ...props }) {
  return (
    <Box
      component="p"
      data-slot="alert-dialog-description"
      className={cn('text-muted-foreground text-sm m-0', className)}
      {...props}
    />
  );
}

function AlertDialogAction({ className, onClick, ...props }) {
  const { setOpen } = React.useContext(AlertDialogContext);

  const handleClick = (e) => {
    onClick?.(e);
    if (!e.defaultPrevented) {
      setOpen(false);
    }
  };

  return (
    <Button
      data-slot="alert-dialog-action"
      className={cn(className)}
      onClick={handleClick}
      {...props}
    />
  );
}

function AlertDialogCancel({ className, onClick, ...props }) {
  const { setOpen } = React.useContext(AlertDialogContext);

  const handleClick = (e) => {
    onClick?.(e);
    if (!e.defaultPrevented) {
      setOpen(false);
    }
  };

  return (
    <Button
      variant="outline"
      data-slot="alert-dialog-cancel"
      className={cn(className)}
      onClick={handleClick}
      {...props}
    />
  );
}

export {
  AlertDialog,
  AlertDialogPortal,
  AlertDialogOverlay,
  AlertDialogTrigger,
  AlertDialogContent,
  AlertDialogHeader,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogAction,
  AlertDialogCancel,
};
