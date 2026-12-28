import { Chip } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

export const useBranchAdminColumns = (branchAdmins) => {
  return [
    {
      accessorKey: 'login_id',
      header: () => Hint('Login ID', 'Auto-generated login ID'),
      cell: ({ row }) => <span>{row.getValue('login_id')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Branch admin name'),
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
      header: () => Hint('Actions', 'Manage this branch admin'),
      cell: ({ row }) => {
        const admin = row.original;
        const isDeleted = Boolean(admin?.deleted || admin?.deletedAt);

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => branchAdmins.openView(admin),
              },
              {
                label: 'Edit',
                hidden: isDeleted,
                onClick: () => branchAdmins.openEdit(admin),
              },
              {
                label: 'Reset Password',
                hidden: isDeleted,
                onClick: () => branchAdmins.openResetPassword(admin),
              },
              {
                label: admin.active ? 'Deactivate' : 'Activate',
                hidden: isDeleted,
                onClick: () => branchAdmins.openActiveStatus(admin._id, admin.active),
              },
              {
                label: 'Retrieve',
                dividerBefore: true,
                hidden: !isDeleted,
                onClick: () => branchAdmins.openRetrieve(admin._id),
              },
              {
                label: 'Erase Permanently',
                color: 'error',
                hidden: !isDeleted,
                onClick: () => branchAdmins.openErase(admin._id),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () => branchAdmins.openDelete(admin),
              },
            ]}
          />
        );
      },
    },
  ];
};
