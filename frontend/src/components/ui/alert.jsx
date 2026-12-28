import * as React from 'react';
import MuiAlert from '@mui/material/Alert';
import MuiAlertTitle from '@mui/material/AlertTitle';
import Box from '@mui/material/Box';
import { cn } from '@/lib/utils';

function Alert({ className, variant = 'default', sx, children, ...props }) {
  const severity = variant === 'destructive' ? 'error' : 'info';

  return (
    <MuiAlert
      data-slot="alert"
      role="alert"
      severity={severity}
      variant="outlined"
      icon={false}
      className={cn(
        'relative w-full rounded-lg text-sm',
        variant === 'destructive' && 'text-destructive border-destructive/40 bg-destructive/10',
        className
      )}
      sx={{
        px: 2,
        py: 1.5,
        borderRadius: 2,
        alignItems: 'flex-start',
        '& .MuiAlert-message': {
          p: 0,
          width: '100%',
          display: 'grid',
          gap: 0.25,
        },
        ...sx,
      }}
      {...props}
    >
      {children}
    </MuiAlert>
  );
}

function AlertTitle({ className, ...props }) {
  return (
    <MuiAlertTitle
      data-slot="alert-title"
      className={cn('line-clamp-1 min-h-4 font-medium tracking-tight m-0', className)}
      {...props}
    />
  );
}

function AlertDescription({ className, ...props }) {
  return (
    <Box
      data-slot="alert-description"
      className={cn('text-muted-foreground grid justify-items-start gap-1 text-sm [&_p]:leading-relaxed', className)}
      {...props}
    />
  );
}

export { Alert, AlertTitle, AlertDescription };
