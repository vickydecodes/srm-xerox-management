'use client';

import { createContext, useContext, useState, useCallback, useEffect } from 'react';
import Snackbar from '@mui/material/Snackbar';
import Alert from '@mui/material/Alert';

const ToastContext = createContext(null);

let externalToastHandler = null;

/**
 * Imperative toast bridge (drop-in replacement for sonner's `toast`).
 */
export const toast = {
  success: (message, options) => externalToastHandler?.(message, 'success', options),
  error: (message, options) => externalToastHandler?.(message, 'error', options),
  info: (message, options) => externalToastHandler?.(message, 'info', options),
  warning: (message, options) => externalToastHandler?.(message, 'warning', options),
};

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a <ToastProvider>');
  }
  return ctx;
}

export function ToastProvider({ children }) {
  const [state, setState] = useState({
    open: false,
    message: '',
    severity: 'info',
    autoHideDuration: 4000,
  });

  const showToast = useCallback((message, severity = 'info', options = {}) => {
    setState({
      open: true,
      message: typeof message === 'string' ? message : String(message ?? ''),
      severity,
      autoHideDuration: options?.duration ?? 4000,
    });
  }, []);

  const handleClose = useCallback((_event, reason) => {
    if (reason === 'clickaway') return;
    setState((prev) => ({ ...prev, open: false }));
  }, []);

  useEffect(() => {
    externalToastHandler = showToast;
    return () => {
      if (externalToastHandler === showToast) {
        externalToastHandler = null;
      }
    };
  }, [showToast]);

  const value = {
    showToast,
    success: (msg, opts) => showToast(msg, 'success', opts),
    error: (msg, opts) => showToast(msg, 'error', opts),
    info: (msg, opts) => showToast(msg, 'info', opts),
    warning: (msg, opts) => showToast(msg, 'warning', opts),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <Snackbar
        open={state.open}
        autoHideDuration={state.autoHideDuration}
        onClose={handleClose}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
      >
        <Alert
          onClose={handleClose}
          severity={state.severity}
          variant="filled"
          sx={{ width: '100%' }}
        >
          {state.message}
        </Alert>
      </Snackbar>
    </ToastContext.Provider>
  );
}
