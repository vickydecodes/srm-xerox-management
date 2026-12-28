import * as React from 'react';
import LinearProgress from '@mui/material/LinearProgress';
import { cn } from '@/lib/utils';

function Progress({ className, value = 0, sx, ...props }) {
  return (
    <LinearProgress
      data-slot="progress"
      variant="determinate"
      value={Math.max(0, Math.min(100, Number(value) || 0))}
      className={cn('h-2 w-full rounded-full', className)}
      sx={{
        height: 8,
        borderRadius: 9999,
        ...sx,
      }}
      {...props}
    />
  );
}

export { Progress };
