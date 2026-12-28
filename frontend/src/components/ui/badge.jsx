import * as React from 'react';
import { cva } from 'class-variance-authority';
import Chip from '@mui/material/Chip';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center justify-center rounded-md border px-2 py-0.5 text-xs font-medium w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive transition-[color,box-shadow] overflow-hidden',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90',
        secondary:
          'border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-secondary/90',
        destructive:
          'border-transparent bg-destructive text-white [a&]:hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
        outline:
          'text-foreground [a&]:hover:bg-accent [a&]:hover:text-accent-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

const muiChipMap = {
  default: { variant: 'filled', color: 'primary' },
  secondary: { variant: 'filled', color: 'secondary' },
  destructive: { variant: 'filled', color: 'error' },
  outline: { variant: 'outlined', color: 'default' },
};

function Badge({
  className,
  variant = 'default',
  asChild = false,
  children,
  sx,
  ...props
}) {
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ...props,
      'data-slot': 'badge',
      className: cn(
        badgeVariants({ variant }),
        className,
        children.props.className
      ),
    });
  }

  const mapped = muiChipMap[variant] || muiChipMap.default;

  return (
    <Chip
      data-slot="badge"
      size="small"
      variant={mapped.variant}
      color={mapped.color}
      label={children}
      className={cn('w-fit shrink-0', className)}
      sx={{
        height: 22,
        borderRadius: 1.5,
        fontSize: '0.75rem',
        fontWeight: 500,
        '& .MuiChip-label': {
          px: 1,
          display: 'inline-flex',
          alignItems: 'center',
          gap: 0.5,
        },
        ...sx,
      }}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
