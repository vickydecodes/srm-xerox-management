import { useEffect } from 'react';
import { Controller, useFieldArray, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Button,
  Card,
  CardActions,
  CardContent,
  CardHeader,
  Chip,
  Divider,
  FormHelperText,
  Grid,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import AccountBalanceWalletOutlinedIcon from '@mui/icons-material/AccountBalanceWalletOutlined';
import PaymentsOutlinedIcon from '@mui/icons-material/PaymentsOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import ShoppingBagOutlinedIcon from '@mui/icons-material/ShoppingBagOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import PercentIcon from '@mui/icons-material/Percent';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { notify as toast } from '@/core/contexts/toast.context';
import { useApi } from '@/core/contexts/api.context';
import {
  createBillSchema,
  defaultBillValues,
  PAYMENT_METHODS,
} from './bill.schema';

const formatVariant = (variant) => {
  if (!variant) return '';
  const entries =
    typeof variant.entries === 'function'
      ? [...variant.entries()]
      : Object.entries(variant);
  if (entries.length === 0) return '';
  return `${entries.map(([k, v]) => `${k}: ${v}`).join(', ')}`;
};

export function BillForm({
  inventoryProducts = [],
  services = [],
  onSubmit,
  loading = false,
  defaultValues,
  isEdit = false,
  orderContext = null,
}) {
  const { search } = useApi();
  const { BillingItemSearchCombobox, searchProducts } = search;
  const form = useForm({
    resolver: zodResolver(createBillSchema),
    defaultValues: defaultValues || defaultBillValues,
  });

  const { control, handleSubmit, watch, setValue, reset } = form;

  useEffect(() => {
    if (defaultValues) {
      reset(defaultValues);
    }
  }, [defaultValues, reset]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'items',
  });

  const items = watch('items') || [];
  const discount = watch('discount') || 0;
  const tax = watch('tax') || 0;
  const filteredPaymentMethods = defaultValues?.order
    ? PAYMENT_METHODS.filter((m) => m.value === 'credit')
    : PAYMENT_METHODS.filter((m) => m.value !== 'credit');
  const paymentMethod = watch('paymentMethod');
  const isCredit = paymentMethod === 'credit';

  const subtotal = items.reduce(
    (sum, row) => sum + (Number(row.quantity) || 0) * (Number(row.price) || 0),
    0
  );
  const total = Math.max(subtotal - discount + tax, 0);

  const handlePaymentMethodChange = (value) => {
    if (orderContext) return;
    setValue('paymentMethod', value, { shouldValidate: true });
    if (value === 'credit') {
      setValue('status', 'unpaid', { shouldValidate: true });
    } else {
      setValue('status', 'paid', { shouldValidate: true });
      setValue('branch', '', { shouldValidate: true });
      setValue('department', '', { shouldValidate: true });
    }
  };

  const getItemMaxQty = (row) => {
    if (!row) return undefined;
    if (row.type === 'InventoryProduct') {
      const ip = inventoryProducts.find((p) => String(p._id) === String(row.item));
      if (ip) return ip.quantity;
    } else if (row.type === 'Service') {
      const svc = services.find((s) => String(s._id) === String(row.item));
      if (Array.isArray(svc?.materials) && svc.materials.length > 0) {
        const limits = svc.materials
          .map((m) => {
            const mId =
              typeof m.product === 'object'
                ? m.product?._id || m.product?.id
                : m.product;
            const ip = inventoryProducts.find(
              (p) =>
                String(p._id) === String(mId) ||
                String(p.product?._id || p.product) === String(mId)
            );
            if (!ip) return undefined;
            const perUnit = Number(m.quantity) || 1;
            return Math.floor(ip.quantity / perUnit);
          })
          .filter((v) => v !== undefined);
        if (limits.length > 0) return Math.min(...limits);
      }
    }
    return row.maxStock !== undefined && row.maxStock !== null ? Number(row.maxStock) : undefined;
  };

  const submit = (data) => {
    const watchedItems = watch('items') || [];
    for (let idx = 0; idx < (data.items || []).length; idx++) {
      const item = data.items[idx];
      const limit = getItemMaxQty({
        ...item,
        maxStock: item.maxStock ?? watchedItems[idx]?.maxStock,
      });
      if (limit !== undefined && Number(item.quantity) > limit) {
        toast.error(
          `Insufficient stock for ${item.name || 'item'}. Available: ${limit}, Requested: ${item.quantity}`
        );
        return;
      }
    }
    onSubmit?.(data);
    reset(defaultBillValues);
  };

  const getPaymentIcon = (method) => {
    switch (method) {
      case 'upi':
        return <AccountBalanceWalletOutlinedIcon color="secondary" fontSize="small" />;
      case 'cash':
        return <PaymentsOutlinedIcon color="success" fontSize="small" />;
      case 'credit':
        return <CreditCardOutlinedIcon color="primary" fontSize="small" />;
      default:
        return null;
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit(submit)} sx={{ width: '100%' }}>
      <Grid container spacing={3} alignItems="flex-start">
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={3}>
            <Card>
              <CardHeader
                title={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <ShoppingBagOutlinedIcon color="primary" fontSize="small" />
                    <Typography variant="h6" fontWeight={700}>
                      Billing Items
                    </Typography>
                  </Stack>
                }
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              />
              <CardContent>
                <Stack spacing={2.5}>
                  {isCredit && orderContext && (
                    <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={600}
                        sx={{ textTransform: 'uppercase', display: 'block', mb: 1 }}
                      >
                        Associated Entity Information
                      </Typography>
                      <Grid container spacing={2}>
                        <Grid size={{ xs: 6 }}>
                          <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: 'block' }}>
                            Branch
                          </Typography>
                          <Typography variant="body2" fontWeight={500}>
                            {orderContext.branchName || '-'}
                          </Typography>
                        </Grid>
                        <Grid size={{ xs: 6 }}>
                          <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: 'block' }}>
                            Department
                          </Typography>
                          <Typography variant="body2" fontWeight={500}>
                            {orderContext.departmentName || '-'}
                          </Typography>
                        </Grid>
                      </Grid>
                    </Paper>
                  )}

                  {!isCredit && !orderContext && (
                    <Box>
                      <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                        Search and Add Products / Services
                      </Typography>
                      <BillingItemSearchCombobox
                        value=""
                        currentItemName=""
                        onSelect={(selectedItem) => {
                          const existingIndex = fields.findIndex(
                            (f) => String(f.item) === String(selectedItem._id)
                          );
                          if (existingIndex > -1) {
                            const currentQty = watch(`items.${existingIndex}.quantity`) || 1;
                            setValue(`items.${existingIndex}.quantity`, currentQty + 1, {
                              shouldValidate: true,
                            });
                          } else {
                            append({
                              type: selectedItem.type,
                              item: selectedItem._id,
                              name: selectedItem.name,
                              quantity: 1,
                              price: selectedItem.price,
                              variant: selectedItem.variant,
                              maxStock: selectedItem.quantity ?? undefined,
                            });
                          }
                        }}
                        placeholder="Search by product or service name..."
                        searchProducts={searchProducts}
                      />
                    </Box>
                  )}

                  {(form.formState.errors.items?.root?.message ||
                    form.formState.errors.items?.message) && (
                    <FormHelperText error>
                      {form.formState.errors.items.root?.message ||
                        form.formState.errors.items.message}
                    </FormHelperText>
                  )}

                  {fields.length > 0 && <Divider />}

                  {fields.map((field, index) => {
                    const currentType = watch(`items.${index}.type`) || 'InventoryProduct';
                    const currentItem = watch(`items.${index}.item`);
                    const currentVariant = watch(`items.${index}.variant`);
                    const maxQty = getItemMaxQty({
                      type: currentType,
                      item: currentItem,
                      maxStock: watch(`items.${index}.maxStock`),
                    });

                    return (
                      <Box key={field.id}>
                        {index > 0 && <Divider sx={{ mb: 2 }} />}
                        <Grid container spacing={1.5} alignItems="flex-start">
                          <Grid size={{ xs: 12, sm: 5.5 }}>
                            <Typography variant="body2" fontWeight={500} noWrap>
                              {watch(`items.${index}.name`)}
                            </Typography>
                            <Typography variant="caption" color="text.secondary" fontWeight={600}>
                              {currentType === 'InventoryProduct' ? (
                                <>
                                  Product {currentVariant && `• ${formatVariant(currentVariant)}`}
                                </>
                              ) : (
                                <>
                                  Service
                                  {watch(`items.${index}.size`) &&
                                    ` • ${
                                      watch(`items.${index}.size`) === 'Custom' &&
                                      watch(`items.${index}.customSize`)
                                        ? watch(`items.${index}.customSize`)
                                        : watch(`items.${index}.size`)
                                    }`}
                                </>
                              )}
                            </Typography>
                          </Grid>

                          <Grid size={{ xs: 5, sm: 2.5 }}>
                            <Controller
                              control={control}
                              name={`items.${index}.quantity`}
                              render={({ field: qtyField, fieldState }) => (
                                <Box>
                                  <TextField
                                    {...qtyField}
                                    fullWidth
                                    size="small"
                                    type="number"
                                    label="Quantity"
                                    slotProps={{ htmlInput: { min: 1, max: maxQty } }}
                                    onChange={(e) => qtyField.onChange(Number(e.target.value))}
                                    error={Boolean(fieldState.error)}
                                    helperText={fieldState.error?.message}
                                  />
                                  {maxQty !== undefined && (
                                    <Chip
                                      size="small"
                                      label={`Stock: ${maxQty}`}
                                      sx={{ mt: 0.75, height: 20, fontSize: '0.6875rem' }}
                                    />
                                  )}
                                  {maxQty !== undefined && Number(qtyField.value) > maxQty && (
                                    <FormHelperText error>
                                      Exceeds available stock ({maxQty})
                                    </FormHelperText>
                                  )}
                                </Box>
                              )}
                            />
                          </Grid>

                          <Grid size={{ xs: 5, sm: 3 }}>
                            <Controller
                              control={control}
                              name={`items.${index}.price`}
                              render={({ field: priceField, fieldState }) => (
                                <TextField
                                  {...priceField}
                                  fullWidth
                                  size="small"
                                  type="number"
                                  label="Price"
                                  disabled={Boolean(orderContext)}
                                  slotProps={{
                                    htmlInput: { min: 0, step: '0.01' },
                                    input: {
                                      startAdornment: (
                                        <InputAdornment position="start">₹</InputAdornment>
                                      ),
                                    },
                                  }}
                                  onChange={(e) => priceField.onChange(Number(e.target.value))}
                                  error={Boolean(fieldState.error)}
                                  helperText={fieldState.error?.message}
                                />
                              )}
                            />
                          </Grid>

                          <Grid size={{ xs: 2, sm: 1 }}>
                            <IconButton
                              type="button"
                              color="error"
                              onClick={() => remove(index)}
                              aria-label="Remove item"
                            >
                              <DeleteOutlineOutlinedIcon fontSize="small" />
                            </IconButton>
                          </Grid>
                        </Grid>
                      </Box>
                    );
                  })}
                </Stack>
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title={
                  <Stack direction="row" alignItems="center" spacing={1}>
                    <AccountBalanceWalletOutlinedIcon color="primary" fontSize="small" />
                    <Typography variant="h6" fontWeight={700}>
                      Payment Method
                    </Typography>
                  </Stack>
                }
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              />
              <CardContent>
                <Stack spacing={2.5}>
                  <Controller
                    control={control}
                    name="paymentMethod"
                    render={({ field, fieldState }) => (
                      <Box>
                        <Grid container spacing={2}>
                          {filteredPaymentMethods.map((method) => {
                            const selected = field.value === method.value;
                            return (
                              <Grid key={method.value} size={{ xs: 4 }}>
                                <Paper
                                  variant="outlined"
                                  onClick={() => handlePaymentMethodChange(method.value)}
                                  sx={{
                                    p: 2,
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 1,
                                    cursor: orderContext ? 'default' : 'pointer',
                                    borderWidth: 2,
                                    borderColor: selected ? 'primary.main' : 'divider',
                                    bgcolor: selected ? 'action.selected' : 'background.paper',
                                  }}
                                >
                                  {getPaymentIcon(method.value)}
                                  <Typography variant="body2" fontWeight={600}>
                                    {method.label}
                                  </Typography>
                                </Paper>
                              </Grid>
                            );
                          })}
                        </Grid>
                        {fieldState.error?.message && (
                          <FormHelperText error>{fieldState.error.message}</FormHelperText>
                        )}
                      </Box>
                    )}
                  />

                  {!isCredit && !orderContext && (
                    <Controller
                      control={control}
                      name="status"
                      render={({ field }) => (
                        <Paper variant="outlined" sx={{ p: 2 }}>
                          <Stack direction="row" alignItems="center" justifyContent="space-between">
                            <Box>
                              <Typography variant="body2" fontWeight={600}>
                                Payment Status
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                Toggle between Paid and Unpaid status
                              </Typography>
                            </Box>
                            <Stack direction="row" alignItems="center" spacing={1}>
                              <Chip
                                size="small"
                                label={field.value?.toUpperCase()}
                                color={field.value === 'paid' ? 'success' : 'warning'}
                                variant="outlined"
                              />
                              <Switch
                                checked={field.value === 'paid'}
                                onChange={(e) =>
                                  field.onChange(e.target.checked ? 'paid' : 'unpaid')
                                }
                              />
                            </Stack>
                          </Stack>
                        </Paper>
                      )}
                    />
                  )}
                </Stack>
              </CardContent>
            </Card>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }} sx={{ position: { lg: 'sticky' }, top: { lg: 24 } }}>
          <Card sx={{ borderColor: 'primary.light' }}>
            <CardHeader
              title={
                <Stack direction="row" alignItems="center" spacing={1}>
                  <ReceiptLongOutlinedIcon color="primary" fontSize="small" />
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                    Invoice Summary
                  </Typography>
                </Stack>
              }
              sx={{ borderBottom: 1, borderColor: 'divider', bgcolor: 'action.hover' }}
            />
            <CardContent>
              <Stack spacing={2.5}>
                <Controller
                  control={control}
                  name="discount"
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      fullWidth
                      size="small"
                      type="number"
                      label="Discount Amount"
                      slotProps={{
                        htmlInput: { min: 0, step: '0.01' },
                        input: {
                          startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                          endAdornment: (
                            <InputAdornment position="end">
                              <PercentIcon fontSize="small" color="action" />
                            </InputAdornment>
                          ),
                        },
                      }}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />

                <Controller
                  control={control}
                  name="tax"
                  render={({ field, fieldState }) => (
                    <TextField
                      {...field}
                      fullWidth
                      size="small"
                      type="number"
                      label="Tax Amount"
                      slotProps={{
                        htmlInput: { min: 0, step: '0.01' },
                        input: {
                          startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                          endAdornment: (
                            <InputAdornment position="end">
                              <PercentIcon fontSize="small" color="action" />
                            </InputAdornment>
                          ),
                        },
                      }}
                      onChange={(e) => field.onChange(Number(e.target.value))}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />

                <Divider />

                <Stack spacing={1}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Subtotal
                    </Typography>
                    <Typography variant="body2" fontWeight={500}>
                      ₹{subtotal.toFixed(2)}
                    </Typography>
                  </Stack>
                  {discount > 0 && (
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="success.main">
                        Discount
                      </Typography>
                      <Typography variant="body2" color="success.main" fontWeight={500}>
                        - ₹{discount.toFixed(2)}
                      </Typography>
                    </Stack>
                  )}
                  {tax > 0 && (
                    <Stack direction="row" justifyContent="space-between">
                      <Typography variant="body2" color="warning.main">
                        Tax
                      </Typography>
                      <Typography variant="body2" color="warning.main" fontWeight={500}>
                        + ₹{tax.toFixed(2)}
                      </Typography>
                    </Stack>
                  )}
                  <Divider />
                  <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                    <Typography variant="body2" fontWeight={700}>
                      Total Amount
                    </Typography>
                    <Typography variant="h5" fontWeight={800} color="primary.main">
                      ₹{total.toFixed(2)}
                    </Typography>
                  </Stack>
                </Stack>
              </Stack>
            </CardContent>
            <CardActions sx={{ p: 2, borderTop: 1, borderColor: 'divider' }}>
              <Button type="submit" variant="contained" fullWidth size="large" disabled={loading}>
                {loading
                  ? isEdit
                    ? 'Updating Invoice...'
                    : 'Creating Invoice...'
                  : isEdit
                    ? 'Update Invoice'
                    : 'Generate Invoice'}
              </Button>
            </CardActions>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
}
