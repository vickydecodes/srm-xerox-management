import { useEffect, useState } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import {
  Autocomplete,
  Box,
  CircularProgress,
  FormControl,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { apiRequest } from '@/core/api/api.request';
import { apiurls } from '@/core/api/api.urls';

export function InventoryProductForm({
  form,
  selectedProduct,
  onProductSelect,
  isEdit = false,
  inventoryProduct,
}) {
  const currentVariant =
    useWatch({ control: form.control, name: 'variant' }) ?? inventoryProduct?.variant;

  let variantLabel = null;
  if (typeof currentVariant === 'object' && currentVariant !== null) {
    if (currentVariant.attributes) {
      variantLabel = Object.entries(currentVariant.attributes)
        .map(([k, v]) => `${k}: ${v}`)
        .join(' · ');
    } else if (currentVariant.sku) {
      variantLabel = currentVariant.sku;
    }
  } else if (typeof currentVariant === 'string' && currentVariant) {
    const matched = selectedProduct?.variants?.find(
      (v) =>
        String(v.sku) === String(currentVariant) ||
        String(v._id) === String(currentVariant) ||
        String(v.id) === String(currentVariant)
    );
    if (matched?.attributes) {
      variantLabel = Object.entries(matched.attributes)
        .map(([k, v]) => `${k}: ${v}`)
        .join(' · ');
    } else {
      variantLabel = currentVariant;
    }
  }

  const productName =
    selectedProduct?.name || inventoryProduct?.product?.name || 'Unknown Product';
  const productCode = selectedProduct?.code || inventoryProduct?.product?.code;

  return (
    <Stack spacing={2}>
      {isEdit ? (
        <Box
          sx={{
            pl: 1.5,
            borderLeft: 3,
            borderColor: 'primary.main',
            py: 0.5,
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between">
            <Typography variant="subtitle1" fontWeight={600}>
              {productName}
            </Typography>
            {productCode && (
              <Typography variant="body2" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                {productCode}
              </Typography>
            )}
          </Stack>
          {variantLabel && (
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
              Variant:{' '}
              <Box component="span" color="text.primary" fontWeight={500}>
                {variantLabel}
              </Box>
            </Typography>
          )}
        </Box>
      ) : (
        <>
          <Controller
            control={form.control}
            name="product"
            render={({ field, fieldState }) => (
              <ProductSearchAutocomplete
                value={field.value}
                error={fieldState.error?.message}
                onSelect={(item) => {
                  field.onChange(item?._id || '');
                  form.setValue('variant', null);
                  onProductSelect?.(item || null);
                }}
              />
            )}
          />

          {selectedProduct?.variants?.length > 0 && (
            <Controller
              control={form.control}
              name="variant"
              render={({ field, fieldState }) => (
                <FormControl fullWidth size="small" error={Boolean(fieldState.error)}>
                  <InputLabel id="inv-variant-label">Variant</InputLabel>
                  <Select
                    labelId="inv-variant-label"
                    label="Variant"
                    value={typeof field.value === 'string' ? field.value : ''}
                    onChange={field.onChange}
                  >
                    {selectedProduct.variants.map((v) => {
                      const variantId = v.sku || v._id;
                      const label = Object.entries(v.attributes || {})
                        .map(([k, val]) => `${k}: ${val}`)
                        .join(', ');
                      return (
                        <MenuItem key={variantId} value={variantId}>
                          {label || variantId}
                        </MenuItem>
                      );
                    })}
                  </Select>
                  {fieldState.error?.message && (
                    <FormHelperText>{fieldState.error.message}</FormHelperText>
                  )}
                </FormControl>
              )}
            />
          )}
        </>
      )}

      <Controller
        control={form.control}
        name="quantity"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            type="number"
            label="Quantity"
            placeholder="Enter quantity"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="price"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            type="number"
            label="Price"
            placeholder="Enter price"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />
    </Stack>
  );
}

function ProductSearchAutocomplete({ value, onSelect, disabled, error }) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  useEffect(() => {
    let active = true;
    const fetchItems = async () => {
      if (!open) return;
      setLoading(true);
      try {
        const url = apiurls.products.getAll.url();
        const res = await apiRequest('get', url, { params: { search: searchQuery } });
        if (active) {
          setItems(res.data || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(fetchItems, 300);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [searchQuery, open]);

  useEffect(() => {
    if (value && !selectedItem && !items.find((i) => i._id === value)) {
      const fetchInitial = async () => {
        try {
          const url = apiurls.products.getOne.url(value);
          const res = await apiRequest('get', url);
          setSelectedItem(res.data);
        } catch (e) {
          console.error('Failed to fetch initial product:', e);
        }
      };
      fetchInitial();
    }
  }, [value, selectedItem, items]);

  const currentOption = items.find((i) => i._id === value) || selectedItem || null;

  return (
    <Autocomplete
      size="small"
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      disabled={disabled}
      options={items}
      loading={loading}
      value={currentOption}
      getOptionLabel={(item) => (item ? `${item.name}${item.code ? ` (${item.code})` : ''}` : '')}
      isOptionEqualToValue={(option, val) => option?._id === val?._id}
      onInputChange={(_, newInputValue, reason) => {
        if (reason === 'input') setSearchQuery(newInputValue);
      }}
      onChange={(_, newValue) => {
        setSelectedItem(newValue);
        onSelect(newValue);
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          label="Product"
          placeholder="Select a product..."
          error={Boolean(error)}
          helperText={error}
          slotProps={{
            ...params.slotProps,
            input: {
              ...params.slotProps?.input,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={16} /> : null}
                  {params.slotProps?.input?.endAdornment}
                </>
              ),
            },
          }}
        />
      )}
    />
  );
}
