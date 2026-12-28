import * as React from 'react';
import MuiTabs from '@mui/material/Tabs';
import MuiTab from '@mui/material/Tab';
import Box from '@mui/material/Box';
import { cn } from '@/lib/utils';

const TabsContext = React.createContext({
  value: undefined,
  onValueChange: () => {},
});

function Tabs({
  className,
  value: controlledValue,
  defaultValue,
  onValueChange,
  children,
  ...props
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const isControlled = controlledValue !== undefined;
  const value = isControlled ? controlledValue : uncontrolledValue;

  const handleChange = React.useCallback(
    (next) => {
      if (!isControlled) setUncontrolledValue(next);
      onValueChange?.(next);
    },
    [isControlled, onValueChange]
  );

  return (
    <TabsContext.Provider value={{ value, onValueChange: handleChange }}>
      <Box
        data-slot="tabs"
        className={cn('flex flex-col gap-2', className)}
        {...props}
      >
        {children}
      </Box>
    </TabsContext.Provider>
  );
}

function TabsList({ className, children, ...props }) {
  const { value, onValueChange } = React.useContext(TabsContext);

  return (
    <MuiTabs
      data-slot="tabs-list"
      value={value ?? false}
      onChange={(_, nextVal) => onValueChange(nextVal)}
      variant="scrollable"
      scrollButtons={false}
      className={cn(
        'bg-muted text-muted-foreground inline-flex h-10 w-fit items-center rounded-lg p-[3px]',
        className
      )}
      {...props}
    >
      {children}
    </MuiTabs>
  );
}

function TabsTrigger({ className, value, disabled, children, ...props }) {
  const ctx = React.useContext(TabsContext);
  const isActive = ctx.value === value;

  return (
    <MuiTab
      data-slot="tabs-trigger"
      data-state={isActive ? 'active' : 'inactive'}
      aria-selected={isActive}
      role="tab"
      value={value}
      disabled={disabled}
      label={children}
      onClick={() => ctx.onValueChange(value)}
      className={cn(
        'inline-flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap',
        className
      )}
      sx={{
        flexDirection: 'row',
        gap: 0.75,
      }}
      {...props}
    />
  );
}

function TabsContent({ className, value, children, ...props }) {
  const ctx = React.useContext(TabsContext);
  if (ctx.value !== value) return null;

  return (
    <Box
      role="tabpanel"
      data-slot="tabs-content"
      data-state="active"
      className={cn('flex-1 outline-none', className)}
      {...props}
    >
      {children}
    </Box>
  );
}

export { Tabs, TabsList, TabsTrigger, TabsContent };
