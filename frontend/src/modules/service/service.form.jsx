import { useEffect, useState } from 'react';
import { Controller, useFieldArray } from 'react-hook-form';
import {
  Autocomplete,
  Box,
  Button,
  Checkbox,
  CircularProgress,
  FormControl,
  FormControlLabel,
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
import AddIcon from '@mui/icons-material/Add';
import { apiRequest } from '@/core/api/api.request';
import { apiurls } from '@/core/api/api.urls';

export default function ServiceForm({ form, isEdit = false, inventoryProducts = [] }) {
  const isCustomSize = form.watch('isCustomSize');
  const hasMultipleSizes = form.watch('hasMultipleSizes');
  const fields = isCustomSize ? ['name', 'description'] : ['name', 'description', 'unit'];

  const { fields: materialFields, append, remove } = useFieldArray({
    control: form.control,
    name: 'materials',
  });

  return (
    <Stack spacing={2}>
      {isEdit && (
        <TextField
          fullWidth
          size="small"
          label="Code"
          value={form.getValues('code') ?? ''}
          disabled
          slotProps={{ input: { readOnly: true } }}
        />
      )}

      {fields.map((fieldName) => (
        <Controller
          key={fieldName}
          control={form.control}
          name={fieldName}
          render={({ field, fieldState }) => (
            <TextField
              {...field}
              fullWidth
              size="small"
              label={fieldName.charAt(0).toUpperCase() + fieldName.slice(1)}
              placeholder={`Enter ${fieldName}`}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
      ))}

      <Controller
        control={form.control}
        name="hasMultipleSizes"
        render={({ field }) => (
          <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
            <FormControlLabel
              sx={{ m: 0, width: '100%', justifyContent: 'space-between' }}
              labelPlacement="start"
              control={
                <Checkbox
                  checked={field.value ?? false}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    field.onChange(checked);
                    if (checked) {
                      const currentSizes = form.getValues('sizes') || [];
                      if (currentSizes.length === 0) {
                        const currentPrice = form.getValues('price') || '';
                        form.setValue('sizes', [{ size: 'A4', price: currentPrice }]);
                      }
                    }
                  }}
                />
              }
              label={
                <Box>
                  <Typography variant="body2" fontWeight={500}>
                    Multiple Sizes & Prices
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Enable if this service has multiple sizes with different prices (e.g. A4, A3, 6x3 ft)
                  </Typography>
                </Box>
              }
            />
          </Paper>
        )}
      />

      {!hasMultipleSizes && !isCustomSize && (
        <Controller
          control={form.control}
          name="price"
          render={({ field, fieldState }) => (
            <TextField
              fullWidth
              size="small"
              type="number"
              label="Price (₹)"
              placeholder="0"
              slotProps={{
                htmlInput: { step: '0.01', min: '0' },
                input: {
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
              onFocus={(e) => e.target.select()}
              onChange={(e) => {
                const val = e.target.value;
                field.onChange(val === '' ? '' : Number(val));
              }}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
      )}

      {hasMultipleSizes && (
        <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
          <Stack spacing={1.5}>
            <Stack direction="row" alignItems="center" justifyContent="space-between">
              <Box>
                <Typography variant="body2" fontWeight={500}>
                  Sizes & Pricing
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Specify each size with its individual price
                </Typography>
              </Box>
              <Button
                type="button"
                variant="outlined"
                size="small"
                startIcon={<AddIcon fontSize="small" />}
                onClick={() => {
                  const current = form.getValues('sizes') || [];
                  form.setValue('sizes', [...current, { size: '', price: '' }]);
                }}
              >
                Add Size
              </Button>
            </Stack>

            <Controller
              control={form.control}
              name="sizes"
              render={({ field, fieldState }) => {
                const currentSizes = Array.isArray(field.value) ? field.value : [];
                return (
                  <Stack spacing={1}>
                    {currentSizes.map((s, idx) => (
                      <Stack key={idx} direction="row" spacing={1} alignItems="center">
                        <TextField
                          fullWidth
                          size="small"
                          placeholder="Size (e.g. A4, A3, 6x3 ft)"
                          value={typeof s === 'object' ? s.size : s}
                          onChange={(e) => {
                            const newSizes = [...currentSizes];
                            const currPrice = typeof s === 'object' ? s.price : '';
                            newSizes[idx] = { size: e.target.value, price: currPrice };
                            field.onChange(newSizes);
                          }}
                        />
                        <TextField
                          size="small"
                          type="number"
                          placeholder="0"
                          sx={{ width: 140 }}
                          slotProps={{
                            htmlInput: { step: '0.01', min: '0' },
                            input: {
                              startAdornment: <InputAdornment position="start">₹</InputAdornment>,
                            },
                          }}
                          value={
                            typeof s === 'object'
                              ? s.price === 0 ||
                                s.price === '0' ||
                                s.price === '' ||
                                s.price === undefined
                                ? ''
                                : s.price
                              : ''
                          }
                          onFocus={(e) => e.target.select()}
                          onChange={(e) => {
                            const val = e.target.value;
                            const newSizes = [...currentSizes];
                            const currSize = typeof s === 'object' ? s.size : s;
                            newSizes[idx] = {
                              size: currSize,
                              price: val === '' ? '' : Number(val),
                            };
                            field.onChange(newSizes);
                          }}
                        />
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => {
                            const newSizes = currentSizes.filter((_, i) => i !== idx);
                            field.onChange(newSizes);
                          }}
                        >
                          <CloseIcon fontSize="small" />
                        </IconButton>
                      </Stack>
                    ))}
                    {currentSizes.length === 0 && (
                      <Typography variant="caption" color="text.secondary" align="center" sx={{ py: 1 }}>
                        No sizes added yet. Click &quot;Add Size&quot; to add one.
                      </Typography>
                    )}
                    {fieldState.error?.message && (
                      <FormHelperText error>{fieldState.error.message}</FormHelperText>
                    )}
                  </Stack>
                );
              }}
            />
          </Stack>
        </Paper>
      )}

      <Controller
        control={form.control}
        name="isWorkOrder"
        render={({ field }) => (
          <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
            <FormControlLabel
              sx={{ m: 0, width: '100%', justifyContent: 'space-between' }}
              labelPlacement="start"
              control={
                <Checkbox
                  checked={field.value ?? false}
                  onChange={(e) => field.onChange(e.target.checked)}
                />
              }
              label={
                <Box>
                  <Typography variant="body2" fontWeight={500}>
                    Event Order Service
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Enable if this service is for Event Orders
                  </Typography>
                </Box>
              }
            />
          </Paper>
        )}
      />

      <Controller
        control={form.control}
        name="isCustomSize"
        render={({ field }) => (
          <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
            <FormControlLabel
              sx={{ m: 0, width: '100%', justifyContent: 'space-between' }}
              labelPlacement="start"
              control={
                <Checkbox
                  checked={field.value ?? false}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    field.onChange(checked);
                    if (checked) {
                      const currUnit = form.getValues('unit');
                      if (!currUnit || (currUnit !== 'inch' && currUnit !== 'ft')) {
                        form.setValue('unit', 'ft');
                      }
                    }
                  }}
                />
              }
              label={
                <Box>
                  <Typography variant="body2" fontWeight={500}>
                    Allow Custom Size
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Enable if customers can specify custom dimensions for this service
                  </Typography>
                </Box>
              }
            />
          </Paper>
        )}
      />

      {isCustomSize && (
        <Paper variant="outlined" sx={{ p: 2, borderColor: 'primary.light', bgcolor: 'action.hover' }}>
          <Stack spacing={1.5}>
            <Box>
              <Typography variant="body2" fontWeight={600}>
                Custom Size Configuration
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Configure the dimension unit and price per unit for custom calculations
              </Typography>
            </Box>

            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller
                  control={form.control}
                  name="unit"
                  render={({ field, fieldState }) => (
                    <FormControl fullWidth size="small" error={Boolean(fieldState.error)}>
                      <InputLabel id="service-unit-label">Measurement Unit</InputLabel>
                      <Select
                        labelId="service-unit-label"
                        label="Measurement Unit"
                        value={field.value === 'inch' ? 'inch' : 'ft'}
                        onChange={field.onChange}
                      >
                        <MenuItem value="ft">Feet (ft)</MenuItem>
                        <MenuItem value="inch">Inches (inch)</MenuItem>
                      </Select>
                      {fieldState.error?.message && (
                        <FormHelperText>{fieldState.error.message}</FormHelperText>
                      )}
                    </FormControl>
                  )}
                />
              </Grid>

              <Grid size={{ xs: 12, sm: 6 }}>
                <Controller
                  control={form.control}
                  name="price"
                  render={({ field, fieldState }) => (
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label={`Rate / ${form.watch('unit') === 'inch' ? 'sq in' : 'sq ft'} (₹)`}
                      placeholder="0"
                      slotProps={{
                        htmlInput: { step: '0.01', min: '0' },
                        input: {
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
                      onFocus={(e) => e.target.select()}
                      onChange={(e) => {
                        const val = e.target.value;
                        field.onChange(val === '' ? '' : Number(val));
                      }}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  )}
                />
              </Grid>
            </Grid>
          </Stack>
        </Paper>
      )}

      <Stack spacing={1.5}>
        <Typography variant="body2" fontWeight={600}>
          Materials
        </Typography>
        {materialFields.map((item, index) => (
          <Stack key={item.id || item._id || index} direction="row" spacing={1} alignItems="flex-start">
            <Box sx={{ flex: 1 }}>
              <Controller
                control={form.control}
                name={`materials.${index}.product`}
                render={({ field, fieldState }) => (
                  <MaterialProductAutocomplete
                    value={field.value}
                    initialItems={inventoryProducts}
                    onSelect={field.onChange}
                    error={fieldState.error?.message}
                  />
                )}
              />
            </Box>
            <Controller
              control={form.control}
              name={`materials.${index}.quantity`}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  size="small"
                  type="number"
                  placeholder="Qty"
                  sx={{ width: 100 }}
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                />
              )}
            />
            <Button
              type="button"
              variant="contained"
              color="error"
              size="small"
              sx={{ height: 40 }}
              onClick={() => remove(index)}
            >
              Remove
            </Button>
          </Stack>
        ))}
        <Box>
          <Button
            type="button"
            variant="outlined"
            size="small"
            onClick={() => append({ product: '', quantity: 1 })}
          >
            Add Material
          </Button>
        </Box>
      </Stack>
    </Stack>
  );
}

function MaterialProductAutocomplete({ value, onSelect, initialItems = [], disabled, error }) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [fetchedItems, setFetchedItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);

  const getItemLabel = (item) => {
    if (!item) return '';
    const prodName = item.product?.name || item.product || 'Unknown Inventory Product';
    let variantStr = '';
    if (typeof item.variant === 'object' && item.variant !== null) {
      if (item.variant.attributes) {
        variantStr = Object.entries(item.variant.attributes)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ');
      } else {
        variantStr = Object.entries(item.variant)
          .map(([k, v]) => `${k}: ${v}`)
          .join(', ');
      }
    } else if (item.variant) {
      variantStr = String(item.variant);
    }
    return `${prodName}${variantStr ? ` (${variantStr})` : ''}`.trim();
  };

  const allItemsMap = new Map();
  [...initialItems, ...fetchedItems].forEach((item) => {
    if (item && (item._id || item.id)) {
      allItemsMap.set(String(item._id || item.id), item);
    }
  });
  const allItems = Array.from(allItemsMap.values());

  useEffect(() => {
    let active = true;
    if (!open || !searchQuery) return;

    const fetchItems = async () => {
      setLoading(true);
      try {
        const url = apiurls.inventoryProducts.getAll.url();
        const res = await apiRequest('get', url, { params: { search: searchQuery } });
        if (active) {
          setFetchedItems(res.data || []);
        }
      } catch (err) {
        console.error('Failed to search inventory products:', err);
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
    if (value && !selectedItem && !allItemsMap.has(String(value))) {
      const fetchInitial = async () => {
        try {
          const url = apiurls.inventoryProducts.getOne.url(value);
          const res = await apiRequest('get', url);
          if (res.data) setSelectedItem(res.data);
        } catch (e) {
          console.error('Failed to fetch initial material inventory product:', e);
        }
      };
      fetchInitial();
    }
  }, [value, selectedItem]);

  const currentOption = allItemsMap.get(String(value)) || selectedItem || null;

  return (
    <Autocomplete
      size="small"
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      disabled={disabled}
      options={allItems}
      loading={loading}
      value={currentOption}
      getOptionLabel={getItemLabel}
      isOptionEqualToValue={(option, val) =>
        String(option?._id || option?.id) === String(val?._id || val?.id)
      }
      onInputChange={(_, newInputValue, reason) => {
        if (reason === 'input') setSearchQuery(newInputValue);
      }}
      onChange={(_, newValue) => {
        setSelectedItem(newValue);
        onSelect(newValue ? String(newValue._id || newValue.id) : '');
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder="Select an inventory product..."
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
