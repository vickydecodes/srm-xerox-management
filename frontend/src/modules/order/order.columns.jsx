import { Box, Chip, IconButton, Stack, Tooltip, Typography } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { printPdf, downloadDocx } from '@/core/api/api.service';
import { notify as toast } from '@/core/contexts/toast.context';
import { Hint } from '@/core/utils/tooltip.util';
import formatdate from '@/core/utils/formatdate.util';
import { useAuth } from '@/core/contexts/auth.context';

const printOrderPdf = async (orderId) => {
  try {
    await printPdf(`/orders/${orderId}/pdf`);
  } catch (err) {
    console.error('Failed to print order:', err);
    toast.error(err?.response?.data?.message || err?.message || 'Failed to print order');
  }
};

const downloadOrderDocx = async (orderId, code) => {
  try {
    await downloadDocx(`/orders/${orderId}/docx`, `order-${code || orderId}.docx`);
  } catch (err) {
    console.error('Failed to download order:', err);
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

export const useOrderColumns = (orders) => {
  const { user } = useAuth();

  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Auto-generated order code'),
      cell: ({ row }) => <span>{row.getValue('code') || 'Draft'}</span>,
    },
    {
      accessorKey: 'department',
      header: () => Hint('Department', 'Department that raised this order'),
      cell: ({ row }) => {
        const department = row.getValue('department');
        return <span>{department?.name || department || '-'}</span>;
      },
    },
    {
      accessorKey: 'branch',
      header: () => Hint('Branch', 'Branch this order belongs to'),
      cell: ({ row }) => {
        const branch = row.getValue('branch');
        return <span>{branch?.name || branch || '-'}</span>;
      },
    },
    {
      accessorKey: 'shop',
      header: () => Hint('Shop', 'Shop processing this order'),
      cell: ({ row }) => {
        const shop = row.getValue('shop');
        const status = row.original?.status;

        if (!shop) {
          return (
            <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic' }}>
              All Shops
            </Typography>
          );
        }

        const isReady = status === 'ready_for_pickup';

        return (
          <Stack direction="row" alignItems="center" spacing={0.75}>
            {isReady && (
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  bgcolor: 'primary.main',
                }}
              />
            )}
            <Typography
              variant="body2"
              sx={{
                fontWeight: isReady ? 600 : 400,
                color: isReady ? 'primary.main' : 'text.secondary',
              }}
            >
              {shop?.name || shop || '-'}
            </Typography>
          </Stack>
        );
      },
    },
    {
      accessorKey: 'status',
      header: () => Hint('Status', 'Current order status'),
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
      header: () => Hint('Created', 'Order creation date'),
      cell: ({ row }) => (
        <Typography variant="body2" color="text.secondary">
          {formatdate(row.getValue('createdAt'))}
        </Typography>
      ),
    },
    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'Manage this order'),
      cell: ({ row }) => {
        const order = row.original;
        const isDeleted = Boolean(order?.deleted || order?.deletedAt);

        const isSuperAdmin = user?.role === 'super_admin';
        const isDeptAdmin = user?.role === 'department_admin';
        const isBranchAdmin = user?.role === 'branch_admin' || user?.role === 'manager';
        const isShopOrStaff = user?.role === 'shop_admin' || user?.role === 'staff';

        const branchStatus = order.branchAdminApproval?.status || 'pending';
        const superAdminStatus = order.superAdminApproval?.status || 'pending';

        const canSubmit = !isDeleted && order.status === 'draft' && isDeptAdmin;
        const canEdit = !isDeleted && order.status === 'draft' && isDeptAdmin;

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
              <IconButton size="small" onClick={() => orders.openView(order)}>
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Print">
              <IconButton size="small" onClick={() => printOrderPdf(order._id)}>
                <PrintOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download (Word)">
              <IconButton
                size="small"
                color="primary"
                onClick={() => downloadOrderDocx(order._id, order.code)}
              >
                <FileDownloadOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <RowActionsMenu
              items={[
                { label: 'View', onClick: () => orders.openView(order) },
                {
                  label: 'Submit Order',
                  hidden: !canSubmit,
                  onClick: () => orders.submit(order._id),
                },
                {
                  label: 'Edit',
                  hidden: !canEdit,
                  onClick: () => orders.openEdit(order),
                },
                {
                  label: 'Branch Admin Approval',
                  hidden: !canBranchApprove,
                  onClick: () => orders.openApprovalDialog(order, 'branch'),
                },
                {
                  label: 'Super Admin Approval',
                  hidden: !canSuperAdminApprove,
                  onClick: () => orders.openApprovalDialog(order, 'super_admin'),
                },
                {
                  label: 'Start Processing',
                  hidden: !canProcess,
                  onClick: () => orders.inProgress(order._id),
                },
                {
                  label: 'Convert to Bill',
                  hidden: !canConvertToBill,
                  onClick: () => orders.convertToBill(order),
                },
                {
                  label: 'Mark as Delivered',
                  hidden: !canDeliver,
                  onClick: () => orders.deliver(order._id),
                },
                {
                  label: 'Retrieve',
                  dividerBefore: true,
                  hidden: !(isSuperAdmin && isDeleted),
                  onClick: () => orders.openRetrieve(order._id),
                },
                {
                  label: 'Erase Permanently',
                  color: 'error',
                  hidden: !(isSuperAdmin && isDeleted),
                  onClick: () => orders.openErase(order._id),
                },
                {
                  label: 'Delete',
                  color: 'error',
                  dividerBefore: true,
                  hidden: !(isSuperAdmin && !isDeleted),
                  onClick: () => orders.openDelete(order),
                },
              ]}
            />
          </Stack>
        );
      },
    },
  ];
};
