import { ThemeProvider, CssBaseline } from '@mui/material';
import { LocalizationProvider } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { BrowserRouter as Router } from 'react-router-dom';
import { AuthProvider } from '@/core/contexts/auth.context';
import { UIProvider } from '@/core/contexts/ui.context';
import { ApiProvider } from '@/core/contexts/api.context';
import { ToastProvider } from '@/core/contexts/toast.context';
import ScrollToTop from '@/core/utils/scrolltotop.util';
import lightTheme from '@/theme/theme';
import './app.css';
import AppRoutes from '@/core/router/app.routes';

export default function App() {
  return (
    <ThemeProvider theme={lightTheme}>
      <CssBaseline />
      <LocalizationProvider dateAdapter={AdapterDateFns}>
        <ToastProvider>
          <Router>
            <AuthProvider>
              <UIProvider>
                <ApiProvider>
                  <TooltipProvider>
                    <ScrollToTop />
                    <Toaster />
                    <AppRoutes />
                  </TooltipProvider>
                </ApiProvider>
              </UIProvider>
            </AuthProvider>
          </Router>
        </ToastProvider>
      </LocalizationProvider>
    </ThemeProvider>
  );
}
