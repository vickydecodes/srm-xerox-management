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
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { productCreateSchema, productEditSchema } from './product.schema';
import ProductForm from './product.form';

const toVariantsMap = (variants = []) =>
  variants.reduce((acc, { key, values }) => {
    if (!key) return acc;
    acc[key] = values
      .split(',')
      .map((v) => v.trim())
      .filter(Boolean);
    return acc;
  }, {});

const toVariantsArray = (variants = {}) =>
  Object.entries(variants).map(([key, values]) => ({
    key,
    values: Array.isArray(values) ? values.join(', ') : '',
  }));

export const View = ({ product, closeModal } = {}) => {
  const variants = product?.attributes || {};
  const variantEntries = Object.entries(variants);

  return (
    <>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <span>{product?.name || 'Product'}</span>
          <Chip
            size="small"
            label={product?.active ? 'Active' : 'Inactive'}
            color={product?.active ? 'primary' : 'default'}
          />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Created on{' '}
          {product?.createdAt ? new Date(product.createdAt).toLocaleDateString() : '—'}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Description
            </Typography>
            <Typography variant="body2">
              {product?.description?.trim() || 'No description provided.'}
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
              Variants
            </Typography>

            {variantEntries.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No variants defined.
              </Typography>
            ) : (
              <Stack spacing={1.25}>
                {variantEntries.map(([key, values], idx) => (
                  <Box key={key}>
                    {idx > 0 && <Divider sx={{ mb: 1.25 }} />}
                    <Stack direction="row" alignItems="flex-start" justifyContent="space-between" spacing={2}>
                      <Typography variant="body2" fontWeight={500} sx={{ textTransform: 'capitalize', minWidth: 80 }}>
                        {key}
                      </Typography>
                      <Stack direction="row" flexWrap="wrap" justifyContent="flex-end" spacing={0.5} useFlexGap>
                        {(Array.isArray(values) ? values : [values]).map((v) => (
                          <Chip key={v} size="small" variant="outlined" label={v} />
                        ))}
                      </Stack>
                    </Stack>
                  </Box>
                ))}
              </Stack>
            )}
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

export const Create = ({ submitFn = () => {}, closeModal = () => {} } = {}) => {
  const form = useForm({
    resolver: zodResolver(productCreateSchema),
    defaultValues: {
      name: '',
      description: '',
      variants: [],
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    transform: (data) => ({ ...data, variants: toVariantsMap(data.variants) }),
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>
        Create Product
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Enter details of the product
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <ProductForm form={form} />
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
            {loading ? 'Saving the product..' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;

export const Edit = ({
  product,
  submitFn = () => {},
  closeModal = () => {},
} = {}) => {
  const form = useForm({
    resolver: zodResolver(productEditSchema),
    defaultValues: {
      name: product?.name || '',
      description: product?.description || '',
      variants: toVariantsArray(product?.attributes),
      active: product?.active ?? true,
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    transform: (data) => ({ ...data, variants: toVariantsMap(data.variants) }),
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>
        Edit Product
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Update details of {product?.name}
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <ProductForm form={form} />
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
            {loading ? 'Saving the product..' : 'Save'}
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
  closeModal = () => {},
  onConfirm = () => {},
}) => (
  <>
    <DialogTitle>Are you sure you want to delete {name}?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        This will be stored as deleted, this product record can be retrieved by Admin.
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
          onConfirm(id);
          closeModal();
        }}
      >
        Delete
      </Button>
    </DialogActions>
  </>
);
Delete.isMui = true;

export const Erase = ({ id, submitFn, closeModal }) => (
  <>
    <DialogTitle>Are you sure?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        <strong>Note:</strong> This operation is a permanent delete. All data related to this
        product will be lost.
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
        <strong>Note:</strong> This will retrieve the product. All related data will be restored.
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
  const isDeactivating = Boolean(status);

  const onConfirm = async () => {
    await submitFn(id, {
      active: !status,
    });
    closeModal();
  };

  return (
    <>
      <DialogTitle>
        {actionLabel} Product
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Confirm the status change for this product.
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Paper variant="outlined" sx={{ p: 2 }}>
          {isDeactivating ? (
            <Stack spacing={0.5}>
              <Typography variant="body2">
                This will <Box component="strong" color="error.main">deactivate</Box> the product.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                It will no longer be available for use until it is activated again.
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={0.5}>
              <Typography variant="body2">
                This will <Box component="strong" color="primary.main">activate</Box> the product.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                The product will become available again.
              </Typography>
            </Stack>
          )}
        </Paper>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" onClick={closeModal} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={isDeactivating ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {loading ? 'Updating...' : actionLabel}
        </Button>
      </DialogActions>
    </>
  );
};
ActiveStatus.isMui = true;
