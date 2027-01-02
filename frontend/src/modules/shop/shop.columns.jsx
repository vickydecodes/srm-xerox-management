import { Chip, Typography } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';
import formatDate from '@/core/utils/formatdate.util';

export const useShopColumns = (shops) => {
  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Shop code'),
      cell: ({ row }) => <span>{row.getValue('code')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Shop name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'phone',
      header: () => Hint('Phone', 'Contact number'),
      cell: ({ row }) => <span>{row.getValue('phone')}</span>,
    },
    {
      accessorKey: 'email',
      header: () => Hint('Email', 'Email address'),
      cell: ({ row }) => <span>{row.getValue('email') || '-'}</span>,
    },
    {
      accessorKey: 'active',
      header: () => Hint('Status', 'Whether the shop is active'),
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
      accessorKey: 'createdAt',
      header: () => Hint('Created', 'Shop creation date'),
      cell: ({ row }) => (
        <Typography variant="body2" color="text.secondary">
          {formatDate(row.getValue('createdAt'))}
        </Typography>
      ),
    },
    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'Edit or manage this shop'),
      cell: ({ row }) => {
        const shop = row.original;

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => shops.openView(shop),
              },
              {
                label: 'Edit',
                onClick: () => shops.openEdit(shop),
              },
              {
                label: shop.active ? 'Deactivate' : 'Activate',
                onClick: () => shops.openActiveStatus(shop._id, shop.active),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                onClick: () => shops.openDelete(shop._id),
              },
            ]}
          />
        );
      },
    },
  ];
};
