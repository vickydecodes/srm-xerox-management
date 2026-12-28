import * as React from 'react';
import Box from '@mui/material/Box';
import { cn } from '@/lib/utils';
import { Separator } from '@/components/ui/separator';

function ButtonGroup({ className, orientation = 'horizontal', ...props }) {
  return (
    <Box
      role="group"
      data-slot="button-group"
      data-orientation={orientation}
      className={cn(
        'flex w-fit items-stretch [&>*]:focus-visible:z-10 [&>*]:focus-visible:relative [&>input]:flex-1 has-[>[data-slot=button-group]]:gap-2',
        orientation === 'horizontal'
          ? '[&>*:not(:first-child)]:rounded-l-none [&>*:not(:first-child)]:border-l-0 [&>*:not(:last-child)]:rounded-r-none'
          : 'flex-col [&>*:not(:first-child)]:rounded-t-none [&>*:not(:first-child)]:border-t-0 [&>*:not(:last-child)]:rounded-b-none',
        className
      )}
      {...props}
    />
  );
}

function ButtonGroupText({ className, asChild = false, children, ...props }) {
  const mergedClassName = cn(
    "bg-muted flex items-center gap-2 rounded-md border px-4 text-sm font-medium shadow-xs [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
    className
  );

  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      className: cn(mergedClassName, children.props.className),
    });
  }

  return (
    <Box className={mergedClassName} {...props}>
      {children}
    </Box>
  );
}

function ButtonGroupSeparator({
  className,
  orientation = 'vertical',
  ...props
}) {
  return (
    <Separator
      data-slot="button-group-separator"
      orientation={orientation}
      className={cn(
        'bg-input relative !m-0 self-stretch data-[orientation=vertical]:h-auto',
        className
      )}
      {...props}
    />
  );
}

export { ButtonGroup, ButtonGroupSeparator, ButtonGroupText };
