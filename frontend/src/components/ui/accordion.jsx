'use client';

import * as React from 'react';
import MuiAccordion from '@mui/material/Accordion';
import MuiAccordionSummary from '@mui/material/AccordionSummary';
import MuiAccordionDetails from '@mui/material/AccordionDetails';
import Box from '@mui/material/Box';
import { ChevronDownIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const AccordionContext = React.createContext({
  type: 'single',
  value: undefined,
  toggle: () => {},
});

const AccordionItemContext = React.createContext({
  value: undefined,
  expanded: false,
  disabled: false,
});

function Accordion({
  type = 'single',
  collapsible = true,
  value: controlledValue,
  defaultValue,
  onValueChange,
  className,
  children,
  ...props
}) {
  const [uncontrolledValue, setUncontrolledValue] = React.useState(
    defaultValue ?? (type === 'multiple' ? [] : '')
  );
  const isControlled = controlledValue !== undefined;
  const currentValue = isControlled ? controlledValue : uncontrolledValue;

  const toggle = React.useCallback(
    (itemValue) => {
      if (type === 'multiple') {
        const list = Array.isArray(currentValue) ? currentValue : [];
        const next = list.includes(itemValue)
          ? list.filter((v) => v !== itemValue)
          : [...list, itemValue];
        if (!isControlled) setUncontrolledValue(next);
        onValueChange?.(next);
        return;
      }
      const next =
        currentValue === itemValue && collapsible ? '' : itemValue;
      if (!isControlled) setUncontrolledValue(next);
      onValueChange?.(next);
    },
    [type, collapsible, currentValue, isControlled, onValueChange]
  );

  const ctx = React.useMemo(
    () => ({ type, value: currentValue, toggle }),
    [type, currentValue, toggle]
  );

  return (
    <AccordionContext.Provider value={ctx}>
      <Box data-slot="accordion" className={className} {...props}>
        {children}
      </Box>
    </AccordionContext.Provider>
  );
}

function AccordionItem({ className, value, disabled = false, children, ...props }) {
  const { type, value: activeValue, toggle } = React.useContext(AccordionContext);
  const expanded =
    type === 'multiple'
      ? Array.isArray(activeValue) && activeValue.includes(value)
      : activeValue === value;

  const itemCtx = React.useMemo(
    () => ({ value, expanded, disabled }),
    [value, expanded, disabled]
  );

  return (
    <AccordionItemContext.Provider value={itemCtx}>
      <MuiAccordion
        data-slot="accordion-item"
        data-state={expanded ? 'open' : 'closed'}
        expanded={expanded}
        disabled={disabled}
        disableGutters
        elevation={0}
        onChange={() => toggle(value)}
        className={cn('border-b last:border-b-0', className)}
        sx={{
          backgroundColor: 'transparent',
          '&::before': { display: 'none' },
        }}
        {...props}
      >
        {children}
      </MuiAccordion>
    </AccordionItemContext.Provider>
  );
}

function AccordionTrigger({ className, children, ...props }) {
  return (
    <MuiAccordionSummary
      data-slot="accordion-trigger"
      expandIcon={
        <ChevronDownIcon className="text-muted-foreground size-4 shrink-0" />
      }
      className={cn('text-left text-sm font-medium', className)}
      sx={{ px: 0, minHeight: 48 }}
      {...props}
    >
      {children}
    </MuiAccordionSummary>
  );
}

function AccordionContent({ className, children, ...props }) {
  return (
    <MuiAccordionDetails
      data-slot="accordion-content"
      className={cn('pt-0 pb-4 text-sm', className)}
      sx={{ px: 0, pt: 0, pb: 2 }}
      {...props}
    >
      {children}
    </MuiAccordionDetails>
  );
}

export { Accordion, AccordionItem, AccordionTrigger, AccordionContent };
