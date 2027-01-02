import { Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { printPdf, downloadDocx } from '@/core/api/api.service';
import { notify as toast } from '@/core/contexts/toast.context';
import { Hint } from '@/core/utils/tooltip.util';
import formatdate from '@/core/utils/formatdate.util';
import { useAuth } from '@/core/contexts/auth.context';

const printXeroxOrderPdf = async (orderId) => {
  try {
    await printPdf(`/xerox-orders/${orderId}/pdf`);
  } catch (err) {
    console.error('Failed to print xerox order:', err);
    toast.error(err?.response?.data?.message || err?.message || 'Failed to print order');
  }
};

const downloadXeroxOrderDocx = async (orderId, code) => {
  try {
    await downloadDocx(`/xerox-orders/${orderId}/docx`, `xerox-order-${code || orderId}.docx`);
  } catch (err) {
    console.error('Failed to download xerox order:', err);
    toast.error(err?.response?.data?.message || err?.message || 'Failed to download order');
  }
};

const statusColorMap = {
  draft: 'default',
  pending: 'warning',
  in_progress: 'info',
  ready_for_pickup: 'secondary',
  delivered: 'success',
  completed: 'success',
  rejected: 'error',
};

export const useXeroxOrderColumns = (xeroxOrders) => {
  const { user } = useAuth();

  return [
    {
      accessorKey: 'code',
      header: () => Hint('Order Code', 'Xerox order identifier code'),
      cell: ({ row }) => (
        <Typography variant="body2" fontWeight={600} color="primary.main" sx={{ fontFamily: 'monospace' }}>
          {row.getValue('code') || 'Draft'}
        </Typography>
      ),
    },
    {
      accessorKey: 'purpose',
      header: () => Hint('Description / Purpose', 'Description of document printing request'),
      cell: ({ row }) => {
        const items = row.original?.items || [];
        return (
          <Stack>
            <Typography variant="body2" fontWeight={500}>
              {row.getValue('purpose') || '-'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {items.length} document{items.length !== 1 ? 's' : ''}
            </Typography>
          </Stack>
        );
      },
    },
    {
      accessorKey: 'department',
      header: () => Hint('Department', 'Originating department'),
      cell: ({ row }) => {
        const department = row.getValue('department');
        return <span>{department?.name || department || '-'}</span>;
      },
    },
    {
      accessorKey: 'branch',
      header: () => Hint('Branch', 'Associated branch / campus'),
      cell: ({ row }) => {
        const branch = row.getValue('branch');
        return <span>{branch?.name || branch || '-'}</span>;
      },
    },
    {
      accessorKey: 'shop',
      header: () => Hint('Shop', 'Attending Xerox shop'),
      cell: ({ row }) => {
        const shop = row.getValue('shop');
        if (!shop) {
          return (
            <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
              Unassigned
            </Typography>
          );
        }
        return <Typography variant="body2" fontWeight={500}>{shop?.name || shop || '-'}</Typography>;
      },
    },
    {
      accessorKey: 'status',
      header: () => Hint('Status', 'Current order processing status'),
      cell: ({ row }) => {
        const status = row.getValue('status');
        return (
          <Chip
            size="small"
            variant="outlined"
            color={statusColorMap[status] || 'default'}
            label={status ? status.replace(/_/g, ' ').toUpperCase() : '-'}
          />
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: () => Hint('Created At', 'Order creation timestamp'),
      cell: ({ row }) => (
        <Typography variant="caption" color="text.secondary">
          {formatdate(row.getValue('createdAt'))}
        </Typography>
      ),
    },
    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'Manage this xerox order'),
      cell: ({ row }) => {
        const order = row.original;
        const isDeleted = Boolean(order?.deleted || order?.deletedAt);

        const isSuperAdmin = user?.role === 'super_admin';
        const isDeptAdmin = user?.role === 'department_admin';
        const isBranchAdmin = user?.role === 'manager';
        const isShopOrStaff = user?.role === 'shop_admin' || user?.role === 'staff';

        const branchStatus = order.branchAdminApproval?.status || 'pending';
        const superAdminStatus = order.superAdminApproval?.status || 'pending';

        const canSubmit = !isDeleted && order.status === 'draft' && (isDeptAdmin || isSuperAdmin);
        const canEdit = !isDeleted && order.status === 'draft' && (isDeptAdmin || isSuperAdmin);

        const canBranchApprove =
          !isDeleted &&
          order.status !== 'draft' &&
          order.status !== 'completed' &&
          branchStatus !== 'approved' &&
          isBranchAdmin;

        const canSuperAdminApprove =
          !isDeleted &&
          order.status !== 'draft' &&
          order.status !== 'completed' &&
          branchStatus === 'approved' &&
          isSuperAdmin;

        const canConvertToBill =
          !isDeleted &&
          (order.status === 'in_progress' ||
            order.status === 'pending' ||
            order.status === 'approved') &&
          isShopOrStaff;

        const canDeliver =
          !isDeleted && order.status === 'ready_for_pickup' && isShopOrStaff;

        const canProcess =
          !isDeleted &&
          order.status === 'pending' &&
          superAdminStatus === 'approved' &&
          isShopOrStaff;

        return (
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <Tooltip title="View">
              <IconButton size="small" onClick={() => xeroxOrders.openView(order)}>
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Print">
              <IconButton size="small" onClick={() => printXeroxOrderPdf(order._id)}>
                <PrintOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download (Word)">
              <IconButton
                size="small"
                color="primary"
                onClick={() => downloadXeroxOrderDocx(order._id, order.code)}
              >
                <FileDownloadOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <RowActionsMenu
              items={[
                { label: 'View Details', onClick: () => xeroxOrders.openView(order) },
                { label: 'Submit Order', hidden: !canSubmit, onClick: () => xeroxOrders.submit(order._id) },
                { label: 'Edit', hidden: !canEdit, onClick: () => xeroxOrders.openEdit(order) },
                {
                  label: user?.role === 'manager' ? 'Manager Approval' : 'Branch Approval',
                  hidden: !canBranchApprove,
                  onClick: () => xeroxOrders.openApprovalDialog(order, 'branch'),
                },
                {
                  label: 'Super Admin Approval',
                  hidden: !canSuperAdminApprove,
                  onClick: () => xeroxOrders.openApprovalDialog(order, 'super_admin'),
                },
                {
                  label: 'Start Processing',
                  hidden: !canProcess,
                  onClick: () => xeroxOrders.inProgress(order._id),
                },
                {
                  label: 'Convert to Bill',
                  hidden: !canConvertToBill,
                  onClick: () => xeroxOrders.convertToBill(order),
                },
                {
                  label: 'Mark as Delivered',
                  hidden: !canDeliver,
                  onClick: () => xeroxOrders.deliver(order._id),
                },
                {
                  label: 'Retrieve',
                  dividerBefore: true,
                  hidden: !(isSuperAdmin && isDeleted),
                  onClick: () => xeroxOrders.openRetrieve(order._id),
                },
                {
                  label: 'Erase Permanently',
                  color: 'error',
                  hidden: !(isSuperAdmin && isDeleted),
                  onClick: () => xeroxOrders.openErase(order._id),
                },
                {
                  label: 'Delete',
                  color: 'error',
                  dividerBefore: true,
                  hidden: !(isSuperAdmin && !isDeleted),
                  onClick: () => xeroxOrders.openDelete(order),
                },
              ]}
            />
          </Stack>
        );
      },
    },
  ];
};
