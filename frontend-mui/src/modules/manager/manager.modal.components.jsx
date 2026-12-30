import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Button,
  Chip,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { useLoader } from '@/core/hooks/useLoader';
import {
  managerCreateSchema,
  managerEditSchema,
  resetPasswordSchema,
} from './manager.schema';
import ManagerForm from './manager.form';

export const View = ({ admin, closeModal } = {}) => (
  <>
    <DialogTitle>
      <Stack direction="row" alignItems="center" spacing={1.5}>
        <span>{admin?.name}</span>
        <Chip
          size="small"
          label={admin?.active ? 'Active' : 'Inactive'}
          color={admin?.active ? 'primary' : 'default'}
        />
      </Stack>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
        Login ID: {admin?.login_id || '-'}
      </Typography>
    </DialogTitle>

    <DialogContent dividers>
      <Stack spacing={1.5}>
        {[
          { label: 'Email', value: admin?.email },
          { label: 'Phone', value: admin?.phone },
          { label: 'Address', value: admin?.address },
          { label: 'Branch', value: admin?.branch?.name || admin?.branch },
        ].map((item) => (
          <Paper key={item.label} variant="outlined" sx={{ p: 1.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
              {item.label}
            </Typography>
            <Typography variant="body2">{item.value || '-'}</Typography>
          </Paper>
        ))}
      </Stack>
    </DialogContent>

    <DialogActions sx={{ px: 3, py: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Close
      </Button>
    </DialogActions>
  </>
);
View.isMui = true;

export const Create = ({
  submitFn = () => {},
  closeModal = () => {},
  exported,
} = {}) => {
  const form = useForm({
    resolver: zodResolver(managerCreateSchema),
    defaultValues: {
      name: '',
      email: '',
      phone: '',
      address: '',
      password: '',
      branch: '',
      active: true,
    },
  });

  const { createPreset } = useLoader();
  const loadBranches = createPreset(exported?.branches);
  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);

  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    onSuccess: closeModal,
  });

  useEffect(() => {
    if (exported?.branches) loadBranches();
  }, []);

  return (
    <>
      <DialogTitle>
        Create Manager
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Enter details of the manager
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <ManagerForm form={form} branches={exported?.branches?.state || []} />
            {ErrorAlert}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Creating..' : 'Create Manager'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;

export const ResetPassword = ({
  id,
  name,
  submitFn = () => {},
  closeModal = () => {},
} = {}) => {
  const form = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync((data) =>
    submitFn(id, data.newPassword)
  );

  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>
        Reset Password
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Set a new password for {name}
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2}>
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

            <Controller
              control={form.control}
              name="confirmPassword"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  type="password"
                  label="Confirm Password"
                  placeholder="Re-enter new password"
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                />
              )}
            />

            {ErrorAlert}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Resetting..' : 'Reset Password'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
ResetPassword.isMui = true;
ResetPassword.maxWidth = 'xs';

export const Edit = ({
  admin,
  submitFn = () => {},
  closeModal = () => {},
  exported,
} = {}) => {
  const form = useForm({
    resolver: zodResolver(managerEditSchema),
    defaultValues: {
      login_id: admin?.login_id || '',
      name: admin?.name || '',
      email: admin?.email || '',
      phone: admin?.phone || '',
      address: admin?.address || '',
      branch: admin?.branch?._id || admin?.branch || '',
      active: admin?.active ?? true,
    },
  });

  const { createPreset } = useLoader();
  const loadBranches = createPreset(exported?.branches);
  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);

  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    onSuccess: closeModal,
  });

  useEffect(() => {
    if (exported?.branches) loadBranches();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <DialogTitle>
        Edit Manager
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Update details of {admin?.name}
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <ManagerForm
              form={form}
              isEdit
              branches={exported?.branches?.state || []}
            />
            {ErrorAlert}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Updating..' : 'Update Manager'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Edit.isMui = true;

export const Delete = ({
  id,
  name,
  submitFn = () => {},
  closeModal = () => {},
} = {}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const onSubmit = useSubmit({
    run,
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>Deactivate Manager</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            Are you sure you want to move <b>{name}</b> to the recycle bin?
          </DialogContentText>
          {ErrorAlert}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          onClick={() => onSubmit(id)}
        >
          {loading ? 'Deleting..' : 'Delete'}
        </Button>
      </DialogActions>
    </>
  );
};
Delete.isMui = true;

export const ActiveStatus = ({
  id,
  status,
  submitFn = () => {},
  closeModal = () => {},
} = {}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const onSubmit = useSubmit({
    run,
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>Change Status</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            Are you sure you want to {status ? 'activate' : 'deactivate'} this manager?
          </DialogContentText>
          {ErrorAlert}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={status ? 'primary' : 'error'}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          onClick={() => onSubmit(id, { active: status })}
        >
          {loading ? 'Updating..' : status ? 'Activate' : 'Deactivate'}
        </Button>
      </DialogActions>
    </>
  );
};
ActiveStatus.isMui = true;

export const Retrieve = ({
  id,
  submitFn = () => {},
  closeModal = () => {},
} = {}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const onSubmit = useSubmit({
    run,
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>Restore Manager</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            Restore this manager back into active operations?
          </DialogContentText>
          {ErrorAlert}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="primary"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          onClick={() => onSubmit(id)}
        >
          {loading ? 'Restoring..' : 'Restore'}
        </Button>
      </DialogActions>
    </>
  );
};
Retrieve.isMui = true;

export const Erase = ({
  id,
  submitFn = () => {},
  closeModal = () => {},
} = {}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const onSubmit = useSubmit({
    run,
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>Erase Manager</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText color="error">
            This action cannot be undone. This manager will be permanently removed from the database.
          </DialogContentText>
          {ErrorAlert}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          onClick={() => onSubmit(id)}
        >
          {loading ? 'Erasing..' : 'Erase Permanently'}
        </Button>
      </DialogActions>
    </>
  );
};
Erase.isMui = true;
