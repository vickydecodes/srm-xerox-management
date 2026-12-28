import * as React from 'react';
import FormLabel from '@mui/material/FormLabel';
import { cn } from '@/lib/utils';

function Label({ className, need = false, children, sx, ...props }) {
  return (
    <FormLabel
      component="label"
      data-slot="label"
      className={cn(
        'flex items-center gap-2 text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50',
        className
      )}
      sx={{
        color: 'text.primary',
        fontSize: '0.875rem',
        fontWeight: 500,
        lineHeight: 1,
        '&.Mui-focused': {
          color: 'text.primary',
        },
        ...sx,
      }}
      {...props}
    >
      {children}
      {need && (
        <span aria-hidden className="text-destructive font-medium">
          *
        </span>
      )}
    </FormLabel>
  );
}

export { Label };
