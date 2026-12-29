import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  CircularProgress,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  TextField,
} from '@mui/material';
import CheckIcon from '@mui/icons-material/Check';
import CloseIcon from '@mui/icons-material/Close';
import { useAuth } from '@/core/contexts/auth.context';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { changePasswordSchema } from './changepassword.schema';

export default function ChangePassword() {
  const { changePassword } = useAuth();

  const form = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync((data) =>
    changePassword(data.currentPassword, data.newPassword)
  );

  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    onSuccess: () => form.reset(),
  });

  const newPassword = form.watch('newPassword') || '';

  const passwordRules = [
    { label: 'At least 8 characters', test: (val) => val.length >= 8 },
    { label: 'Maximum 64 characters', test: (val) => val.length <= 64 },
    { label: 'At least one uppercase letter', test: (val) => /[A-Z]/.test(val) },
    { label: 'At least one lowercase letter', test: (val) => /[a-z]/.test(val) },
    { label: 'At least one number', test: (val) => /[0-9]/.test(val) },
  ];

  return (
    <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start', pt: 5, px: 2 }}>
      <Card sx={{ width: '100%', maxWidth: 448 }}>
        <CardHeader title="Change Password" subheader="Update your account password" />
        <CardContent>
          <Box component="form" onSubmit={form.handleSubmit(onSubmit)}>
            <Stack spacing={2.5}>
              <Controller
                control={form.control}
                name="currentPassword"
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    fullWidth
                    size="small"
                    type="password"
                    label="Current Password"
                    placeholder="Enter current password"
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  />
                )}
              />

              <Box>
                <Controller
                  control={form.control}
                  name="newPassword"
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      fullWidth
                      size="small"
                      type="password"
                      label="New Password"
                      placeholder="Enter new password"
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />

                {newPassword.length > 0 && (
                  <List dense sx={{ mt: 1 }}>
                    {passwordRules.map((rule) => {
                      const isValid = rule.test(newPassword);
                      return (
                        <ListItem key={rule.label} disableGutters sx={{ py: 0.25 }}>
                          <ListItemIcon sx={{ minWidth: 28, color: isValid ? 'success.main' : 'text.disabled' }}>
                            {isValid ? <CheckIcon fontSize="small" /> : <CloseIcon fontSize="small" />}
                          </ListItemIcon>
                          <ListItemText
                            primary={rule.label}
                            slotProps={{
                              primary: {
                                variant: 'body2',
                                color: isValid ? 'success.main' : 'text.secondary',
                              },
                            }}
                          />
                        </ListItem>
                      );
                    })}
                  </List>
                )}
              </Box>

              <Controller
                control={form.control}
                name="confirmPassword"
                render={({ field, fieldState }) => (
                  <TextField
                    {...field}
                    fullWidth
                    size="small"
                    type="password"
                    label="Confirm New Password"
                    placeholder="Re-enter new password"
                    error={Boolean(fieldState.error)}
                    helperText={fieldState.error?.message}
                  />
                )}
              />

              {ErrorAlert}

              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={loading}
                startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
              >
                {loading ? 'Updating password..' : 'Update Password'}
              </Button>
            </Stack>
          </Box>
        </CardContent>
      </Card>
    </Box>
  );
}
