import { Controller } from 'react-hook-form';
import { TextField } from '@mui/material';

export default function ShopForm({ form, isEdit = false }) {
  const fields = ['code', 'name', 'phone', 'email'];

  return (
    <>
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
              type={fieldName === 'email' ? 'email' : 'text'}
              label={
                fieldName.charAt(0).toUpperCase() +
                fieldName.slice(1) +
                (fieldName === 'email' ? ' (optional)' : '')
              }
              placeholder={`Enter ${fieldName}`}
              disabled={Boolean(isEdit) && fieldName === 'code'}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
      ))}
    </>
  );
}
