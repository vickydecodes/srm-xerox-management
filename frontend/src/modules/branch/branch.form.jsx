import { Controller } from 'react-hook-form';
import { TextField } from '@mui/material';

export default function BranchForm({ form }) {
  const fields = ['code', 'name'];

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
              label={fieldName.charAt(0).toUpperCase() + fieldName.slice(1)}
              placeholder={`Enter ${fieldName}`}
              error={Boolean(fieldState.error)}
              helperText={fieldState.error?.message}
            />
          )}
        />
      ))}
    </>
  );
}
