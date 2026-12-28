import * as React from 'react';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import Box from '@mui/material/Box';
import { CheckIcon, ChevronRightIcon, CircleIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const ContextMenuContext = React.createContext({
  anchorPosition: null,
  openAt: () => {},
  close: () => {},
});

function ContextMenu({ children }) {
  const [anchorPosition, setAnchorPosition] = React.useState(null);

  const openAt = React.useCallback((event) => {
    event.preventDefault();
    setAnchorPosition({
      top: event.clientY - 2,
      left: event.clientX + 2,
    });
  }, []);

  const close = React.useCallback(() => setAnchorPosition(null), []);

  const ctx = React.useMemo(
    () => ({ anchorPosition, openAt, close }),
    [anchorPosition, openAt, close]
  );

  return (
    <ContextMenuContext.Provider value={ctx}>
      {children}
    </ContextMenuContext.Provider>
  );
}

function ContextMenuTrigger({ children, className, ...props }) {
  const { openAt } = React.useContext(ContextMenuContext);
  return (
    <Box
      data-slot="context-menu-trigger"
      onContextMenu={openAt}
      className={className}
      {...props}
    >
      {children}
    </Box>
  );
}

function ContextMenuGroup({ children, ...props }) {
  return (
    <div data-slot="context-menu-group" {...props}>
      {children}
    </div>
  );
}

function ContextMenuPortal({ children }) {
  return <>{children}</>;
}

function ContextMenuSub({ children }) {
  return <div data-slot="context-menu-sub">{children}</div>;
}

function ContextMenuRadioGroup({ children, ...props }) {
  return (
    <div data-slot="context-menu-radio-group" role="radiogroup" {...props}>
      {children}
    </div>
  );
}

function ContextMenuSubTrigger({ className, inset, children, ...props }) {
  return (
    <MenuItem
      data-slot="context-menu-sub-trigger"
      data-inset={inset}
      className={cn(
        'flex items-center justify-between gap-2 text-sm',
        inset && 'pl-8',
        className
      )}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto size-4" />
    </MenuItem>
  );
}

function ContextMenuSubContent({ className, children, ...props }) {
  return (
    <Box
      data-slot="context-menu-sub-content"
      className={cn('min-w-[8rem] p-1', className)}
      {...props}
    >
      {children}
    </Box>
  );
}

function ContextMenuContent({ className, children, ...props }) {
  const { anchorPosition, close } = React.useContext(ContextMenuContext);
  return (
    <Menu
      data-slot="context-menu-content"
      open={Boolean(anchorPosition)}
      onClose={close}
      anchorReference="anchorPosition"
      anchorPosition={anchorPosition || undefined}
      slotProps={{
        paper: { className: cn('min-w-[8rem]', className), ...props },
      }}
    >
      {children}
    </Menu>
  );
}

function ContextMenuItem({
  className,
  inset,
  variant = 'default',
  onClick,
  ...props
}) {
  const { close } = React.useContext(ContextMenuContext);
  return (
    <MenuItem
      data-slot="context-menu-item"
      data-inset={inset}
      data-variant={variant}
      onClick={(e) => {
        onClick?.(e);
        close();
      }}
      className={cn(
        'flex items-center gap-2 text-sm',
        inset && 'pl-8',
        variant === 'destructive' && 'text-destructive',
        className
      )}
      {...props}
    />
  );
}

function ContextMenuCheckboxItem({
  className,
  children,
  checked,
  onCheckedChange,
  onClick,
  ...props
}) {
  return (
    <MenuItem
      data-slot="context-menu-checkbox-item"
      role="menuitemcheckbox"
      aria-checked={Boolean(checked)}
      onClick={(e) => {
        onClick?.(e);
        onCheckedChange?.(!checked);
      }}
      className={cn('relative flex items-center gap-2 pl-8 text-sm', className)}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        {checked && <CheckIcon className="size-4" />}
      </span>
      {children}
    </MenuItem>
  );
}

function ContextMenuRadioItem({ className, children, checked, ...props }) {
  return (
    <MenuItem
      data-slot="context-menu-radio-item"
      role="menuitemradio"
      aria-checked={Boolean(checked)}
      className={cn('relative flex items-center gap-2 pl-8 text-sm', className)}
      {...props}
    >
      <span className="pointer-events-none absolute left-2 flex size-3.5 items-center justify-center">
        {checked && <CircleIcon className="size-2 fill-current" />}
      </span>
      {children}
    </MenuItem>
  );
}

function ContextMenuLabel({ className, inset, ...props }) {
  return (
    <Box
      data-slot="context-menu-label"
      data-inset={inset}
      className={cn(
        'text-foreground px-2 py-1.5 text-sm font-medium',
        inset && 'pl-8',
        className
      )}
      {...props}
    />
  );
}

function ContextMenuSeparator({ className, ...props }) {
  return (
    <Divider
      data-slot="context-menu-separator"
      className={cn('my-1', className)}
      {...props}
    />
  );
}

function ContextMenuShortcut({ className, ...props }) {
  return (
    <span
      data-slot="context-menu-shortcut"
      className={cn(
        'text-muted-foreground ml-auto text-xs tracking-widest',
        className
      )}
      {...props}
    />
  );
}

export {
  ContextMenu,
  ContextMenuTrigger,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuCheckboxItem,
  ContextMenuRadioItem,
  ContextMenuLabel,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuGroup,
  ContextMenuPortal,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  ContextMenuRadioGroup,
};
