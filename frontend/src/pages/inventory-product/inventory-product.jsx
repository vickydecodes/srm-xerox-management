import { useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Alert, AlertTitle, Stack } from '@mui/material';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import DataTable from '@/components/common/datatable';
import { useApi } from '@/core/contexts/api.context';
import { useLoader } from '@/core/hooks/useLoader';
import { createbtn } from '@/core/utils/datatable.helper.util';
import paginator from '@/core/utils/paginate.util';
import sorter from '@/core/utils/sorter.util';

export default function InventoryProduct() {
  const { inventoryProducts } = useApi();

  const { useInventoryProductColumns, state } = inventoryProducts;
  const { load } = useLoader();
  const location = useLocation();
  const navigate = useNavigate();

  const columns = useInventoryProductColumns(inventoryProducts);

  const filters = [
    { label: 'Latest', action: (f) => inventoryProducts.filters.latest(f) },
    { label: 'Oldest', action: (f) => inventoryProducts.filters.oldest(f) },
    {
      label: 'Price: Low - High',
      action: (f) => inventoryProducts.filters.ascending('price', f),
    },
    {
      label: 'Price: High - Low',
      action: (f) => inventoryProducts.filters.descending('price', f),
    },
    {
      label: 'Quantity: Low - High',
      action: (f) => inventoryProducts.filters.ascending('quantity', f),
    },
    {
      label: 'Quantity: High - Low',
      action: (f) => inventoryProducts.filters.descending('quantity', f),
    },
  ];

  const customConfigs = [
    {
      title: 'Status',
      filters: [
        {
          label: 'Active',
          action: () => inventoryProducts.filters.filterByField('active', true),
        },
        {
          label: 'Inactive',
          action: () => inventoryProducts.filters.filterByField('active', false),
        },
      ],
    },
  ];

  useEffect(() => {
    load(inventoryProducts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const productToEdit = location.state?.editInventoryProduct;
    if (!productToEdit) return;

    inventoryProducts.openEdit(productToEdit);
    navigate(location.pathname, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.state, navigate]);

  return (
    <Stack spacing={2}>
      <Alert severity="info" icon={<InfoOutlinedIcon fontSize="small" />}>
        <AlertTitle>Inventory System Notice</AlertTitle>
        Only one primary inventory is allowed in this system. All product variations created below
        will automatically map to this central default inventory.
      </Alert>

      <DataTable
        data={state}
        columns={columns}
        searchKey="product"
        create={createbtn(
          'Create Inventory Product',
          () => inventoryProducts.openCreate(),
          true
        )}
        manualPagination={true}
        reset={inventoryProducts.reset}
        loading={inventoryProducts.loading.getAll}
        page={inventoryProducts.pagination.page}
        limit={inventoryProducts.pagination.limit}
        pageCount={inventoryProducts.pagination.pages}
        totalRows={inventoryProducts.pagination.total}
        filters={filters}
        customs={customConfigs}
        onPaginationChange={(p) => paginator(inventoryProducts, p)}
        onSortChange={(p) => sorter(inventoryProducts, p)}
      />
    </Stack>
  );
}
