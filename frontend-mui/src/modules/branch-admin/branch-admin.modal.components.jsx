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
  branchAdminCreateSchema,
  branchAdminEditSchema,
  resetPasswordSchema,
} from './branch-admin.schema';
import BranchAdminForm from './branch-admin.form';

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
    resolver: zodResolver(branchAdminCreateSchema),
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
        Create Branch Admin
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Enter details of the branch admin
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <BranchAdminForm form={form} branches={exported?.branches?.state || []} />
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
            {loading ? 'Saving..' : 'Save'}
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
    resolver: zodResolver(branchAdminEditSchema),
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
        Edit Branch Admin
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Update details of {admin?.name}
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <BranchAdminForm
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
            {loading ? 'Saving..' : 'Save'}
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
}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const handleDelete = async () => {
    await run(id);
    closeModal();
  };

  return (
    <>
      <DialogTitle>Are you sure? {name}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            This will be stored as deleted, this branch admin record can be retrieved by Admin.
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
          onClick={handleDelete}
        >
          Delete
        </Button>
      </DialogActions>
    </>
  );
};
Delete.isMui = true;

export const Erase = ({ id, submitFn, closeModal }) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const handleErase = async () => {
    await run(id);
    closeModal();
  };

  return (
    <>
      <DialogTitle>Are you sure?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            <strong>Note:</strong> This operation is a permanent delete. All data related to this
            branch admin will be lost.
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
          onClick={handleErase}
        >
          Delete Permanently
        </Button>
      </DialogActions>
    </>
  );
};
Erase.isMui = true;

export const Retrieve = ({ id, submitFn, closeModal }) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const handleRetrieve = async () => {
    await run(id);
    closeModal();
  };

  return (
    <>
      <DialogTitle>Are you sure?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            <strong>Note:</strong> This will restore the branch admin and all related data.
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
          onClick={handleRetrieve}
        >
          Retrieve
        </Button>
      </DialogActions>
    </>
  );
};
Retrieve.isMui = true;

export const ActiveStatus = ({
  id,
  status,
  submitFn,
  closeModal,
  exported,
}) => {
  const actionLabel = status ? 'Deactivate' : 'Activate';

  const onConfirm = async () => {
    await submitFn(id, { active: !status });
    closeModal();
  };

  return (
    <>
      <DialogTitle>{actionLabel} branch admin</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {status ? (
            <>
              This will <strong>deactivate</strong> this branch admin&apos;s account.
            </>
          ) : (
            <>
              This will <strong>activate</strong> this branch admin&apos;s account.
            </>
          )}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal} disabled={exported?.loading?.edit}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={status ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={exported?.loading?.edit}
        >
          {exported?.loading?.edit ? 'Updating...' : actionLabel}
        </Button>
      </DialogActions>
    </>
  );
};
ActiveStatus.isMui = true;
