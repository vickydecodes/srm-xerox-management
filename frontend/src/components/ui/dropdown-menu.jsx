import * as React from 'react';
import MuiMenu from '@mui/material/Menu';
import MuiMenuItem from '@mui/material/MenuItem';
import Divider from '@mui/material/Divider';
import ListSubheader from '@mui/material/ListSubheader';
import { CheckIcon, ChevronRightIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const DropdownContext = React.createContext({
  open: false,
  anchorEl: null,
  setOpen: () => {},
  setAnchorEl: () => {},
});

function DropdownMenu({ open: controlledOpen, defaultOpen = false, onOpenChange, children }) {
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
    <DropdownContext.Provider value={{ open, anchorEl, setOpen, setAnchorEl }}>
      {children}
    </DropdownContext.Provider>
  );
}

function DropdownMenuPortal({ children }) {
  return <>{children}</>;
}

function DropdownMenuTrigger({ asChild = false, children, onClick, ...props }) {
  const { open, setOpen, setAnchorEl } = React.useContext(DropdownContext);

  const handleClick = (e) => {
    setAnchorEl(e.currentTarget);
    onClick?.(e);
    setOpen(!open);
  };

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      'aria-expanded': open,
      'aria-haspopup': 'menu',
      'data-slot': 'dropdown-menu-trigger',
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
      data-slot="dropdown-menu-trigger"
      data-state={open ? 'open' : 'closed'}
      aria-expanded={open}
      aria-haspopup="menu"
      onClick={handleClick}
      {...props}
    >
      {children}
    </button>
  );
}

function DropdownMenuContent({ className, align = 'start', sideOffset = 4, children, ...props }) {
  const { open, anchorEl, setOpen } = React.useContext(DropdownContext);
  const horizontal = align === 'end' ? 'right' : align === 'center' ? 'center' : 'left';

  return (
    <MuiMenu
      open={Boolean(open && anchorEl)}
      anchorEl={anchorEl}
      onClose={() => setOpen(false)}
      anchorOrigin={{ vertical: 'bottom', horizontal }}
      transformOrigin={{ vertical: 'top', horizontal }}
      slotProps={{
        paper: {
          'data-slot': 'dropdown-menu-content',
          className: cn('min-w-[10rem]', className),
          sx: { mt: `${sideOffset}px` },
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

function DropdownMenuGroup({ children }) {
  return <>{children}</>;
}

function DropdownMenuItem({
  className,
  inset,
  variant = 'default',
  disabled,
  onClick,
  onSelect,
  children,
  ...props
}) {
  const { setOpen } = React.useContext(DropdownContext);

  return (
    <MuiMenuItem
      data-slot="dropdown-menu-item"
      data-variant={variant}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e);
        onSelect?.(e);
        setOpen(false);
      }}
      className={cn(
        'flex items-center gap-2 text-sm',
        inset && 'pl-8',
        variant === 'destructive' && 'text-destructive',
        className
      )}
      sx={{
        ...(variant === 'destructive' && {
          color: 'error.main',
          '&:hover': { backgroundColor: 'rgba(220, 38, 38, 0.08)' },
        }),
      }}
      {...props}
    >
      {children}
    </MuiMenuItem>
  );
}

function DropdownMenuCheckboxItem({
  className,
  children,
  checked,
  onCheckedChange,
  disabled,
  ...props
}) {
  return (
    <MuiMenuItem
      role="menuitemcheckbox"
      aria-checked={Boolean(checked)}
      data-slot="dropdown-menu-checkbox-item"
      disabled={disabled}
      onClick={() => onCheckedChange?.(!checked)}
      className={cn('flex items-center gap-2 text-sm', className)}
      {...props}
    >
      <span className="flex size-4 items-center justify-center shrink-0">
        {checked && <CheckIcon className="size-4 text-primary" />}
      </span>
      <span className="flex-1">{children}</span>
    </MuiMenuItem>
  );
}

function DropdownMenuRadioGroup({ children }) {
  return <>{children}</>;
}

function DropdownMenuRadioItem({ className, children, onClick, ...props }) {
  return (
    <MuiMenuItem data-slot="dropdown-menu-radio-item" onClick={onClick} className={className} {...props}>
      {children}
    </MuiMenuItem>
  );
}

function DropdownMenuLabel({ className, inset, children, ...props }) {
  return (
    <ListSubheader
      data-slot="dropdown-menu-label"
      className={cn('px-2 py-1 text-xs font-semibold text-muted-foreground leading-6', inset && 'pl-8', className)}
      {...props}
    >
      {children}
    </ListSubheader>
  );
}

function DropdownMenuSeparator({ className, ...props }) {
  return <Divider data-slot="dropdown-menu-separator" className={cn('my-1', className)} {...props} />;
}

function DropdownMenuShortcut({ className, ...props }) {
  return (
    <span
      data-slot="dropdown-menu-shortcut"
      className={cn('text-muted-foreground ml-auto text-xs tracking-widest', className)}
      {...props}
    />
  );
}

function DropdownMenuSub({ children }) {
  return <>{children}</>;
}

function DropdownMenuSubTrigger({ className, children, ...props }) {
  return (
    <MuiMenuItem data-slot="dropdown-menu-sub-trigger" className={cn('flex items-center justify-between gap-2', className)} {...props}>
      {children}
      <ChevronRightIcon className="size-4 opacity-50" />
    </MuiMenuItem>
  );
}

function DropdownMenuSubContent({ children }) {
  return <>{children}</>;
}

export {
  DropdownMenu,
  DropdownMenuPortal,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuItem,
  DropdownMenuCheckboxItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
};
