import * as React from 'react';
import MuiTooltip from '@mui/material/Tooltip';
import { cn } from '@/lib/utils';

const TooltipContext = React.createContext({
  title: null,
  setTitle: () => {},
  open: undefined,
  setOpen: () => {},
});

function TooltipProvider({ children }) {
  return <>{children}</>;
}

function Tooltip({ open: controlledOpen, defaultOpen = false, onOpenChange, children }) {
  const [title, setTitle] = React.useState(null);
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
    <TooltipContext.Provider value={{ title, setTitle, open: isControlled ? open : undefined, setOpen }}>
      {children}
    </TooltipContext.Provider>
  );
}

function TooltipTrigger({ asChild = false, children, ...props }) {
  const { title, open, setOpen } = React.useContext(TooltipContext);

  const trigger = asChild && React.isValidElement(children)
    ? React.cloneElement(children, props)
    : <span data-slot="tooltip-trigger" {...props}>{children}</span>;

  if (!title) return trigger;

  return (
    <MuiTooltip
      title={title}
      arrow
      placement="top"
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
    >
      {trigger}
    </MuiTooltip>
  );
}

function TooltipContent({ className, children }) {
  const { setTitle } = React.useContext(TooltipContext);

  React.useEffect(() => {
    setTitle(
      <span data-slot="tooltip-content" className={cn('text-xs', className)}>
        {children}
      </span>
    );
    return () => setTitle(null);
  }, [children, className, setTitle]);

  return null;
}

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
