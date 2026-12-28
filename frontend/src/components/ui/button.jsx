import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva } from 'class-variance-authority';
import MuiButton from '@mui/material/Button';
import MuiIconButton from '@mui/material/IconButton';
import { cn } from '@/lib/utils';
import { Spinner } from './spinner';

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium transition-all disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:border-ring focus-visible:ring-ring/50 focus-visible:ring-[3px] aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive",
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground shadow-xs hover:bg-primary/90',
        destructive:
          'bg-destructive text-white shadow-xs hover:bg-destructive/90 focus-visible:ring-destructive/20 dark:focus-visible:ring-destructive/40 dark:bg-destructive/60',
        outline:
          'border bg-background shadow-xs hover:bg-accent hover:text-accent-foreground dark:bg-input/30 dark:border-input dark:hover:bg-input/50',
        secondary: 'bg-secondary text-secondary-foreground shadow-xs hover:bg-secondary/80',
        ghost: 'hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50',
        link: 'text-primary underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 has-[>svg]:px-3',
        sm: 'h-8 rounded-md gap-1.5 px-3 has-[>svg]:px-2.5',
        lg: 'h-10 rounded-md px-6 has-[>svg]:px-4',
        icon: 'size-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

const muiVariantMap = {
  default: { variant: 'contained', color: 'primary' },
  destructive: { variant: 'contained', color: 'error' },
  outline: { variant: 'outlined', color: 'inherit' },
  secondary: { variant: 'contained', color: 'secondary' },
  ghost: { variant: 'text', color: 'inherit' },
  link: { variant: 'text', color: 'primary' },
};

const muiSizeMap = {
  default: 'medium',
  sm: 'small',
  lg: 'large',
};

const Button = React.forwardRef(function Button(
  {
    className,
    variant = 'default',
    size = 'default',
    loading = false,
    loadingText = 'Please Wait',
    disabled,
    children,
    asChild = false,
    sx,
    ...props
  },
  ref
) {
  if (asChild) {
    return (
      <Slot
        ref={ref}
        data-slot="button"
        className={cn(buttonVariants({ variant, size, className }))}
        disabled={loading || disabled}
        {...props}
      >
        {children}
      </Slot>
    );
  }

  const mapped = muiVariantMap[variant] || muiVariantMap.default;

  if (size === 'icon') {
    return (
      <MuiIconButton
        ref={ref}
        data-slot="button"
        size="small"
        color={mapped.color}
        disabled={loading || disabled}
        className={cn(
          'shrink-0',
          variant === 'outline' && 'border border-input',
          className
        )}
        sx={{
          width: 36,
          height: 36,
          borderRadius: 1.5,
          ...sx,
        }}
        {...props}
      >
        {loading ? <Spinner /> : children}
      </MuiIconButton>
    );
  }

  return (
    <MuiButton
      ref={ref}
      data-slot="button"
      variant={mapped.variant}
      color={mapped.color}
      size={muiSizeMap[size] || 'medium'}
      disabled={loading || disabled}
      disableElevation={variant === 'outline' || variant === 'ghost' || variant === 'link'}
      className={cn(
        variant === 'link' && 'underline-offset-4 hover:underline',
        className
      )}
      sx={{
        gap: 1,
        textTransform: 'none',
        fontWeight: 500,
        whiteSpace: 'nowrap',
        minWidth: 0,
        height: size === 'sm' ? 32 : size === 'lg' ? 40 : 36,
        ...(variant === 'outline' && {
          borderColor: 'divider',
          color: 'text.primary',
        }),
        ...sx,
      }}
      {...props}
    >
      {loading && <Spinner />}
      {loading ? loadingText ?? children : children}
    </MuiButton>
  );
});

export { Button, buttonVariants };
