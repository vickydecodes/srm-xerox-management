import { StyledEngineProvider, ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { BrowserRouter as Router } from 'react-router-dom';
import { TooltipProvider } from '@/components/ui/tooltip';
import { AuthProvider } from '@/core/contexts/auth.context';
import { UIProvider } from '@/core/contexts/ui.context';
import { ApiProvider } from '@/core/contexts/api.context';
import { ToastProvider } from '@/core/contexts/toast.context';
import ScrollToTop from '@/core/utils/scrolltotop.util';
import { muiTheme } from '@/core/theme/mui.theme';
import './app.css';
import AppRoutes from '@/core/router/app.routes';

export default function App() {
  return (
    <StyledEngineProvider enableCssLayer>
      <ThemeProvider theme={muiTheme} defaultMode="light">
        <CssBaseline />
        <ToastProvider>
          <Router>
            <AuthProvider>
              <UIProvider>
                <ApiProvider>
                  <TooltipProvider>
                    <ScrollToTop />
                    <AppRoutes />
                  </TooltipProvider>
                </ApiProvider>
              </UIProvider>
            </AuthProvider>
          </Router>
        </ToastProvider>
      </ThemeProvider>
    </StyledEngineProvider>
  );
}
