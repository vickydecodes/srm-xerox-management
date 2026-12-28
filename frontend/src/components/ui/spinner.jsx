import CircularProgress from '@mui/material/CircularProgress';
import { cn } from '@/lib/utils';

function Spinner({ className, size = 16, ...props }) {
  return (
    <CircularProgress
      role="status"
      aria-label="Loading"
      size={size}
      color="inherit"
      className={cn('shrink-0', className)}
      {...props}
    />
  );
}

export { Spinner };
