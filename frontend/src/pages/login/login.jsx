import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  IconButton,
  InputAdornment,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import LoginOutlinedIcon from '@mui/icons-material/LoginOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import VisibilityOffOutlinedIcon from '@mui/icons-material/VisibilityOffOutlined';
import DocumentScannerOutlinedIcon from '@mui/icons-material/DocumentScannerOutlined';
import { useAuth } from '@/core/contexts/auth.context';
import { useNavigate } from 'react-router-dom';
import { useAsync } from '@/core/hooks/useAsync';
import './login.css';

export default function Login() {
  const { login, user } = useAuth();
  const navigate = useNavigate();

  const [loginId, setLoginId] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);

  const { run: runLogin, loading, ErrorAlert } = useAsync(login);

  useEffect(() => {
    if (user) {
      navigate(`/${user.role}/`);
    }
  }, [user, navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!loginId.trim() || !password) return;

    try {
      await runLogin({ login_id: loginId.trim(), password, rememberMe });
    } catch {
      return;
    }
  };

  return (
    <main className="xrx-login-page">
      <aside className="xrx-brand-panel">
        <div className="xrx-brand-header">
          <div className="xrx-logo-frame">
            <img src="/final_logo.svg" alt="Repro POS Billing & Inventory Portal" />
          </div>
          <div>
            <p className="xrx-wordmark">Repro POS Billing &amp; Inventory Portal</p>
            <p className="xrx-brand-caption">Campus print services</p>
          </div>
        </div>

        <div className="xrx-brand-copy">
          <span className="xrx-brand-kicker">Print · Copy · Manage</span>
          <h1>Every print job, in control.</h1>
          <div className="xrx-scanner" aria-hidden="true">
            <div className="xrx-sheet xrx-sheet-3" />
            <div className="xrx-sheet xrx-sheet-2" />
            <div className="xrx-sheet xrx-sheet-1">
              <div className="xrx-sheet-lines">
                <span />
                <span />
                <span />
                <span />
                <span />
              </div>
              <div className="xrx-scanbar" />
            </div>
          </div>
          <p>
            Track print jobs, manage copy counters, and settle billing from
            one simple workspace built for your campus team.
          </p>
        </div>

        <div className="xrx-brand-footer">
          © {new Date().getFullYear()} Reffero POS Billing &amp; Inventory Portal
        </div>
      </aside>

      <section className="xrx-login-panel">
        <div className="xrx-login-content">
          <div className="xrx-mobile-brand">
            <div className="xrx-logo-frame">
              <img src="/final_logo.svg" alt="SRM Xerox Management logo" />
            </div>
            <div>
              <p className="xrx-wordmark">Reffero POS Billing &amp; Inventory Portal</p>
              <p className="xrx-brand-caption">Campus print services</p>
            </div>
          </div>

          <header className="xrx-login-heading">
            <span className="xrx-login-kicker">
              <DocumentScannerOutlinedIcon sx={{ fontSize: 15 }} aria-hidden="true" />
              Staff portal
            </span>
            <h2>Sign-in to your workspace</h2>
            <p>Use your account details to access print operations.</p>
          </header>

          <Card elevation={2} sx={{ borderRadius: 3 }}>
            <CardHeader
              title="Welcome back"
              subheader="Enter your login ID and password to continue."
            />

            <CardContent>
              <Box component="form" onSubmit={handleSubmit}>
                <Stack spacing={2.5}>
                  <TextField
                    id="loginId"
                    fullWidth
                    required
                    label="Login ID"
                    placeholder="Enter your login ID"
                    value={loginId}
                    onChange={(e) => setLoginId(e.target.value)}
                    disabled={loading}
                    autoComplete="username"
                    autoFocus
                    slotProps={{ inputLabel: { required: false } }}
                  />

                  <TextField
                    id="password"
                    fullWidth
                    required
                    label="Password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading}
                    autoComplete="current-password"
                    slotProps={{
                      inputLabel: { required: false },
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            <IconButton
                              edge="end"
                              onClick={() => setShowPassword(!showPassword)}
                              aria-label={showPassword ? 'Hide password' : 'Show password'}
                            >
                              {showPassword ? (
                                <VisibilityOffOutlinedIcon fontSize="small" />
                              ) : (
                                <VisibilityOutlinedIcon fontSize="small" />
                              )}
                            </IconButton>
                          </InputAdornment>
                        ),
                      },
                    }}
                  />

                  <FormControlLabel
                    control={
                      <Checkbox
                        id="rememberMe"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        disabled={loading}
                      />
                    }
                    label="Keep me signed in"
                  />

                  {ErrorAlert}

                  <Button
                    type="submit"
                    variant="contained"
                    size="large"
                    fullWidth
                    disabled={loading || !loginId.trim() || !password}
                    startIcon={
                      loading ? (
                        <CircularProgress size={18} color="inherit" />
                      ) : (
                        <LoginOutlinedIcon fontSize="small" />
                      )
                    }
                    sx={{ py: 1.25, fontWeight: 600 }}
                  >
                    {loading ? 'Signing in...' : 'Sign In'}
                  </Button>
                </Stack>
              </Box>
            </CardContent>

            <CardActions sx={{ justifyContent: 'center', pb: 2.5 }}>
              <Typography variant="caption" color="text.secondary" align="center">
                Your campus print operations, together in one place.
              </Typography>
            </CardActions>
          </Card>
        </div>
      </section>
    </main>
  );
}
