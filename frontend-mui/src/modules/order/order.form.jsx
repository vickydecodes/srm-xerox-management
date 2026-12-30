import { useEffect, useMemo, useState } from 'react';
import { Controller, useFieldArray, useWatch } from 'react-hook-form';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Chip,
  Divider,
  FormControl,
  FormHelperText,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import LockOutlinedIcon from '@mui/icons-material/LockOutlined';
import AttachFileOutlinedIcon from '@mui/icons-material/AttachFileOutlined';
import AddIcon from '@mui/icons-material/Add';
import { useAuth } from '@/core/contexts/auth.context';
import { notify as toast } from '@/core/contexts/toast.context';
import { isAllowedAttachmentFile } from '@/core/utils/safeurl.util';
import { MuiDatePicker } from '@/components/common/MuiDatePicker';

const formatVariant = (variant) => {
  if (!variant) return '';
  const entries =
    typeof variant.entries === 'function'
      ? [...variant.entries()]
      : Object.entries(variant);
  if (entries.length === 0) return '';
  return entries.map(([k, v]) => `${k}: ${v}`).join(', ');
};

const buildItemRow = (selectedItem) => {
  const rawSizes = selectedItem.sizes || selectedItem.details?.sizes || [];
  const itemIsCustom = Boolean(
    selectedItem.isCustomSize ?? selectedItem.details?.isCustomSize ?? false
  );

  let itemSizes = Array.isArray(rawSizes) ? [...rawSizes] : [];
  if (itemIsCustom && itemSizes.length > 0) {
    itemSizes = itemSizes.filter((s) =>
      typeof s === 'object' ? s.size !== 'Standard' : s !== 'Standard'
    );
  }

  const hasSizes = itemSizes.length > 0 || itemIsCustom;
  const firstSize = itemSizes.length > 0 ? itemSizes[0] : null;
  const initialSize = firstSize
    ? typeof firstSize === 'object'
      ? firstSize.size
      : firstSize
    : itemIsCustom
      ? 'Custom'
      : '';

  let initialPrice = Number(selectedItem.price) || 0;
  if (
    firstSize &&
    typeof firstSize === 'object' &&
    firstSize.price !== undefined &&
    firstSize.price !== null &&
    Number(firstSize.price) > 0
  ) {
    initialPrice = Number(firstSize.price) || 0;
  } else if (initialSize === 'Custom') {
    initialPrice = 0;
  }

  const dimMatch =
    typeof initialSize === 'string'
      ? initialSize.match(/^(\d+(?:\.\d+)?)\s*[xX*×]\s*(\d+(?:\.\d+)?)$/)
      : null;
  const initialWidth = dimMatch ? Number(dimMatch[2]) : '';
  const initialHeight = dimMatch ? Number(dimMatch[1]) : '';
  const initialUnit =
    selectedItem.unit === 'inch' || selectedItem.details?.unit === 'inch'
      ? 'inch'
      : 'ft';
  const initialCustomSize = dimMatch
    ? `${dimMatch[1]}×${dimMatch[2]} ${initialUnit}`
    : '';

  return {
    type: selectedItem.type,
    item: selectedItem._id,
    name: selectedItem.name,
    quantity: 1,
    price: initialPrice,
    variant: selectedItem.variant,
    size: initialSize,
    customSize: initialCustomSize,
    customWidth: initialWidth,
    customHeight: initialHeight,
    customUnit: initialUnit,
    customRate:
      Number(selectedItem.price) ||
      (firstSize && typeof firstSize === 'object' && Number(firstSize.price)) ||
      0,
    sizes: itemSizes,
    hasSizes: Boolean(hasSizes),
    isCustomSize: itemIsCustom,
    isWorkOrder: Boolean(
      selectedItem.isWorkOrder === true ||
        selectedItem.isWorkOrder === 'true' ||
        selectedItem.details?.isWorkOrder === true ||
        selectedItem.details?.isWorkOrder === 'true'
    ),
    customPriceAdded: false,
    attachment: null,
    attachmentFile: null,
  };
};

export default function OrderForm({ form, searchProducts }) {
  useAuth();
  const [availableItems, setAvailableItems] = useState([]);
  const [selectedItemId, setSelectedItemId] = useState('');
  const [itemsLoading, setItemsLoading] = useState(false);
  const [itemsError, setItemsError] = useState('');

  const {
    fields: itemFields,
    append: appendItem,
    remove: removeItem,
  } = useFieldArray({
    control: form.control,
    name: 'items',
  });

  const orderType = useWatch({ control: form.control, name: 'orderType' });
  const eventDate = useWatch({ control: form.control, name: 'eventDate' });
  const fundingMethod = useWatch({
    control: form.control,
    name: 'fundingMethod',
  });
  const items = useWatch({ control: form.control, name: 'items' }) || [];
  const selfSupports =
    useWatch({ control: form.control, name: 'self_supports' }) || [];
  const managementAmount =
    useWatch({ control: form.control, name: 'managementAmount' }) || 0;

  const minEventDateString = new Date(Date.now() + 72 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);
  const isLocked = Boolean(eventDate && eventDate < minEventDateString);

  const totalCost = items.reduce(
    (sum, i) => sum + (Number(i?.quantity) || 0) * (Number(i?.price) || 0),
    0
  );
  const totalSelfSupport = selfSupports.reduce(
    (sum, s) => sum + (Number(s?.amount) || 0),
    0
  );
  const totalAvailable =
    fundingMethod === 'management'
      ? Number(managementAmount || 0)
      : fundingMethod === 'self_support'
        ? totalSelfSupport
        : 0;
  const overBudget = totalCost > totalAvailable;

  useEffect(() => {
    let active = true;
    setSelectedItemId('');
    setAvailableItems([]);
    setItemsError('');

    if (!searchProducts) {
      setItemsError('Product and service list is unavailable.');
      setItemsLoading(false);
      return () => {
        active = false;
      };
    }

    const loadItems = async () => {
      setItemsLoading(true);
      try {
        const results = await searchProducts('', { orderType });
        if (!Array.isArray(results)) {
          throw new Error('Product and service search returned invalid results.');
        }
        const filteredItems = results.filter((item) => {
          const isWorkOrder =
            item.isWorkOrder === true ||
            item.isWorkOrder === 'true' ||
            item.details?.isWorkOrder === true ||
            item.details?.isWorkOrder === 'true';

          if (orderType === 'WORK_ORDER') {
            return item.type === 'Service' && isWorkOrder;
          }
          return !isWorkOrder;
        });

        if (active) setAvailableItems(filteredItems);
      } catch {
        if (active) {
          setItemsError('Unable to load products and services. Please try again.');
        }
      } finally {
        if (active) setItemsLoading(false);
      }
    };

    loadItems();
    return () => {
      active = false;
    };
  }, [orderType, searchProducts]);

  const displayedAvailableItems = useMemo(() => {
    if (orderType === 'WORK_ORDER') {
      return availableItems.filter((item) => {
        const isWO =
          item.isWorkOrder === true ||
          item.isWorkOrder === 'true' ||
          item.details?.isWorkOrder === true ||
          item.details?.isWorkOrder === 'true';
        return item.type === 'Service' && isWO;
      });
    }
    return availableItems.filter((item) => {
      const isWO =
        item.isWorkOrder === true ||
        item.isWorkOrder === 'true' ||
        item.details?.isWorkOrder === true ||
        item.details?.isWorkOrder === 'true';
      return !isWO;
    });
  }, [availableItems, orderType]);

  useEffect(() => {
    setSelectedItemId('');
    if (orderType === 'WORK_ORDER') {
      const currentItems = form.getValues('items') || [];
      const workOrderServicesOnly = currentItems.filter((i) => {
        if (i.type && i.type !== 'Service') return false;
        if (i.isWorkOrder === true) return true;
        if (i.isWorkOrder === false) return false;
        if (availableItems.length > 0) {
          const itemId = i.item || i.product || i.id;
          const match = availableItems.find(
            (a) => String(a._id) === String(itemId) || a.name === i.name
          );
          if (match) {
            const matchIsWorkOrder =
              match.isWorkOrder === true ||
              match.isWorkOrder === 'true' ||
              match.details?.isWorkOrder === true ||
              match.details?.isWorkOrder === 'true';
            return match.type === 'Service' && matchIsWorkOrder;
          }
          return false;
        }
        return i.type === 'Service';
      });
      if (workOrderServicesOnly.length !== currentItems.length) {
        form.setValue('items', workOrderServicesOnly, { shouldValidate: true });
      }
    } else if (orderType === 'XEROX_ORDER') {
      const currentItems = form.getValues('items') || [];
      const nonWorkOrderItems = currentItems.filter((i) => {
        if (i.isWorkOrder === true) return false;
        if (availableItems.length > 0) {
          const itemId = i.item || i.product || i.id;
          const match = availableItems.find(
            (a) => String(a._id) === String(itemId) || a.name === i.name
          );
          if (match) {
            const matchIsWorkOrder =
              match.isWorkOrder === true ||
              match.isWorkOrder === 'true' ||
              match.details?.isWorkOrder === true ||
              match.details?.isWorkOrder === 'true';
            return !matchIsWorkOrder;
          }
        }
        return true;
      });
      if (nonWorkOrderItems.length !== currentItems.length) {
        form.setValue('items', nonWorkOrderItems, { shouldValidate: true });
      }
    }
  }, [orderType, availableItems, form]);

  const handleSelectItem = (selectedItem) => {
    const isWorkOrder =
      selectedItem.isWorkOrder === true ||
      selectedItem.isWorkOrder === 'true' ||
      selectedItem.details?.isWorkOrder === true ||
      selectedItem.details?.isWorkOrder === 'true';

    if (
      orderType === 'WORK_ORDER' &&
      (selectedItem.type !== 'Service' || !isWorkOrder)
    ) {
      return;
    }

    if (orderType !== 'WORK_ORDER' && isWorkOrder) {
      return;
    }

    appendItem(buildItemRow(selectedItem));
  };

  const handleAddAnother = (index) => {
    const row = form.getValues(`items.${index}`);
    if (!row) return;

    if (orderType === 'WORK_ORDER') {
      const isWO = row.type === 'Service' && row.isWorkOrder !== false;
      if (!isWO) return;
    }

    const itemId = row.item || row.product || row.id;
    const source = displayedAvailableItems.find(
      (a) => String(a._id) === String(itemId) || a.name === row.name
    );

    if (source) {
      appendItem(buildItemRow(source));
      return;
    }

    const isCustomRow = row.size === 'Custom';
    appendItem({
      ...row,
      quantity: 1,
      price: isCustomRow ? 0 : row.price,
      size:
        row.sizes && row.sizes.length > 0
          ? typeof row.sizes[0] === 'object'
            ? row.sizes[0].size
            : row.sizes[0]
          : row.isCustomSize
            ? 'Custom'
            : '',
      customSize: '',
      customWidth: '',
      customHeight: '',
      customPriceAdded: false,
      attachment: null,
      attachmentFile: null,
      isWorkOrder: Boolean(
        row.isWorkOrder === true ||
          row.isWorkOrder === 'true' ||
          row.details?.isWorkOrder === true
      ),
    });
  };

  const recalcCustomPrice = (index, width, height, unit = 'ft', rate) => {
    const w = Number(width) || 0;
    const h = Number(height) || 0;
    const r = Number(rate) || 0;
    const isInch = unit === 'inch' || unit === 'in';

    if (w > 0 && h > 0) {
      const sqft = isInch
        ? Math.round(((w * h) / 144) * 100) / 100
        : Math.round(w * h * 100) / 100;
      const calculatedPrice = r > 0 ? Math.round(sqft * r * 100) / 100 : 0;
      const label = `${h}×${w} ${unit}${sqft > 0 ? ` (${sqft} sq.ft)` : ''}`;

      if (calculatedPrice > 0) {
        form.setValue(`items.${index}.price`, calculatedPrice, {
          shouldValidate: true,
        });
      }
      form.setValue(`items.${index}.customSize`, label, { shouldValidate: true });
      form.setValue(`items.${index}.customWidth`, width, { shouldValidate: true });
      form.setValue(`items.${index}.customHeight`, height, { shouldValidate: true });
      form.setValue(`items.${index}.customUnit`, unit, { shouldValidate: true });
      form.setValue(`items.${index}.customPriceAdded`, true, { shouldValidate: true });
    } else {
      const label = w > 0 && h > 0 ? `${h}×${w} ${unit}` : '';
      form.setValue(`items.${index}.customSize`, label);
    }
  };

  return (
    <Stack spacing={2.5}>
      {isLocked && (
        <Alert severity="error" icon={<LockOutlinedIcon fontSize="small" />}>
          <AlertTitle>Order Form Locked</AlertTitle>
          Order form must be submitted at least 72 hours before the event date (earliest allowed
          event date is {minEventDateString}).
        </Alert>
      )}

      <Controller
        control={form.control}
        name="orderType"
        render={({ field, fieldState }) => (
          <FormControl fullWidth size="small" required error={Boolean(fieldState.error)}>
            <InputLabel id="order-type-label">Type of Order</InputLabel>
            <Select
              labelId="order-type-label"
              id="order-type"
              label="Type of Order"
              value={field.value ? String(field.value) : ''}
              onChange={(e) => field.onChange(e.target.value)}
            >
              <MenuItem value="WORK_ORDER">Work Order</MenuItem>
              <MenuItem value="XEROX_ORDER">Xerox order</MenuItem>
            </Select>
            {fieldState.error?.message && (
              <FormHelperText>{fieldState.error.message}</FormHelperText>
            )}
          </FormControl>
        )}
      />

      <Controller
        control={form.control}
        name="eventName"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            required
            label="Event Name"
            placeholder="Name of the event"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="eventDate"
        render={({ field, fieldState }) => (
          <MuiDatePicker
            id="event-date"
            label="Event Date *"
            minDate={minEventDateString}
            placeholder="Select event date"
            value={field.value}
            onChange={field.onChange}
            error={Boolean(fieldState.error)}
            helperText={
              fieldState.error?.message ||
              'Must be submitted at least 72 hrs in advance'
            }
          />
        )}
      />

      <Controller
        control={form.control}
        name="approvedReferralNumber"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            required
            label="Approved Referral Number"
            placeholder="Enter approved referral number"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="approvedDate"
        render={({ field, fieldState }) => (
          <MuiDatePicker
            id="approved-date"
            label="Approved Date *"
            placeholder="Select approved date"
            value={field.value}
            onChange={field.onChange}
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="purpose"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            required
            multiline
            minRows={2}
            label="Purpose"
            placeholder="Reason for this order"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="attachmentEmail"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            required
            type="email"
            label="Enter your Email"
            placeholder="Email address from which you sent the Design File"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Paper variant="outlined" sx={{ p: 2 }}>
        <Stack spacing={2}>
          <Typography variant="subtitle1" fontWeight={600}>
            Items{' '}
            <Box component="span" color="error.main">
              *
            </Box>
          </Typography>

          {itemFields.length === 0 && (
            <Paper variant="outlined" sx={{ p: 2.5, borderStyle: 'dashed', textAlign: 'center' }}>
              <Typography variant="body2" color="text.secondary">
                No items added yet. Select a product or service below and click &quot;Add item&quot;.
              </Typography>
            </Paper>
          )}

          {itemFields.map((fieldItem, index) => {
            const currentType = items[index]?.type || 'InventoryProduct';
            const currentVariant = items[index]?.variant;
            const qty = Number(items[index]?.quantity) || 0;
            const price = Number(items[index]?.price) || 0;

            return (
              <Box key={fieldItem.id}>
                {index > 0 && <Divider sx={{ mb: 2 }} />}
                <Grid container spacing={1.5} alignItems="flex-start">
                  <Grid size={{ xs: 12, sm: orderType === 'WORK_ORDER' ? 4 : 6 }}>
                    <Stack spacing={0.5}>
                      <Typography variant="body2" fontWeight={600} noWrap>
                        {items[index]?.name}
                      </Typography>
                      <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          {currentType === 'InventoryProduct' ? (
                            <>
                              Product
                              {currentVariant && ` • ${formatVariant(currentVariant)}`}
                            </>
                          ) : (
                            'Service'
                          )}
                        </Typography>
                        {currentType === 'Service' &&
                          (items[index]?.isWorkOrder || orderType === 'WORK_ORDER') && (
                            <Chip size="small" label="Work Order" color="info" variant="outlined" />
                          )}
                      </Stack>

                      {((items[index]?.sizes && items[index]?.sizes.length > 0) ||
                        Boolean(items[index]?.isCustomSize)) && (
                        <Stack spacing={1} sx={{ mt: 1, maxWidth: 260 }}>
                          <Controller
                            control={form.control}
                            name={`items.${index}.size`}
                            render={({ field }) => (
                              <FormControl fullWidth size="small">
                                <InputLabel id={`size-label-${index}`}>Size / Dimensions</InputLabel>
                                <Select
                                  labelId={`size-label-${index}`}
                                  label="Size / Dimensions"
                                  value={field.value ? String(field.value) : ''}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    field.onChange(val);
                                    if (val !== 'Custom') {
                                      const dimMatch =
                                        typeof val === 'string'
                                          ? val.match(/^(\d+(?:\.\d+)?)\s*[xX*×]\s*(\d+(?:\.\d+)?)$/)
                                          : null;
                                      if (dimMatch) {
                                        const d1 = Number(dimMatch[1]);
                                        const d2 = Number(dimMatch[2]);
                                        const u = items[index]?.customUnit || 'ft';
                                        const sqft = Math.round(d1 * d2 * 100) / 100;
                                        form.setValue(`items.${index}.customWidth`, d2, { shouldValidate: true });
                                        form.setValue(`items.${index}.customHeight`, d1, { shouldValidate: true });
                                        form.setValue(
                                          `items.${index}.customSize`,
                                          `${d1}×${d2} ${u}${sqft > 0 ? ` (${sqft} sq.ft)` : ''}`,
                                          { shouldValidate: true }
                                        );
                                      } else {
                                        form.setValue(`items.${index}.customSize`, '');
                                        form.setValue(`items.${index}.customWidth`, '');
                                        form.setValue(`items.${index}.customHeight`, '');
                                      }
                                      form.setValue(`items.${index}.customPriceAdded`, false);
                                      const allSizes = items[index]?.sizes || [];
                                      const matchedSize = allSizes.find((sz) =>
                                        typeof sz === 'object' ? sz.size === val : sz === val
                                      );
                                      if (
                                        matchedSize &&
                                        typeof matchedSize === 'object' &&
                                        matchedSize.price !== undefined &&
                                        matchedSize.price !== null &&
                                        Number(matchedSize.price) > 0
                                      ) {
                                        form.setValue(
                                          `items.${index}.price`,
                                          Number(matchedSize.price) || 0,
                                          { shouldValidate: true }
                                        );
                                      } else if (items[index]?.customRate) {
                                        form.setValue(
                                          `items.${index}.price`,
                                          Number(items[index]?.customRate) || 0,
                                          { shouldValidate: true }
                                        );
                                      }
                                    } else {
                                      const w = items[index]?.customWidth;
                                      const h = items[index]?.customHeight;
                                      const u = items[index]?.customUnit || 'ft';
                                      const currentRate = items[index]?.customRate;
                                      const r =
                                        currentRate !== undefined && currentRate !== ''
                                          ? Number(currentRate)
                                          : Number(items[index]?.price) || 0;
                                      if (currentRate === undefined || currentRate === '') {
                                        form.setValue(`items.${index}.customRate`, r);
                                      }
                                      recalcCustomPrice(index, w, h, u, r);
                                    }
                                  }}
                                >
                                  {items[index]?.sizes?.map((sz) => {
                                    const szPrice = typeof sz === 'object' ? sz.price : undefined;
                                    const szLabel =
                                      typeof sz === 'object'
                                        ? szPrice !== undefined &&
                                          szPrice !== null &&
                                          Number(szPrice) > 0
                                          ? `${sz.size} (₹${szPrice})`
                                          : sz.size
                                        : sz;
                                    const szVal = typeof sz === 'object' ? sz.size : sz;
                                    return (
                                      <MenuItem key={szVal} value={szVal}>
                                        {szLabel}
                                      </MenuItem>
                                    );
                                  })}
                                  {Boolean(items[index]?.isCustomSize) && (
                                    <MenuItem value="Custom">Custom (Enter Dimensions)</MenuItem>
                                  )}
                                </Select>
                              </FormControl>
                            )}
                          />

                          {Boolean(items[index]?.isCustomSize) &&
                            items[index]?.size === 'Custom' && (
                              <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
                                <Stack spacing={1}>
                                  <Stack direction="row" alignItems="center" justifyContent="space-between">
                                    <Typography variant="caption" fontWeight={600} color="text.secondary">
                                      Dimensions &amp; Sq.Ft
                                    </Typography>
                                    <Select
                                      size="small"
                                      value={items[index]?.customUnit || 'ft'}
                                      onChange={(e) => {
                                        const newUnit = e.target.value;
                                        form.setValue(`items.${index}.customUnit`, newUnit);
                                        recalcCustomPrice(
                                          index,
                                          items[index]?.customWidth,
                                          items[index]?.customHeight,
                                          newUnit,
                                          items[index]?.customRate
                                        );
                                      }}
                                    >
                                      <MenuItem value="ft">Feet (ft)</MenuItem>
                                      <MenuItem value="inch">Inches (in)</MenuItem>
                                    </Select>
                                  </Stack>

                                  <Stack direction="row" alignItems="center" spacing={1}>
                                    <TextField
                                      size="small"
                                      type="number"
                                      placeholder="Length"
                                      slotProps={{ htmlInput: { min: 0.1, step: 0.1 } }}
                                      value={items[index]?.customHeight ?? ''}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        form.setValue(`items.${index}.customHeight`, val);
                                        recalcCustomPrice(
                                          index,
                                          items[index]?.customWidth,
                                          val,
                                          items[index]?.customUnit || 'ft',
                                          items[index]?.customRate
                                        );
                                      }}
                                    />
                                    <Typography fontWeight={700}>×</Typography>
                                    <TextField
                                      size="small"
                                      type="number"
                                      placeholder="Width"
                                      slotProps={{ htmlInput: { min: 0.1, step: 0.1 } }}
                                      value={items[index]?.customWidth ?? ''}
                                      onFocus={(e) => e.target.select()}
                                      onChange={(e) => {
                                        const val = e.target.value;
                                        form.setValue(`items.${index}.customWidth`, val);
                                        recalcCustomPrice(
                                          index,
                                          val,
                                          items[index]?.customHeight,
                                          items[index]?.customUnit || 'ft',
                                          items[index]?.customRate
                                        );
                                      }}
                                    />
                                  </Stack>

                                  {(() => {
                                    const w = Number(items[index]?.customWidth) || 0;
                                    const h = Number(items[index]?.customHeight) || 0;
                                    const u = items[index]?.customUnit || 'ft';
                                    const r = Number(items[index]?.customRate) || 0;
                                    if (w > 0 && h > 0) {
                                      const sqft =
                                        u === 'inch'
                                          ? Math.round(((w * h) / 144) * 100) / 100
                                          : Math.round(w * h * 100) / 100;
                                      return (
                                        <Paper variant="outlined" sx={{ px: 1, py: 0.5 }}>
                                          <Stack direction="row" justifyContent="space-between">
                                            <Typography variant="caption" color="primary.main" fontWeight={600}>
                                              {sqft} sq.ft
                                            </Typography>
                                            <Typography variant="caption" color="primary.main">
                                              {r > 0 ? `@ ₹${r}/sq.ft = ₹${(sqft * r).toFixed(2)}` : 'Custom size set'}
                                            </Typography>
                                          </Stack>
                                        </Paper>
                                      );
                                    }
                                    return (
                                      <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                                        Enter length &amp; width to calculate sq.ft &amp; price
                                      </Typography>
                                    );
                                  })()}
                                </Stack>
                              </Paper>
                            )}
                        </Stack>
                      )}

                      <Box>
                        <Button
                          type="button"
                          variant="text"
                          size="small"
                          startIcon={<AddIcon fontSize="small" />}
                          onClick={() => handleAddAnother(index)}
                          sx={{ px: 0, textTransform: 'none' }}
                        >
                          Add another {items[index]?.name} (different size/specs)
                        </Button>
                      </Box>
                    </Stack>
                  </Grid>

                  {orderType === 'WORK_ORDER' && (
                    <Grid size={{ xs: 12, sm: 3.5 }}>
                      {currentType === 'Service' ? (
                        <Paper
                          variant="outlined"
                          sx={{ p: 1.5, borderStyle: 'dashed', borderColor: 'primary.main' }}
                        >
                          <Stack spacing={1}>
                            <Stack direction="row" justifyContent="space-between" alignItems="center">
                              <Stack direction="row" alignItems="center" spacing={0.5}>
                                <AttachFileOutlinedIcon fontSize="small" color="primary" />
                                <Typography variant="caption" fontWeight={600} color="primary.main">
                                  Attach Approved Document *
                                </Typography>
                              </Stack>
                              <Typography variant="caption" color="error.main" fontWeight={600}>
                                Mandatory
                              </Typography>
                            </Stack>

                            {items[index]?.attachment ? (
                              <Paper variant="outlined" sx={{ px: 1, py: 0.5 }}>
                                <Stack direction="row" alignItems="center" justifyContent="space-between">
                                  <Typography variant="caption" noWrap sx={{ maxWidth: 140 }}>
                                    {items[index]?.attachment?.filename ||
                                      items[index]?.attachment?.name ||
                                      'Attached approved document'}
                                  </Typography>
                                  <IconButton
                                    size="small"
                                    color="error"
                                    onClick={() => {
                                      form.setValue(`items.${index}.attachment`, null, { shouldValidate: true });
                                      form.setValue(`items.${index}.attachmentFile`, null);
                                    }}
                                  >
                                    <CloseIcon fontSize="small" />
                                  </IconButton>
                                </Stack>
                              </Paper>
                            ) : (
                              <Box>
                                <Button
                                  component="label"
                                  variant="outlined"
                                  size="small"
                                  fullWidth
                                >
                                  Upload PDF / Image
                                  <input
                                    type="file"
                                    hidden
                                    accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                                    onChange={(e) => {
                                      const file = e.target.files?.[0];
                                      if (!file) return;
                                      if (!isAllowedAttachmentFile(file)) {
                                        toast.error('Only PDF and image files (PNG, JPEG, WEBP, GIF) are allowed');
                                        e.target.value = '';
                                        return;
                                      }
                                      if (file.size > 2 * 1024 * 1024) {
                                        toast.error('Each proof document must be 2MB or less');
                                        e.target.value = '';
                                        return;
                                      }
                                      const reader = new FileReader();
                                      reader.onload = () => {
                                        form.setValue(
                                          `items.${index}.attachment`,
                                          {
                                            filename: file.name,
                                            mimetype: file.type,
                                            fileData: reader.result,
                                          },
                                          { shouldValidate: true }
                                        );
                                        form.setValue(`items.${index}.attachmentFile`, file);
                                      };
                                      reader.readAsDataURL(file);
                                    }}
                                  />
                                </Button>
                                <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                                  Max 2MB per document (PDF or Image)
                                </Typography>
                                {form.formState.errors?.items?.[index]?.attachment && (
                                  <FormHelperText error>
                                    {form.formState.errors.items[index].attachment.message ||
                                      'Attach approved document is required'}
                                  </FormHelperText>
                                )}
                              </Box>
                            )}
                          </Stack>
                        </Paper>
                      ) : (
                        <Typography variant="caption" color="text.secondary">
                          —
                        </Typography>
                      )}
                    </Grid>
                  )}

                  <Grid size={{ xs: 5, sm: 1.5 }}>
                    <Controller
                      control={form.control}
                      name={`items.${index}.quantity`}
                      render={({ field, fieldState }) => (
                        <TextField
                          {...field}
                          fullWidth
                          size="small"
                          type="number"
                          label="Qty"
                          slotProps={{ htmlInput: { min: 1 } }}
                          onChange={(e) => field.onChange(Number(e.target.value))}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                  </Grid>

                  <Grid size={{ xs: 5, sm: 1.5 }}>
                    <Controller
                      control={form.control}
                      name={`items.${index}.price`}
                      render={({ field, fieldState }) => (
                        <TextField
                          fullWidth
                          size="small"
                          type="number"
                          label="Price"
                          disabled
                          slotProps={{
                            input: {
                              readOnly: true,
                              startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                            },
                          }}
                          value={
                            field.value === 0 ||
                            field.value === '0' ||
                            field.value === '' ||
                            field.value === undefined
                              ? ''
                              : field.value
                          }
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      )}
                    />
                  </Grid>

                  <Grid size={{ xs: 2, sm: 1.5 }}>
                    <Stack direction="row" alignItems="center" justifyContent="flex-end" spacing={0.5} sx={{ pt: 0.5 }}>
                      {items[index]?.type === 'Service' &&
                      items[index]?.size === 'Custom' &&
                      (!price || price === 0) ? (
                        <Typography variant="caption" color="warning.main" fontWeight={500}>
                          —
                        </Typography>
                      ) : (
                        <Typography variant="caption" color="text.secondary" noWrap>
                          ₹{(qty * price).toFixed(2)}
                        </Typography>
                      )}
                      <IconButton size="small" color="error" onClick={() => removeItem(index)}>
                        <CloseIcon fontSize="small" />
                      </IconButton>
                    </Stack>
                  </Grid>
                </Grid>
              </Box>
            );
          })}

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ pt: 1 }}>
            <FormControl
              fullWidth
              size="small"
              disabled={itemsLoading || displayedAvailableItems.length === 0}
            >
              <InputLabel id="order-item-select-label">
                {orderType === 'WORK_ORDER'
                  ? 'Select a Work Order Service'
                  : 'Select a Product / Service'}
              </InputLabel>
              <Select
                fullWidth
                labelId="order-item-select-label"
                id="order-item-select"
                label={
                  orderType === 'WORK_ORDER'
                    ? 'Select a Work Order Service'
                    : 'Select a Product / Service'
                }
                value={selectedItemId}
                onChange={(e) => setSelectedItemId(e.target.value)}
              >
                {displayedAvailableItems.map((item) => (
                  <MenuItem key={item._id} value={String(item._id)}>
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center', flexWrap: 'wrap' }}>
                      <span>{item.name}</span>
                      {item.type === 'InventoryProduct' && item.variant && (
                        <Typography variant="caption" color="text.secondary">
                          • {formatVariant(item.variant)}
                        </Typography>
                      )}
                      {(item.isWorkOrder || item.details?.isWorkOrder) && (
                        <Chip size="small" label="Work Order" color="info" variant="outlined" />
                      )}
                      <Typography variant="caption" color="text.secondary">
                        — {item.type === 'InventoryProduct' ? 'Product' : 'Service'} • ₹
                        {item.price}
                      </Typography>
                    </Stack>
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
            <Button
              type="button"
              variant="outlined"
              sx={{ flexShrink: 0 }}
              disabled={!selectedItemId || itemsLoading}
              onClick={() => {
                const selectedItem = displayedAvailableItems.find(
                  (item) => String(item._id) === selectedItemId
                );
                if (selectedItem) {
                  handleSelectItem(selectedItem);
                  setSelectedItemId('');
                }
              }}
            >
              Add item
            </Button>
          </Stack>

            {itemsError && (
              <Alert severity="error" variant="outlined">
                {itemsError}
              </Alert>
            )}
            {!itemsLoading && !itemsError && displayedAvailableItems.length === 0 && (
              <Typography variant="body2" color="text.secondary">
                {orderType === 'WORK_ORDER'
                  ? 'No work order services available.'
                  : 'No products or services available for this order type.'}
              </Typography>
            )}
        </Stack>
      </Paper>

      <Controller
        control={form.control}
        name="fundingMethod"
        render={({ field, fieldState }) => (
          <FormControl fullWidth size="small" required error={Boolean(fieldState.error)}>
            <InputLabel id="funding-method-label">Payment Method</InputLabel>
            <Select
              labelId="funding-method-label"
              id="funding-method"
              label="Payment Method"
              value={field.value || ''}
              onChange={(e) => {
                const value = e.target.value;
                field.onChange(value);
                if (value === 'management') {
                  form.setValue('self_supports', [], { shouldValidate: true });
                } else {
                  form.setValue('managementAmount', 0, { shouldValidate: true });
                  form.setValue(
                    'self_supports',
                    [{ name: 'Self Support', amount: totalSelfSupport }],
                    { shouldValidate: true }
                  );
                }
              }}
            >
              <MenuItem value="management">Management Amount</MenuItem>
              <MenuItem value="self_support">Self Support Amount</MenuItem>
            </Select>
            {fieldState.error?.message && (
              <FormHelperText>{fieldState.error.message}</FormHelperText>
            )}
          </FormControl>
        )}
      />

      {fundingMethod === 'management' && (
        <Controller
          control={form.control}
          name="managementAmount"
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              fullWidth
              size="small"
              required
              type="number"
              label="Management Amount"
              placeholder="0.00"
              slotProps={{ htmlInput: { min: 0, max: totalCost, step: '0.01' } }}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') {
                  field.onChange('');
                  return;
                }
                field.onChange(Math.min(parseFloat(raw) || 0, totalCost));
              }}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
      )}

      {fundingMethod === 'self_support' && (
        <Controller
          control={form.control}
          name="self_supports.0.amount"
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              fullWidth
              size="small"
              required
              type="number"
              label="Self Support Amount"
              placeholder="0.00"
              slotProps={{ htmlInput: { min: 0, max: totalCost, step: '0.01' } }}
              onChange={(e) => {
                const raw = e.target.value;
                if (raw === '') {
                  field.onChange('');
                  return;
                }
                field.onChange(Math.min(parseFloat(raw) || 0, totalCost));
              }}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
      )}

      <Divider />

      <Stack spacing={0.5} sx={{ alignItems: 'flex-end' }}>
        <Stack direction="row" sx={{ width: 224, justifyContent: 'space-between' }}>
          <Typography variant="body2" color="text.secondary">
            Total Cost
          </Typography>
          <Typography variant="body2">₹{totalCost.toFixed(2)}</Typography>
        </Stack>
        <Stack direction="row" sx={{ width: 224, justifyContent: 'space-between' }}>
          <Typography variant="body2" color="text.secondary">
            Total Available
          </Typography>
          <Typography variant="body2">₹{totalAvailable.toFixed(2)}</Typography>
        </Stack>
        {overBudget && (
          <Typography variant="caption" color="error.main" align="right">
            Order total exceeds available funds (management + self support)
          </Typography>
        )}
      </Stack>
    </Stack>
  );
}
