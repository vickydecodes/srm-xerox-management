import { Controller } from 'react-hook-form';
import { Checkbox, FormControlLabel, Stack, TextField } from '@mui/material';

export default function StaffForm({ form, isEdit = false }) {
  const fields = ['name', 'email', 'phone', 'address'];

  return (
    <Stack spacing={2}>
      {isEdit && (
        <TextField
          fullWidth
          size="small"
          label="Login ID"
          value={form.getValues('login_id') ?? ''}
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
              type={fieldName === 'password' ? 'password' : 'text'}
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
        name="active"
        render={({ field }) => (
          <FormControlLabel
            control={
              <Checkbox
                checked={Boolean(field.value)}
                onChange={(e) => field.onChange(e.target.checked)}
              />
            }
            label="Active"
          />
        )}
      />
    </Stack>
  );
}
