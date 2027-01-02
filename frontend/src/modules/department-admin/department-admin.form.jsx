import { useEffect } from 'react';
import { Controller, useWatch } from 'react-hook-form';
import {
  Checkbox,
  FormControl,
  FormControlLabel,
  FormHelperText,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from '@mui/material';
import { useFilteredBy } from '@/core/hooks/useFilterBy';

export default function DepartmentAdminForm({
  form,
  isEdit = false,
  isBranchAdmin = false,
  branches = [],
  departments = [],
}) {
  const fields = ['name', 'email', 'phone', 'address'];
  const selectedBranch = useWatch({ control: form.control, name: 'branch' });

  const filteredDepartments = useFilteredBy(
    departments,
    { branch: selectedBranch },
    { full: false }
  );

  useEffect(() => {
    const currentDept = form.getValues('department');
    if (
      currentDept &&
      !filteredDepartments.some((d) => (d._id || d.id) === currentDept)
    ) {
      form.setValue('department', '');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedBranch]);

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
        name="branch"
        render={({ field, fieldState }) => (
          <FormControl
            fullWidth
            size="small"
            error={Boolean(fieldState.error)}
            disabled={isBranchAdmin}
          >
            <InputLabel id="da-branch-label">Branch</InputLabel>
            <Select
              {...field}
              value={field.value ?? ''}
              labelId="da-branch-label"
              label="Branch"
            >
              {branches.map((branch) => {
                const bId = branch._id || branch.id;
                return (
                  <MenuItem key={bId} value={bId}>
                    {branch.name}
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

      <Controller
        control={form.control}
        name="department"
        render={({ field, fieldState }) => (
          <FormControl
            fullWidth
            size="small"
            error={Boolean(fieldState.error)}
            disabled={!selectedBranch}
          >
            <InputLabel id="da-department-label">Department</InputLabel>
            <Select
              {...field}
              value={field.value ?? ''}
              labelId="da-department-label"
              label="Department"
            >
              {filteredDepartments.map((dept) => {
                const dId = dept._id || dept.id;
                return (
                  <MenuItem key={dId} value={dId}>
                    {dept.name}
                  </MenuItem>
                );
              })}
            </Select>
            {fieldState.error?.message ? (
              <FormHelperText>{fieldState.error.message}</FormHelperText>
            ) : !selectedBranch ? (
              <FormHelperText>Select a branch first</FormHelperText>
            ) : null}
          </FormControl>
        )}
      />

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
