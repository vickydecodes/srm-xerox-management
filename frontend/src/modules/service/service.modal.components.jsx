import { useEffect } from 'react';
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
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { useLoader } from '@/core/hooks/useLoader';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { serviceCreateSchema, serviceEditSchema } from './service.schema';
import ServiceForm from './service.form';
import { useInventoryProductStore } from '@/modules/inventory-product/inventory-product.store';

export const Create = ({ submitFn = () => {}, closeModal = () => {}, exported } = {}) => {
  const form = useForm({
    resolver: zodResolver(serviceCreateSchema),
    defaultValues: {
      name: '',
      description: '',
      unit: '',
      price: 0,
      isWorkOrder: false,
      isCustomSize: false,
      hasMultipleSizes: false,
      sizes: [],
      active: true,
      materials: [],
    },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);
  const { createPreset } = useLoader();
  const serviceModal = createPreset(exported.inventoryProducts);

  useClearError(form, clearError);

  const transform = (data) => {
    const payload = { ...data };
    if (payload.hasMultipleSizes) {
      const validSizes = (payload.sizes || [])
        .filter(
          (s) =>
            s &&
            (typeof s === 'string'
              ? s.trim() !== ''
              : s.size && String(s.size).trim() !== '')
        )
        .map((s) => {
          if (typeof s === 'string') {
            return { size: s.trim(), price: Number(payload.price) || 0 };
          }
          return {
            size: String(s.size).trim(),
            price: Number(s.price) || 0,
          };
        });
      payload.sizes = validSizes;
      if (validSizes.length > 0 && !payload.isCustomSize) {
        payload.price = validSizes[0].price;
      }
    } else if (payload.isCustomSize) {
      payload.sizes = [];
    } else {
      payload.sizes = [{ size: 'Standard', price: Number(payload.price) || 0 }];
    }
    delete payload.singleSizeName;
    return payload;
  };

  const onSubmit = useSubmit({
    run,
    form,
    transform,
    onSuccess: closeModal,
  });

  useEffect(() => {
    serviceModal();
  }, []);

  const inventoryProducts = useInventoryProductStore((s) => s.list);

  return (
    <>
      <DialogTitle>
        Create Service
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Enter details of the service
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <ServiceForm form={form} inventoryProducts={inventoryProducts} />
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
            {loading ? 'Saving the service..' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;

export const Edit = ({
  service,
  submitFn = () => {},
  closeModal = () => {},
  exported,
} = {}) => {
  const rawSizes = service?.sizes || [];
  const normalizedSizes = rawSizes.map((s) => {
    if (typeof s === 'object' && s !== null) {
      return { size: s.size || '', price: Number(s.price) || 0 };
    }
    return { size: String(s || ''), price: Number(service?.price) || 0 };
  });

  const hasMultiple =
    normalizedSizes.length > 1 ||
    (normalizedSizes.length === 1 &&
      normalizedSizes[0].size !== 'Standard' &&
      normalizedSizes[0].size !== '');

  const form = useForm({
    resolver: zodResolver(serviceEditSchema),
    defaultValues: {
      name: service?.name || '',
      description: service?.description || '',
      unit: service?.unit || '',
      price: service?.price || 0,
      isWorkOrder: service?.isWorkOrder ?? false,
      isCustomSize: service?.isCustomSize ?? false,
      hasMultipleSizes: hasMultiple,
      sizes: normalizedSizes,
      active: service?.active ?? true,
      materials:
        service?.materials?.map((m) => {
          const prodId =
            m.product && typeof m.product === 'object'
              ? m.product._id
                ? String(m.product._id)
                : String(m.product)
              : m.product
                ? String(m.product)
                : '';
          return {
            product: prodId,
            quantity: m.quantity,
          };
        }) || [],
    },
  });

  const { createPreset } = useLoader();
  const editModal = createPreset(exported.inventoryProducts);
  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);

  useClearError(form, clearError);

  const transform = (data) => {
    const payload = { ...data };
    if (payload.hasMultipleSizes) {
      const validSizes = (payload.sizes || [])
        .filter(
          (s) =>
            s &&
            (typeof s === 'string'
              ? s.trim() !== ''
              : s.size && String(s.size).trim() !== '')
        )
        .map((s) => {
          if (typeof s === 'string') {
            return { size: s.trim(), price: Number(payload.price) || 0 };
          }
          return {
            size: String(s.size).trim(),
            price: Number(s.price) || 0,
          };
        });
      payload.sizes = validSizes;
      if (validSizes.length > 0 && !payload.isCustomSize) {
        payload.price = validSizes[0].price;
      }
    } else if (payload.isCustomSize) {
      payload.sizes = [];
    } else {
      payload.sizes = [{ size: 'Standard', price: Number(payload.price) || 0 }];
    }
    delete payload.singleSizeName;
    return payload;
  };

  const onSubmit = useSubmit({
    run,
    form,
    transform,
    onSuccess: closeModal,
  });

  useEffect(() => {
    editModal();
  }, []);

  const inventoryProducts = useInventoryProductStore((s) => s.list);

  return (
    <>
      <DialogTitle>
        Edit Service
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Update details of {service?.name}
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <ServiceForm form={form} isEdit inventoryProducts={inventoryProducts} />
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
            {loading ? 'Saving the service..' : 'Save'}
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
      <DialogTitle>
        Are you sure? {id} {name}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            This will be stored as deleted, this service record can be retrieved by Admin.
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

export const View = ({ service, closeModal } = {}) => {
  const materials = service?.materials || [];

  return (
    <>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
          <span>{service?.name || 'Service'}</span>
          <Chip
            size="small"
            label={service?.active ? 'Active' : 'Inactive'}
            color={service?.active ? 'primary' : 'default'}
          />
          {service?.isWorkOrder && (
            <Chip size="small" label="Event Order" color="info" variant="outlined" />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {service?.code && (
            <Box component="span" sx={{ fontFamily: 'monospace', fontSize: '0.75rem', mr: 1 }}>
              {service.code}
            </Box>
          )}
          Created on{' '}
          {service?.createdAt ? new Date(service.createdAt).toLocaleDateString() : '—'}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Description
            </Typography>
            <Typography variant="body2">
              {service?.description?.trim() || 'No description provided.'}
            </Typography>
          </Box>

          <Divider />

          <Grid container spacing={2}>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Unit
              </Typography>
              <Typography variant="body2">{service?.unit || '—'}</Typography>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Price
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                {service?.price != null ? Number(service.price).toFixed(2) : '—'}
              </Typography>
            </Grid>
          </Grid>

          <Grid container spacing={2}>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Fixed Sizes
              </Typography>
              <Typography variant="body2">
                {service?.sizes && service.sizes.length > 0
                  ? service.sizes
                      .map((s) =>
                        typeof s === 'object' && s !== null ? `${s.size} (₹${s.price})` : s
                      )
                      .join(', ')
                  : 'None'}
              </Typography>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600}>
                Custom Dimensions
              </Typography>
              <Typography variant="body2">
                {service?.isCustomSize ? 'Allowed ✓' : 'Not Allowed'}
              </Typography>
            </Grid>
          </Grid>

          <Divider />

          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
              Materials
            </Typography>

            {materials.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No materials added.
              </Typography>
            ) : (
              <Stack spacing={1}>
                {materials.map((item, i) => (
                  <Box key={i}>
                    {i > 0 && <Divider sx={{ mb: 1 }} />}
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Typography variant="caption" sx={{ fontFamily: 'monospace' }}>
                        {item?.product?.product?.name ||
                          item?.product?.product?._id ||
                          item?.product?.product ||
                          '—'}
                      </Typography>

                      {Object.keys(item?.product?.variant ?? {}).length > 0 && (
                        <Stack direction="row" flexWrap="wrap" spacing={0.5} useFlexGap>
                          {Object.entries(item.product.variant).map(([key, value]) => (
                            <Chip
                              key={key}
                              size="small"
                              label={`${key}: ${String(value)}`}
                              sx={{ height: 20, fontSize: '0.625rem', textTransform: 'capitalize' }}
                            />
                          ))}
                        </Stack>
                      )}

                      <Typography variant="body2" color="text.secondary">
                        Qty: {item.quantity ?? '—'}
                      </Typography>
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

export const Erase = ({ id, submitFn, closeModal }) => (
  <>
    <DialogTitle>Are you sure?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        <strong>Note:</strong> This operation is Permenent Delete. All the data related to this
        service will be lost.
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
        <strong>Note:</strong> this operation is retrieve All the data related to this service will
        be back.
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
        {actionLabel} Service
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Confirm the status change for this Service.
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Paper variant="outlined" sx={{ p: 2 }}>
          {isDeactivating ? (
            <Stack spacing={0.5}>
              <Typography variant="body2">
                This will <Box component="strong" color="error.main">deactivate</Box> the Service.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                It will no longer be available for use until it is activated again.
              </Typography>
            </Stack>
          ) : (
            <Stack spacing={0.5}>
              <Typography variant="body2">
                This will <Box component="strong" color="primary.main">activate</Box> the Service.
              </Typography>
              <Typography variant="body2" color="text.secondary">
                The Service will become available again.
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
