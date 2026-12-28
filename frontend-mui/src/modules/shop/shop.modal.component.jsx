import {
  Box,
  Button,
  Chip,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Stack,
  Typography,
} from '@mui/material';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { shopCreateSchema, shopEditSchema } from './shop.schema';
import ShopForm from './shop.form';

export const Create = ({
  submitFn = () => {},
  closeModal = () => {},
  data,
} = {}) => {
  const form = useForm({
    resolver: zodResolver(data ? shopEditSchema : shopCreateSchema),
    defaultValues: data
      ? {
          code: data.code || '',
          name: data.name || '',
          phone: data.phone || '',
          email: data.email || '',
        }
      : {
          code: '',
          name: '',
          phone: '',
          email: '',
        },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>
        {data ? 'Edit Shop' : 'Create Shop'}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Enter details of Shop
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <ShopForm form={form} isEdit={!!data} />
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
            {loading ? 'Saving the shop..' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;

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
            This will be stored as deleted, this shop record can be retrieved by Admin.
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

export const Erase = ({ id, submitFn, closeModal }) => (
  <>
    <DialogTitle>Are you sure?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        <strong>Note:</strong> This operation is Permanent Delete. All the data related to this
        shop will be lost.
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="error"
        onClick={() => {
          submitFn(id);
          closeModal();
        }}
      >
        Delete Permanently
      </Button>
    </DialogActions>
  </>
);
Erase.isMui = true;

export const Retrieve = ({ id, submitFn, closeModal }) => (
  <>
    <DialogTitle>Are you sure?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        <strong>Note:</strong> This operation will retrieve all the data related to this shop.
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="primary"
        onClick={() => {
          submitFn(id);
          closeModal();
        }}
      >
        Retrieve
      </Button>
    </DialogActions>
  </>
);
Retrieve.isMui = true;

export const ActiveStatus = ({
  id,
  status,
  submitFn,
  closeModal,
  loading = false,
}) => {
  const actionLabel = status ? 'Deactivate' : 'Activate';

  const onConfirm = async () => {
    await submitFn(id, { active: !status });
    closeModal();
  };

  return (
    <>
      <DialogTitle>{actionLabel} Shop</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {status ? (
            <>
              This will <strong>deactivate</strong> the Shop.
            </>
          ) : (
            <>
              This will <strong>activate</strong> the Shop.
            </>
          )}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={status ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? 'Updating...' : actionLabel}
        </Button>
      </DialogActions>
    </>
  );
};
ActiveStatus.isMui = true;

export const View = ({ shop, closeModal } = {}) => {
  return (
    <>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <span>{shop?.name || 'Shop'}</span>
          {shop?.active !== undefined && (
            <Chip
              size="small"
              label={shop.active ? 'Active' : 'Inactive'}
              color={shop.active ? 'primary' : 'default'}
            />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Code: {shop?.code || '—'} · Created on{' '}
          {shop?.createdAt ? new Date(shop.createdAt).toLocaleDateString() : '—'}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Phone
            </Typography>
            <Typography variant="body2">{shop?.phone || '—'}</Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Email
            </Typography>
            <Typography variant="body2">{shop?.email || '—'}</Typography>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" onClick={closeModal}>
          Close
        </Button>
      </DialogActions>
    </>
  );
};
View.isMui = true;
