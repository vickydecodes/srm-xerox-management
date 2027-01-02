import { Chip } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

export const useStaffColumns = (staffs) => {
  return [
    {
      accessorKey: 'login_id',
      header: () => Hint('Login ID', 'Auto-generated login ID'),
      cell: ({ row }) => <span>{row.getValue('login_id')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Staff name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'email',
      header: () => Hint('Email', 'Contact email'),
      cell: ({ row }) => <span>{row.getValue('email')}</span>,
    },
    {
      accessorKey: 'phone',
      header: () => Hint('Phone', 'Contact phone'),
      cell: ({ row }) => <span>{row.getValue('phone')}</span>,
    },
    {
      accessorKey: 'active',
      header: () => Hint('Status', 'Whether this account is active'),
      cell: ({ row }) => {
        const isActive = Boolean(row.getValue('active'));
        return (
          <Chip
            size="small"
            label={isActive ? 'Active' : 'Inactive'}
            color={isActive ? 'primary' : 'default'}
            variant={isActive ? 'filled' : 'outlined'}
          />
        );
      },
    },
    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'Manage this staff member'),
      cell: ({ row }) => {
        const staff = row.original;
        const isDeleted = Boolean(staff?.deleted || staff?.deletedAt);

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => staffs.openView(staff),
              },
              {
                label: 'Edit',
                hidden: isDeleted,
                onClick: () => staffs.openEdit(staff),
              },
              {
                label: 'Reset Password',
                hidden: isDeleted,
                onClick: () => staffs.openResetPassword(staff),
              },
              {
                label: staff.active ? 'Deactivate' : 'Activate',
                hidden: isDeleted,
                onClick: () => staffs.openActiveStatus(staff._id, staff.active),
              },
              {
                label: 'Retrieve',
                dividerBefore: true,
                hidden: !isDeleted,
                onClick: () => staffs.openRetrieve(staff._id),
              },
              {
                label: 'Erase Permanently',
                color: 'error',
                hidden: !isDeleted,
                onClick: () => staffs.openErase(staff._id),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () => staffs.openDelete(staff),
              },
            ]}
          />
        );
      },
    },
  ];
};
