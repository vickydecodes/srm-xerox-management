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

const printEventOrderPdf = async (orderId) => {
  try {
    await printPdf(`/event-orders/${orderId}/pdf`);
  } catch (err) {
    console.error('Failed to print event order:', err);
    toast.error(err?.response?.data?.message || err?.message || 'Failed to print order');
  }
};

const downloadEventOrderDocx = async (orderId, code) => {
  try {
    await downloadDocx(`/event-orders/${orderId}/docx`, `event-order-${code || orderId}.docx`);
  } catch (err) {
    console.error('Failed to download event order:', err);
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

export const useEventOrderColumns = (eventOrders) => {
  const { user } = useAuth();

  return [
    {
      accessorKey: 'code',
      header: () => Hint('Order Code', 'Event order identifier code'),
      cell: ({ row }) => (
        <Typography variant="body2" fontWeight={600} color="primary.main" sx={{ fontFamily: 'monospace' }}>
          {row.getValue('code') || 'Draft'}
        </Typography>
      ),
    },
    {
      accessorKey: 'eventName',
      header: () => Hint('Event Name', 'Official title of the event'),
      cell: ({ row }) => (
        <Stack>
          <Typography variant="body2" fontWeight={500}>
            {row.getValue('eventName') || '-'}
          </Typography>
          <Typography variant="caption" color="text.secondary" noWrap sx={{ maxWidth: 200 }}>
            {row.original?.purpose}
          </Typography>
        </Stack>
      ),
    },
    {
      id: 'eventDate',
      accessorKey: 'eventDate',
      header: () => Hint('Event Date', 'Date of the scheduled event'),
      cell: ({ row }) => {
        const dateVal = row.original?.eventDate || row.original?.eventStartDate;
        if (!dateVal) return <Typography variant="body2" color="text.secondary">-</Typography>;
        return <Typography variant="body2" fontWeight={500}>{formatdate(dateVal)}</Typography>;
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
      header: () => Hint('Status', 'Current processing and approval status'),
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
      header: () => Hint('Actions', 'Manage this event order'),
      cell: ({ row }) => {
        const order = row.original;
        const isDeleted = Boolean(order?.deleted || order?.deletedAt);

        const isSuperAdmin = user?.role === 'super_admin';
        const isDeptAdmin = user?.role === 'department_admin';
        const isBranchAdmin = user?.role === 'branch_admin';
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
              <IconButton size="small" onClick={() => eventOrders.openView(order)}>
                <VisibilityOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Print">
              <IconButton size="small" onClick={() => printEventOrderPdf(order._id)}>
                <PrintOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <Tooltip title="Download (Word)">
              <IconButton
                size="small"
                color="primary"
                onClick={() => downloadEventOrderDocx(order._id, order.code)}
              >
                <FileDownloadOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <RowActionsMenu
              items={[
                { label: 'View Details', onClick: () => eventOrders.openView(order) },
                { label: 'Submit Order', hidden: !canSubmit, onClick: () => eventOrders.submit(order._id) },
                { label: 'Edit', hidden: !canEdit, onClick: () => eventOrders.openEdit(order) },
                {
                  label: 'Branch Admin Approval',
                  hidden: !canBranchApprove,
                  onClick: () => eventOrders.openApprovalDialog(order, 'branch'),
                },
                {
                  label: 'Super Admin Approval',
                  hidden: !canSuperAdminApprove,
                  onClick: () => eventOrders.openApprovalDialog(order, 'super_admin'),
                },
                {
                  label: 'Start Processing',
                  hidden: !canProcess,
                  onClick: () => eventOrders.inProgress(order._id),
                },
                {
                  label: 'Convert to Bill',
                  hidden: !canConvertToBill,
                  onClick: () => eventOrders.convertToBill(order),
                },
                {
                  label: 'Mark as Delivered',
                  hidden: !canDeliver,
                  onClick: () => eventOrders.deliver(order._id),
                },
                {
                  label: 'Retrieve',
                  dividerBefore: true,
                  hidden: !(isSuperAdmin && isDeleted),
                  onClick: () => eventOrders.openRetrieve(order._id),
                },
                {
                  label: 'Erase Permanently',
                  color: 'error',
                  hidden: !(isSuperAdmin && isDeleted),
                  onClick: () => eventOrders.openErase(order._id),
                },
                {
                  label: 'Delete',
                  color: 'error',
                  dividerBefore: true,
                  hidden: !(isSuperAdmin && !isDeleted),
                  onClick: () => eventOrders.openDelete(order),
                },
              ]}
            />
          </Stack>
        );
      },
    },
  ];
};
