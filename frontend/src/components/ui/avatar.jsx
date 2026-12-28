'use client';

import * as React from 'react';
import MuiAvatar from '@mui/material/Avatar';
import { cn } from '@/lib/utils';

const AvatarContext = React.createContext({
  imageStatus: 'idle',
  setImageStatus: () => {},
});

function Avatar({ className, children, ...props }) {
  const [imageStatus, setImageStatus] = React.useState('idle');
  const ctx = React.useMemo(
    () => ({ imageStatus, setImageStatus }),
    [imageStatus]
  );

  return (
    <AvatarContext.Provider value={ctx}>
      <MuiAvatar
        data-slot="avatar"
        className={cn(
          'relative flex size-8 shrink-0 overflow-hidden rounded-full',
          className
        )}
        sx={{
          width: 32,
          height: 32,
          fontSize: '0.8125rem',
        }}
        {...props}
      >
        {children}
      </MuiAvatar>
    </AvatarContext.Provider>
  );
}

function AvatarImage({ className, src, alt = '', onLoad, onError, ...props }) {
  const { imageStatus, setImageStatus } = React.useContext(AvatarContext);

  React.useEffect(() => {
    if (!src) {
      setImageStatus('error');
      return;
    }
    setImageStatus('loading');
  }, [src, setImageStatus]);

  if (!src || imageStatus === 'error') {
    return null;
  }

  return (
    <img
      data-slot="avatar-image"
      src={src}
      alt={alt}
      onLoad={(e) => {
        setImageStatus('loaded');
        onLoad?.(e);
      }}
      onError={(e) => {
        setImageStatus('error');
        onError?.(e);
      }}
      className={cn(
        'aspect-square size-full object-cover',
        imageStatus !== 'loaded' && 'hidden',
        className
      )}
      {...props}
    />
  );
}

function AvatarFallback({ className, children, ...props }) {
  const { imageStatus } = React.useContext(AvatarContext);

  if (imageStatus === 'loaded') {
    return null;
  }

  return (
    <span
      data-slot="avatar-fallback"
      className={cn(
        'bg-muted flex size-full items-center justify-center rounded-full',
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}

export { Avatar, AvatarImage, AvatarFallback };
