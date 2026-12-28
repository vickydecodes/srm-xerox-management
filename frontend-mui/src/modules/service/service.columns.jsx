import { Chip, Typography } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

export const useServiceColumns = (services) => {
  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Auto-generated service code'),
      cell: ({ row }) => <span>{row.getValue('code')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Name of the service'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'unit',
      header: () => Hint('Unit', 'Unit of measurement for this service'),
      cell: ({ row }) => <span>{row.getValue('unit')}</span>,
    },
    {
      accessorKey: 'price',
      header: () => Hint('Price', 'Price of the service'),
      cell: ({ row }) => <span>{row.getValue('price')}</span>,
    },
    {
      accessorKey: 'isWorkOrder',
      header: () => Hint('Event Order', 'Whether this service is designated for event orders'),
      cell: ({ row }) =>
        row.getValue('isWorkOrder') ? (
          <Chip size="small" label="Event Order" color="info" variant="outlined" />
        ) : (
          <Typography variant="caption" color="text.secondary">
            —
          </Typography>
        ),
    },
    {
      accessorKey: 'active',
      header: () => Hint('Active', 'Whether this service is currently active'),
      cell: ({ row }) => (
        <span>{row.getValue('active') ? 'Active' : 'Inactive'}</span>
      ),
    },
    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'Edit or delete this service'),
      cell: ({ row }) => {
        const service = row.original;
        const isDeleted =
          service.deleted === true ||
          service.isDeleted === true ||
          !!service.deletedAt;

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => services.openView(service),
              },
              {
                label: 'Edit',
                hidden: isDeleted,
                onClick: () => services.openEdit(service),
              },
              {
                label: 'Active Status',
                hidden: isDeleted,
                onClick: () => services.openActiveStatus(service),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () => services.openDelete(service),
              },
              {
                label: 'Retrieve',
                hidden: !isDeleted,
                onClick: () => services.openRetrieve(service.name),
              },
              {
                label: 'Erase',
                color: 'error',
                onClick: () => services.openErase(service.id),
              },
            ]}
          />
        );
      },
    },
  ];
};
