import * as React from 'react';
import Box from '@mui/material/Box';
import { cn } from '@/lib/utils';

function ScrollArea({ className, children, sx, ...props }) {
  return (
    <Box
      data-slot="scroll-area"
      className={cn('relative overflow-auto', className)}
      sx={{
        overflow: 'auto',
        scrollbarWidth: 'thin',
        '&::-webkit-scrollbar': {
          width: 8,
          height: 8,
        },
        '&::-webkit-scrollbar-track': {
          backgroundColor: 'transparent',
        },
        '&::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(128, 128, 128, 0.35)',
          borderRadius: 9999,
        },
        ...sx,
      }}
      {...props}
    >
      <div
        data-slot="scroll-area-viewport"
        className="size-full rounded-[inherit] outline-none"
      >
        {children}
      </div>
    </Box>
  );
}

function ScrollBar({ className, orientation = 'vertical', ...props }) {
  return (
    <Box
      data-slot="scroll-area-scrollbar"
      data-orientation={orientation}
      aria-hidden="true"
      className={cn('hidden', className)}
      {...props}
    />
  );
}

export { ScrollArea, ScrollBar };
