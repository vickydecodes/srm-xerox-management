import { Chip } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';
import { safeId } from '@/core/utils/normalize-id';

export const useShopAdminColumns = (shopAdmins) => {
  return [
    {
      accessorKey: 'login_id',
      header: () => Hint('Login ID', 'Auto-generated login ID'),
      cell: ({ row }) => <span>{row.getValue('login_id')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Shop admin name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'email',
      header: () => Hint('Email', 'Contact email'),
      cell: ({ row }) => <span>{row.getValue('email')}</span>,
    },
    {
      accessorKey: 'shop',
      header: () => Hint('Shop', 'Shop of the shop admin'),
      cell: ({ row }) => <span>{safeId(row.getValue('shop')?.name)}</span>,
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
      header: () => Hint('Actions', 'Manage this shop admin'),
      cell: ({ row }) => {
        const admin = row.original;
        const isDeleted = Boolean(admin?.deleted || admin?.deletedAt);

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => shopAdmins.openView(admin),
              },
              {
                label: 'Edit',
                hidden: isDeleted,
                onClick: () => shopAdmins.openEdit(admin),
              },
              {
                label: 'Reset Password',
                hidden: isDeleted,
                onClick: () => shopAdmins.openResetPassword(admin),
              },
              {
                label: admin.active ? 'Deactivate' : 'Activate',
                hidden: isDeleted,
                onClick: () => shopAdmins.openActiveStatus(admin._id, admin.active),
              },
              {
                label: 'Retrieve',
                dividerBefore: true,
                hidden: !isDeleted,
                onClick: () => shopAdmins.openRetrieve(admin._id),
              },
              {
                label: 'Erase Permanently',
                color: 'error',
                hidden: !isDeleted,
                onClick: () => shopAdmins.openErase(admin._id),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () => shopAdmins.openDelete(admin),
              },
            ]}
          />
        );
      },
    },
  ];
};
