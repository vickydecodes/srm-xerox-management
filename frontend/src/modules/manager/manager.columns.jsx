import { Chip } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

export const useManagerColumns = (managers) => {
  return [
    {
      accessorKey: 'login_id',
      header: () => Hint('Login ID', 'Auto-generated login ID'),
      cell: ({ row }) => <span>{row.getValue('login_id')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Manager name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'email',
      header: () => Hint('Email', 'Contact email'),
      cell: ({ row }) => <span>{row.getValue('email')}</span>,
    },
    {
      accessorKey: 'branch',
      header: () => Hint('Branch', 'Assigned branch'),
      cell: ({ row }) => {
        const branch = row.getValue('branch');
        return <span>{branch?.name || branch || '-'}</span>;
      },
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
      header: () => Hint('Actions', 'Manage this manager'),
      cell: ({ row }) => {
        const admin = row.original;
        const isDeleted = Boolean(admin?.deleted || admin?.deletedAt);

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => managers.openView(admin),
              },
              {
                label: 'Edit',
                hidden: isDeleted,
                onClick: () => managers.openEdit(admin),
              },
              {
                label: 'Reset Password',
                hidden: isDeleted,
                onClick: () => managers.openResetPassword(admin),
              },
              {
                label: admin.active ? 'Deactivate' : 'Activate',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () => managers.openActiveStatus(admin._id, !admin.active),
              },
              {
                label: 'Delete',
                color: 'error',
                hidden: isDeleted,
                onClick: () => managers.openDelete(admin),
              },
              {
                label: 'Restore',
                hidden: !isDeleted,
                onClick: () => managers.openRetrieve(admin._id),
              },
              {
                label: 'Erase Permanently',
                color: 'error',
                dividerBefore: true,
                hidden: !isDeleted,
                onClick: () => managers.openErase(admin._id),
              },
            ]}
          />
        );
      },
    },
  ];
};
