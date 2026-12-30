import { useState } from 'react';
import { Box, Button, Chip, Popover, Stack, Typography } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

function ProductVariantsCell({ variants = {} }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const normalized = Array.isArray(variants)
    ? Object.assign({}, ...variants.filter((v) => v && typeof v === 'object'))
    : (variants || {});
  const entries = Object.entries(normalized);

  if (entries.length === 0) {
    return <Chip size="small" label="No Variants" variant="outlined" />;
  }

  return (
    <>
      <Button
        variant="outlined"
        size="small"
        onClick={(e) => setAnchorEl(e.currentTarget)}
      >
        {entries.length} Variant{entries.length > 1 ? 's' : ''}
      </Button>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ p: 2, width: 320 }}>
          <Stack spacing={2}>
            <Box>
              <Typography variant="subtitle2" fontWeight={600}>
                Product Variants
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Available options for this product.
              </Typography>
            </Box>

            <Stack spacing={1.5}>
              {entries.map(([key, values]) => {
                const valueList = Array.isArray(values)
                  ? values
                  : values != null
                    ? [values]
                    : [];

                return (
                  <Box key={key}>
                    <Typography
                      variant="body2"
                      fontWeight={500}
                      sx={{ textTransform: 'capitalize', mb: 1 }}
                    >
                      {key}
                    </Typography>
                    <Stack direction="row" flexWrap="wrap" spacing={0.75} useFlexGap>
                      {valueList.map((value) => (
                        <Chip key={String(value)} size="small" label={String(value)} />
                      ))}
                    </Stack>
                  </Box>
                );
              })}
            </Stack>
          </Stack>
        </Box>
      </Popover>
    </>
  );
}

export const useProductColumns = (products) => {
  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Auto-generated product code'),
      cell: ({ row }) => <span>{row.getValue('code')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Product name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'variants',
      header: () => Hint('Variants', 'Available product variants'),
      cell: ({ row }) => {
        const v = row.original.variants;
        const hasVariants = Array.isArray(v) ? v.length > 0 : v && Object.keys(v).length > 0;
        return <ProductVariantsCell variants={hasVariants ? v : (row.original.attributes || {})} />;
      },
    },
    {
      accessorKey: 'active',
      header: () => Hint('Status', 'Whether the product is active'),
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
      header: () => Hint('Actions', 'More actions'),
      cell: ({ row }) => {
        const product = row.original;
        const isDeleted =
          product.deleted === true ||
          product.isDeleted === true ||
          !!product.deletedAt;

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => products.openView(product),
              },
              {
                label: 'Edit',
                hidden: isDeleted,
                onClick: () => products.openEdit(product),
              },
              {
                label: 'Active Status',
                hidden: isDeleted,
                onClick: () => products.openActiveStatus(product),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                hidden: isDeleted,
                onClick: () => products.openDelete(product._id, product.name),
              },
              {
                label: 'Retrieve',
                hidden: !isDeleted,
                onClick: () => products.openRetrieve(product._id),
              },
              {
                label: 'Erase',
                color: 'error',
                onClick: () => products.openErase(product._id),
              },
            ]}
          />
        );
      },
    },
  ];
};
