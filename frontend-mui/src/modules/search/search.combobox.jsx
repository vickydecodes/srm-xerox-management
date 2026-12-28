import { useEffect, useState } from 'react';
import {
  Autocomplete,
  Box,
  Chip,
  CircularProgress,
  Stack,
  TextField,
  Typography,
} from '@mui/material';

const formatVariant = (variant) => {
  if (!variant) return '';
  const entries =
    typeof variant.entries === 'function'
      ? [...variant.entries()]
      : Object.entries(variant);
  if (entries.length === 0) return '';
  return `${entries.map(([k, v]) => `${k}: ${v}`).join(', ')}`;
};

export function BillingItemSearchCombobox({
  value = '',
  currentItemName = '',
  onSelect,
  placeholder = 'Select item...',
  searchPlaceholder = 'Search products or services...',
  showTypeBadge = true,
  showPrice = true,
  showStock = true,
  queryParams = {},
  searchProducts,
}) {
  const [open, setOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (!open) return;

    const fetchItems = async () => {
      if (!searchProducts) {
        console.warn('BillingItemSearchCombobox: searchProducts prop is missing');
        return;
      }

      setLoading(true);
      try {
        const results = await searchProducts(searchQuery.trim(), queryParams);
        if (active) {
          setItems(results || []);
        }
      } catch (err) {
        console.error(err);
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    const timer = setTimeout(fetchItems, searchQuery.trim() ? 250 : 0);

    return () => {
      active = false;
      clearTimeout(timer);
      setLoading(false);
    };
  }, [open, searchQuery, JSON.stringify(queryParams)]);

  const selectedItem = items.find((item) => item._id === value) || null;

  return (
    <Autocomplete
      size="small"
      open={open}
      onOpen={() => setOpen(true)}
      onClose={() => setOpen(false)}
      options={items}
      loading={loading}
      filterOptions={(x) => x}
      value={selectedItem}
      inputValue={searchQuery}
      onInputChange={(_, newInputValue, reason) => {
        if (reason === 'input') setSearchQuery(newInputValue);
        else if (reason === 'clear') setSearchQuery('');
      }}
      onChange={(_, newValue) => {
        if (newValue) {
          onSelect?.(newValue);
          setSearchQuery('');
        }
      }}
      getOptionLabel={(item) => item?.name || currentItemName || ''}
      isOptionEqualToValue={(opt, val) => opt?._id === val?._id}
      noOptionsText="No products or services found."
      renderOption={(props, item) => {
        const { key, ...other } = props;
        return (
          <Box component="li" key={key} {...other}>
            <Stack sx={{ width: '100%', minWidth: 0 }}>
              <Stack direction="row" alignItems="center" spacing={1} flexWrap="wrap">
                <Typography variant="body2" fontWeight={500}>
                  {item.name}
                </Typography>
                {item.type === 'InventoryProduct' && item.variant && (
                  <Chip size="small" label={formatVariant(item.variant)} sx={{ height: 20, fontSize: '0.6875rem' }} />
                )}
                {item.type === 'Service' && (item.isWorkOrder || item.details?.isWorkOrder) && (
                  <Chip size="small" color="info" variant="outlined" label="Event Order" sx={{ height: 20, fontSize: '0.6875rem' }} />
                )}
              </Stack>
              <Typography variant="caption" color="text.secondary">
                {showTypeBadge && (
                  <>
                    {item.type === 'InventoryProduct' ? 'Product' : 'Service'}
                    {(showPrice ||
                      (showStock &&
                        (item.type === 'InventoryProduct' ||
                          (item.quantity !== null && item.quantity !== undefined)))) &&
                      ' • '}
                  </>
                )}
                {showPrice && <>₹{item.price}</>}
                {showStock &&
                  (item.type === 'InventoryProduct' ||
                    (item.quantity !== null && item.quantity !== undefined)) && (
                    <>
                      {showPrice && ' • '}Stock: {item.quantity ?? 0}
                    </>
                  )}
              </Typography>
            </Stack>
          </Box>
        );
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder={value ? currentItemName || 'Selected Item' : searchPlaceholder || placeholder}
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
