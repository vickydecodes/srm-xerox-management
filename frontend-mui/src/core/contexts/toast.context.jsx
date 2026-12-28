import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Alert, Snackbar } from '@mui/material';

const ToastContext = createContext(null);

let externalNotify = null;

function pushToast(message, severity = 'info', options = {}) {
  if (externalNotify) {
    externalNotify(message, severity, options);
  }
}

/**
 * Drop-in replacement for `sonner`'s `toast` helper backed by MUI Snackbar + Alert.
 */
export const notify = Object.assign(
  (message, options) => pushToast(message, 'info', options),
  {
    success: (message, options) => pushToast(message, 'success', options),
    error: (message, options) => pushToast(message, 'error', options),
    warning: (message, options) => pushToast(message, 'warning', options),
    info: (message, options) => pushToast(message, 'info', options),
  }
);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used inside <ToastProvider>');
  }
  return ctx;
}

export function ToastProvider({ children }) {
  const [open, setOpen] = useState(false);
  const [toastState, setToastState] = useState({
    message: '',
    severity: 'info',
    duration: 4000,
  });

  const showToast = useCallback((message, severity = 'info', options = {}) => {
    const text =
      typeof message === 'string'
        ? message
        : message?.message || String(message ?? '');
    setToastState({
      message: text,
      severity,
      duration: options?.duration ?? 4000,
    });
    setOpen(true);
  }, []);

  useEffect(() => {
    externalNotify = showToast;
    return () => {
      if (externalNotify === showToast) externalNotify = null;
    };
  }, [showToast]);

  const handleClose = (_, reason) => {
    if (reason === 'clickaway') return;
    setOpen(false);
  };

  return (
    <ToastContext.Provider
      value={{
        showToast,
        success: (msg, opts) => showToast(msg, 'success', opts),
        error: (msg, opts) => showToast(msg, 'error', opts),
        warning: (msg, opts) => showToast(msg, 'warning', opts),
        info: (msg, opts) => showToast(msg, 'info', opts),
      }}
    >
      {children}
      <Snackbar
        open={open}
        autoHideDuration={toastState.duration}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleClose}
          severity={toastState.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {toastState.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}
