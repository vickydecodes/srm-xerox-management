import { useEffect } from 'react';
import { Box, Button, Paper, Stack, Typography } from '@mui/material';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import DataTable from '@/components/common/datatable';
import { useApi } from '@/core/contexts/api.context';
import { useLoader } from '@/core/hooks/useLoader';
import { useUI } from '@/core/contexts/ui.context';
import { DepartmentReportModal } from '@/modules/department/department-report.modal';
import { notify as toast } from '@/core/contexts/toast.context';
import paginator from '@/core/utils/paginate.util';
import sorter from '@/core/utils/sorter.util';
import { useAuth } from '@/core/contexts/auth.context';

export default function Bill() {
  const { bills } = useApi();
  const { user } = useAuth();
  const { openModal } = useUI();
  const isSuperOrShop =
    user?.role === 'super_admin' || user?.role === 'shop_admin' || user?.role === 'staff';
  const isDeptAdmin = user?.role === 'department_admin';
  const deptId =
    typeof user?.department === 'object'
      ? user.department?._id || user.department?.id
      : user?.department;

  const handleOpenReport = () => {
    if (deptId) {
      openModal(DepartmentReportModal, { departmentId: deptId, department: user?.department });
    } else {
      toast.error('No department assigned to your account');
    }
  };

  const { useBillColumns, state } = bills;
  const { load } = useLoader();
  const columns = useBillColumns(bills);

  const filters = [
    { label: 'Latest', action: (f) => bills.filters.latest(f) },
    { label: 'Oldest', action: (f) => bills.filters.oldest(f) },
    { label: 'Highest Amount', action: (f) => bills.filters.descending('total', f) },
    { label: 'Lowest Amount', action: (f) => bills.filters.ascending('total', f) },
  ];

  const customConfigs = [
    {
      title: 'Status',
      filters: [
        { label: 'Paid', action: () => bills.filters.filterByField('status', 'PAID') },
        { label: 'Unpaid', action: () => bills.filters.filterByField('status', 'UNPAID') },
        { label: 'Cancelled', action: () => bills.filters.filterByField('status', 'CANCELLED') },
      ],
    },
    ...(isSuperOrShop
      ? [
          {
            title: 'Payment Method',
            filters: [
              { label: 'Cash', action: () => bills.filters.filterByField('paymentMethod', 'CASH') },
              { label: 'UPI', action: () => bills.filters.filterByField('paymentMethod', 'UPI') },
              {
                label: 'Credit',
                action: () => bills.filters.filterByField('paymentMethod', 'CREDIT'),
              },
            ],
          },
        ]
      : []),
  ];

  useEffect(() => {
    load(bills);
  }, []);

  return (
    <Stack spacing={2}>
      {isDeptAdmin && (
        <Paper variant="outlined" sx={{ p: 2 }}>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            spacing={1.5}
            sx={{ alignItems: { xs: 'flex-start', sm: 'center' }, justifyContent: 'space-between' }}
          >
            <Box>
              <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                <DescriptionOutlinedIcon fontSize="small" color="primary" />
                <Typography variant="subtitle2" fontWeight={600}>
                  Department Bills &amp; Expenditure
                </Typography>
              </Stack>
              <Typography variant="caption" color="text.secondary">
                Review and audit your department invoices, item counts, and counter spend.
              </Typography>
            </Box>
            <Button
              variant="contained"
              size="small"
              startIcon={<DescriptionOutlinedIcon fontSize="small" />}
              onClick={handleOpenReport}
            >
              Generate Report
            </Button>
          </Stack>
        </Paper>
      )}

      <DataTable
        data={state}
        columns={columns}
        searchKey="code"
        manualPagination={true}
        reset={bills.reset}
        loading={bills.loading.getAll}
        page={bills.pagination.page}
        limit={bills.pagination.limit}
        pageCount={bills.pagination.pages}
        totalRows={bills.pagination.total}
        filters={filters}
        customs={customConfigs}
        create={
          isDeptAdmin
            ? {
                provision: true,
                permission: true,
                label: 'Generate Report',
                action: handleOpenReport,
              }
            : undefined
        }
        onPaginationChange={(p) => paginator(bills, p)}
        onSortChange={(p) => sorter(bills, p)}
      />
    </Stack>
  );
}
