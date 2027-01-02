import { Chip } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

export const useDepartmentAdminColumns = (departmentAdmins) => {
  return [
    {
      accessorKey: 'login_id',
      header: () => Hint('Login ID', 'Auto-generated login ID'),
      cell: ({ row }) => <span>{row.getValue('login_id')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Department admin name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'email',
      header: () => Hint('Email', 'Contact email'),
      cell: ({ row }) => <span>{row.getValue('email')}</span>,
    },
    {
      accessorKey: 'department',
      header: () => Hint('Department', 'Assigned department'),
      cell: ({ row }) => {
        const department = row.getValue('department');
        return <span>{department?.name || department || '-'}</span>;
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
      header: () => Hint('Actions', 'Manage this department admin'),
      cell: ({ row }) => {
        const admin = row.original;
        const isDeleted = Boolean(admin?.deleted || admin?.deletedAt);

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => departmentAdmins.openView(admin),
              },
              {
                label: 'Edit',
                hidden: isDeleted,
                onClick: () => departmentAdmins.openEdit(admin),
              },
              {
                label: 'Reset Password',
                hidden: isDeleted,
                onClick: () => departmentAdmins.openResetPassword(admin),
              },
              {
                label: admin.active ? 'Deactivate' : 'Activate',
                hidden: isDeleted,
                onClick: () =>
                  departmentAdmins.openActiveStatus(admin._id || admin.id, admin.active),
              },
              {
                label: 'Retrieve',
                dividerBefore: true,
                hidden: !isDeleted,
                onClick: () => departmentAdmins.openRetrieve(admin._id),
              },
              {
                label: 'Erase Permanently',
                color: 'error',
                hidden: !isDeleted,
                onClick: () => departmentAdmins.openErase(admin._id),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () => departmentAdmins.openDelete(admin),
              },
            ]}
          />
        );
      },
    },
  ];
};
