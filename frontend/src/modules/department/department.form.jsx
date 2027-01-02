import { Controller } from 'react-hook-form';
import { FormControl, FormHelperText, InputLabel, Select, TextField } from '@mui/material';
import { useMuiSelectItems } from '@/core/hooks/useSelect';

export default function DepartmentForm({
  form,
  isEdit = false,
  branches,
}) {
  const fields = ['name', 'code', 'branch'];

  const {
    items: branchItems,
    disabled: branchDisabled,
    placeholder: branchPlaceholder,
  } = useMuiSelectItems(branches || [], {
    emptyText: 'No branches available',
    placeholder: 'Select a branch',
    badge: {
      need: true,
      getBadge: (branch) => branch.code,
    },
  });

  return (
    <>
      {fields.map((fieldName) => {
        if (fieldName === 'branch') {
          return (
            <Controller
              key={fieldName}
              control={form.control}
              name={fieldName}
              render={({ field, fieldState }) => (
                <FormControl
                  fullWidth
                  size="small"
                  error={Boolean(fieldState.error)}
                  disabled={Boolean(isEdit) || branchDisabled}
                >
                  <InputLabel id="dept-branch-label">Branch</InputLabel>
                  <Select
                    {...field}
                    value={field.value ?? ''}
                    labelId="dept-branch-label"
                    label="Branch"
                    displayEmpty
                  >
                    {branchItems}
                  </Select>
                  {fieldState.error?.message && (
                    <FormHelperText>{fieldState.error.message}</FormHelperText>
                  )}
                  {!fieldState.error?.message && !field.value && (
                    <FormHelperText>{branchPlaceholder}</FormHelperText>
                  )}
                </FormControl>
              )}
            />
          );
        }

        return (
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
                disabled={Boolean(isEdit) && fieldName === 'code'}
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
              />
            )}
          />
        );
      })}
    </>
  );
}
