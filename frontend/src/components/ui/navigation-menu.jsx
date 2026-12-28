import * as React from 'react';
import Box from '@mui/material/Box';
import Popover from '@mui/material/Popover';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const NavItemContext = React.createContext({
  anchorEl: null,
  toggle: () => {},
  close: () => {},
});

const navigationMenuTriggerStyle = () =>
  'group inline-flex h-9 w-max items-center justify-center rounded-md bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 outline-none transition-[color,box-shadow]';

function NavigationMenu({ className, children, viewport = true, ...props }) {
  return (
    <Box
      component="nav"
      data-slot="navigation-menu"
      data-viewport={viewport}
      className={cn(
        'group/navigation-menu relative flex max-w-max flex-1 items-center justify-center',
        className
      )}
      {...props}
    >
      {children}
    </Box>
  );
}

function NavigationMenuList({ className, ...props }) {
  return (
    <Box
      component="ul"
      data-slot="navigation-menu-list"
      className={cn(
        'group flex flex-1 list-none items-center justify-center gap-1 m-0 p-0',
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuItem({ className, children, ...props }) {
  const [anchorEl, setAnchorEl] = React.useState(null);
  const toggle = React.useCallback(
    (e) => setAnchorEl((prev) => (prev ? null : e.currentTarget)),
    []
  );
  const close = React.useCallback(() => setAnchorEl(null), []);
  const ctx = React.useMemo(
    () => ({ anchorEl, toggle, close }),
    [anchorEl, toggle, close]
  );

  return (
    <NavItemContext.Provider value={ctx}>
      <Box
        component="li"
        data-slot="navigation-menu-item"
        className={cn('relative', className)}
        {...props}
      >
        {children}
      </Box>
    </NavItemContext.Provider>
  );
}

function NavigationMenuTrigger({ className, children, onClick, ...props }) {
  const { anchorEl, toggle } = React.useContext(NavItemContext);
  const isOpen = Boolean(anchorEl);

  return (
    <button
      type="button"
      data-slot="navigation-menu-trigger"
      data-state={isOpen ? 'open' : 'closed'}
      aria-expanded={isOpen}
      onClick={(e) => {
        onClick?.(e);
        toggle(e);
      }}
      className={cn(navigationMenuTriggerStyle(), 'group', className)}
      {...props}
    >
      {children}{' '}
      <ChevronDownIcon
        className={cn(
          'relative top-[1px] ml-1 size-3 transition duration-300',
          isOpen && 'rotate-180'
        )}
        aria-hidden="true"
      />
    </button>
  );
}

function NavigationMenuContent({ className, children, ...props }) {
  const { anchorEl, close } = React.useContext(NavItemContext);
  return (
    <Popover
      data-slot="navigation-menu-content"
      open={Boolean(anchorEl)}
      anchorEl={anchorEl}
      onClose={close}
      anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      slotProps={{
        paper: { className: cn('p-2 mt-1.5', className), ...props },
      }}
    >
      {children}
    </Popover>
  );
}

function NavigationMenuViewport({ className, ...props }) {
  return (
    <Box
      data-slot="navigation-menu-viewport"
      className={cn('hidden', className)}
      {...props}
    />
  );
}

function NavigationMenuLink({ className, ...props }) {
  return (
    <a
      data-slot="navigation-menu-link"
      className={cn(
        'hover:bg-accent hover:text-accent-foreground focus:bg-accent focus:text-accent-foreground flex flex-col gap-1 rounded-sm p-2 text-sm transition-all outline-none',
        className
      )}
      {...props}
    />
  );
}

function NavigationMenuIndicator({ className, ...props }) {
  return (
    <Box
      data-slot="navigation-menu-indicator"
      className={cn('hidden', className)}
      {...props}
    />
  );
}

export {
  NavigationMenu,
  NavigationMenuList,
  NavigationMenuItem,
  NavigationMenuContent,
  NavigationMenuTrigger,
  NavigationMenuLink,
  NavigationMenuIndicator,
  NavigationMenuViewport,
  navigationMenuTriggerStyle,
};
