import { Chip } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

export const useInventoryProductColumns = (inventoryProducts) => {
  return [
    {
      accessorKey: 'product',
      header: () => Hint('Product', 'The linked product'),
      cell: ({ row }) => {
        const product = row.getValue('product');
        return <span>{product?.name || product}</span>;
      },
    },
    {
      accessorKey: 'quantity',
      header: () => Hint('Quantity', 'Stock quantity available'),
      cell: ({ row }) => <span>{row.getValue('quantity')}</span>,
    },
    {
      accessorKey: 'price',
      header: () => Hint('Price', 'Price per unit'),
      cell: ({ row }) => <span>{Number(row.getValue('price') || 0).toFixed(2)}</span>,
    },
    {
      accessorKey: 'active',
      header: () => Hint('Active', 'Whether this inventory product is active'),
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
      header: () => Hint('Actions', 'Edit or manage this inventory product'),
      cell: ({ row }) => {
        const inventoryProduct = row.original;
        const isDeleted = Boolean(inventoryProduct.deleted);

        return (
          <RowActionsMenu
            items={[
              {
                label: 'Edit',
                onClick: () => inventoryProducts.openEdit(inventoryProduct),
              },
              {
                label: inventoryProduct.active ? 'Deactivate' : 'Activate',
                onClick: () =>
                  inventoryProducts.openActiveStatus(
                    inventoryProduct._id,
                    inventoryProduct.active
                  ),
              },
              {
                label: 'Soft Delete',
                color: 'error',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () =>
                  inventoryProducts.openDelete(
                    inventoryProduct._id,
                    inventoryProduct.product?.name
                  ),
              },
              {
                label: 'Retrieve',
                dividerBefore: true,
                hidden: !isDeleted,
                onClick: () => inventoryProducts.openRetrieve(inventoryProduct._id),
              },
              {
                label: 'Erase Permanently',
                color: 'error',
                hidden: !isDeleted,
                onClick: () => inventoryProducts.openErase(inventoryProduct._id),
              },
            ]}
          />
        );
      },
    },
  ];
};
