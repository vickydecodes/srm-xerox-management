import { useState } from 'react';
import {
  Button,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { inventoryProductSchema } from './inventory-product.schema';
import { InventoryProductForm } from './inventory-product.form';

export const Create = ({ submitFn, closeModal }) => {
  const form = useForm({
    resolver: zodResolver(inventoryProductSchema),
    defaultValues: {
      product: '',
      variant: null,
      quantity: 1,
      price: 0,
      active: true,
    },
    mode: 'onSubmit',
  });

  const [selectedProduct, setSelectedProduct] = useState(null);
  const { run, loading, ErrorAlert, clearError } = useAsync((data) => submitFn(data));

  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>
        Add Product to Inventory
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Select a product, pick a variant combination, and set the price &amp; quantity
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <InventoryProductForm
              form={form}
              selectedProduct={selectedProduct}
              onProductSelect={setSelectedProduct}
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
            {loading ? 'Adding product...' : 'Add Product'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;

export const Edit = ({
  inventoryProduct,
  submitFn = () => {},
  closeModal = () => {},
} = {}) => {
  const productId =
    inventoryProduct?.product?._id ??
    inventoryProduct?.product?.id ??
    (typeof inventoryProduct?.product === 'string' ? inventoryProduct?.product : '');

  const variantId =
    typeof inventoryProduct?.variant === 'object' && inventoryProduct?.variant !== null
      ? inventoryProduct?.variant?.sku ||
        inventoryProduct?.variant?.id ||
        inventoryProduct?.variant?._id ||
        null
      : inventoryProduct?.variant || null;

  const initialProduct =
    typeof inventoryProduct?.product === 'object' ? inventoryProduct?.product : null;

  const form = useForm({
    resolver: zodResolver(inventoryProductSchema),
    defaultValues: {
      product: productId,
      variant: variantId,
      quantity: inventoryProduct?.quantity ?? 0,
      price: inventoryProduct?.price ?? 0,
      active: inventoryProduct?.active ?? true,
    },
  });

  const [selectedProduct, setSelectedProduct] = useState(initialProduct);
  const { run, loading, ErrorAlert, clearError } = useAsync((data) => submitFn(data));

  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    transform: (data) => ({
      ...data,
      product: productId,
      variant: variantId,
    }),
    onSuccess: closeModal,
  });

  return (
    <>
      <DialogTitle>
        Edit Inventory Product
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Update details of {selectedProduct?.name || inventoryProduct?.product?.name || 'this item'}
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <InventoryProductForm
              form={form}
              selectedProduct={selectedProduct}
              onProductSelect={setSelectedProduct}
              inventoryProduct={inventoryProduct}
              isEdit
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

export const Delete = ({ id, name, closeModal = () => {}, onConfirm = () => {} }) => (
  <>
    <DialogTitle>Are you sure you want to delete {name}?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        This will be stored as deleted, this inventory product record can be retrieved by Admin.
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
        <strong>Note:</strong> This operation is Permenent Delete. All the data related to this
        inventory product will be lost.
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
        <strong>Note:</strong> this operation is retrieve All the data related to this inventory
        product will be back.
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

export const ActiveStatus = ({ id, status, submitFn, closeModal, loading = false }) => {
  const actionLabel = status ? 'Deactivate' : 'Activate';

  const onConfirm = async () => {
    await submitFn(id, {
      active: !status,
    });
    closeModal();
  };

  return (
    <>
      <DialogTitle>{actionLabel} Inventory Product</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {status ? (
            <>
              This will <strong>deactivate</strong> the inventory product.
              <br />
              It will no longer be available for billing.
            </>
          ) : (
            <>
              This will <strong>activate</strong> the inventory product.
              <br />
              It will become available for billing again.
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
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
        >
          {loading ? 'Updating...' : actionLabel}
        </Button>
      </DialogActions>
    </>
  );
};
ActiveStatus.isMui = true;
