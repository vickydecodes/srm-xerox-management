import * as React from 'react';
import Divider from '@mui/material/Divider';
import { cn } from '@/lib/utils';

function Separator({
  className,
  orientation = 'horizontal',
  decorative = true,
  ...props
}) {
  return (
    <Divider
      data-slot="separator"
      orientation={orientation}
      flexItem={orientation === 'vertical'}
      role={decorative ? 'none' : 'separator'}
      aria-orientation={decorative ? undefined : orientation}
      className={cn('shrink-0', className)}
      {...props}
    />
  );
}

export { Separator };
