import { useState } from 'react';
import { Controller, useFieldArray } from 'react-hook-form';
import {
  Box,
  Button,
  Chip,
  Divider,
  FormHelperText,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import DeleteOutlineOutlinedIcon from '@mui/icons-material/DeleteOutlineOutlined';

export default function ProductForm({ form }) {
  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: 'variants',
  });

  return (
    <Stack spacing={2}>
      <Controller
        control={form.control}
        name="name"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            label="Name"
            placeholder="Enter name"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Controller
        control={form.control}
        name="description"
        render={({ field, fieldState }) => (
          <TextField
            {...field}
            fullWidth
            size="small"
            multiline
            minRows={3}
            label="Description"
            placeholder="Enter description"
            error={Boolean(fieldState.error)}
            helperText={fieldState.error?.message}
          />
        )}
      />

      <Divider sx={{ my: 0.5 }} />

      <Stack direction="row" alignItems="center" justifyContent="space-between">
        <Typography variant="body2" fontWeight={600}>
          Variants
        </Typography>
        <Button
          type="button"
          size="small"
          variant="outlined"
          startIcon={<AddIcon fontSize="small" />}
          onClick={() => append({ key: '', values: '' })}
        >
          Add Variant
        </Button>
      </Stack>

      {fields.map((item, index) => (
        <Stack key={item.id} direction="row" alignItems="flex-start" spacing={1}>
          <Box sx={{ flex: 1 }}>
            <Controller
              control={form.control}
              name={`variants.${index}.key`}
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  placeholder="e.g. color"
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                />
              )}
            />
          </Box>

          <Box sx={{ flex: 2 }}>
            <Controller
              control={form.control}
              name={`variants.${index}.values`}
              render={({ field, fieldState }) => (
                <Box>
                  <VariantValuesBadgeInput
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Type variant values (e.g. S) and press Enter"
                    error={Boolean(fieldState.error)}
                  />
                  {fieldState.error?.message && (
                    <FormHelperText error>{fieldState.error.message}</FormHelperText>
                  )}
                </Box>
              )}
            />
          </Box>

          <IconButton
            type="button"
            size="small"
            color="error"
            sx={{ mt: 0.5 }}
            onClick={() => remove(index)}
          >
            <DeleteOutlineOutlinedIcon fontSize="small" />
          </IconButton>
        </Stack>
      ))}
    </Stack>
  );
}

function VariantValuesBadgeInput({
  value = '',
  onChange,
  placeholder = 'Type and press Enter...',
  error = false,
}) {
  const [inputValue, setInputValue] = useState('');

  const valuesArray = value
    ? value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
    : [];

  const commitValue = () => {
    const trimmed = inputValue.trim();
    if (trimmed) {
      if (!valuesArray.includes(trimmed)) {
        onChange([...valuesArray, trimmed].join(', '));
      }
      setInputValue('');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      commitValue();
    }
  };

  const removeValue = (valToRemove) => {
    onChange(valuesArray.filter((v) => v !== valToRemove).join(', '));
  };

  return (
    <Stack spacing={1} sx={{ width: '100%' }}>
      {valuesArray.length > 0 && (
        <Paper
          variant="outlined"
          sx={{
            p: 1,
            borderStyle: 'dashed',
            bgcolor: 'action.hover',
            display: 'flex',
            flexWrap: 'wrap',
            gap: 0.75,
            alignItems: 'center',
          }}
        >
          {valuesArray.map((val) => (
            <Chip
              key={val}
              size="small"
              label={val}
              onDelete={() => removeValue(val)}
            />
          ))}
        </Paper>
      )}
      <TextField
        fullWidth
        size="small"
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={commitValue}
        placeholder={placeholder}
        error={error}
      />
    </Stack>
  );
}
