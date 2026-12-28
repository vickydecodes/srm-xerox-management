'use client';

import * as React from 'react';
import Menu from '@mui/material/Menu';
import MenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import Box from '@mui/material/Box';
import { CheckIcon, ChevronRightIcon, CircleIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const MenubarMenuContext = React.createContext({
  anchorEl: null,
  open: () => {},
  close: () => {},
});

function Menubar({ className, ...props }) {
  return (
    <Box
      role="menubar"
      data-slot="menubar"
      className={cn(
        'bg-background flex h-9 items-center gap-1 rounded-md border p-1 shadow-xs',
        className
      )}
      {...props}
    />
  );
}

function MenubarMenu({ children }) {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const open = React.useCallback((e) => setAnchorEl(e.currentTarget), []);
  const close = React.useCallback(() => setAnchorEl(null), []);
  const ctx = React.useMemo(
    () => ({ anchorEl, open, close }),
    [anchorEl, open, close]
  );

  return (
    <MenubarMenuContext.Provider value={ctx}>
      <div data-slot="menubar-menu">{children}</div>
    </MenubarMenuContext.Provider>
  );
}

function MenubarGroup({ children, ...props }) {
  return (
    <div data-slot="menubar-group" {...props}>
      {children}
    </div>
  );
}

function MenubarPortal({ children }) {
  return <>{children}</>;
}

function MenubarRadioGroup({ children, ...props }) {
  return (
    <div data-slot="menubar-radio-group" role="radiogroup" {...props}>
      {children}
    </div>
  );
}

function MenubarTrigger({ className, onClick, ...props }) {
  const { open, anchorEl } = React.useContext(MenubarMenuContext);
  return (
    <button
      type="button"
      data-slot="menubar-trigger"
      data-state={anchorEl ? 'open' : 'closed'}
      onClick={(e) => {
        onClick?.(e);
        open(e);
      }}
      className={cn(
        'focus:bg-accent focus:text-accent-foreground data-[state=open]:bg-accent data-[state=open]:text-accent-foreground flex items-center rounded-sm px-2 py-1 text-sm font-medium outline-hidden select-none',
        className
      )}
      {...props}
    />
  );
}

function MenubarContent({ className, children, ...props }) {
  const { anchorEl, close } = React.useContext(MenubarMenuContext);
  return (
    <Menu
      data-slot="menubar-content"
      anchorEl={anchorEl}
      open={Boolean(anchorEl)}
      onClose={close}
      slotProps={{
        paper: { className: cn('min-w-[12rem] max-h-[24rem]', className), ...props },
      }}
    >
      {children}
    </Menu>
  );
}

function MenubarItem({
  className,
  inset,
  variant = 'default',
  onClick,
  ...props
}) {
  const { close } = React.useContext(MenubarMenuContext);
  return (
    <MenuItem
      data-slot="menubar-item"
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

function MenubarCheckboxItem({
  className,
  children,
  checked,
  onCheckedChange,
  onClick,
  ...props
}) {
  return (
    <MenuItem
      data-slot="menubar-checkbox-item"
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

function MenubarRadioItem({ className, children, checked, ...props }) {
  return (
    <MenuItem
      data-slot="menubar-radio-item"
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

function MenubarLabel({ className, inset, ...props }) {
  return (
    <Box
      data-slot="menubar-label"
      data-inset={inset}
      className={cn(
        'px-2 py-1.5 text-sm font-medium',
        inset && 'pl-8',
        className
      )}
      {...props}
    />
  );
}

function MenubarSeparator({ className, ...props }) {
  return (
    <Divider
      data-slot="menubar-separator"
      className={cn('my-1', className)}
      {...props}
    />
  );
}

function MenubarShortcut({ className, ...props }) {
  return (
    <span
      data-slot="menubar-shortcut"
      className={cn(
        'text-muted-foreground ml-auto text-xs tracking-widest',
        className
      )}
      {...props}
    />
  );
}

function MenubarSub({ children }) {
  return <div data-slot="menubar-sub">{children}</div>;
}

function MenubarSubTrigger({ className, inset, children, ...props }) {
  return (
    <MenuItem
      data-slot="menubar-sub-trigger"
      data-inset={inset}
      className={cn('flex items-center gap-2 text-sm', inset && 'pl-8', className)}
      {...props}
    >
      {children}
      <ChevronRightIcon className="ml-auto h-4 w-4" />
    </MenuItem>
  );
}

function MenubarSubContent({ className, children, ...props }) {
  return (
    <Box
      data-slot="menubar-sub-content"
      className={cn('min-w-[8rem] p-1', className)}
      {...props}
    >
      {children}
    </Box>
  );
}

export {
  Menubar,
  MenubarPortal,
  MenubarMenu,
  MenubarTrigger,
  MenubarContent,
  MenubarGroup,
  MenubarSeparator,
  MenubarLabel,
  MenubarItem,
  MenubarShortcut,
  MenubarCheckboxItem,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSub,
  MenubarSubTrigger,
  MenubarSubContent,
};
