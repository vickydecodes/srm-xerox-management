import { useState } from 'react';
import { Box, Button, Chip, Grid, IconButton, Popover, Stack, Tooltip, Typography } from '@mui/material';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';
import { printPdf, downloadDocx } from '@/core/api/api.service';
import { useAuth } from '@/core/contexts/auth.context';
import { notify as toast } from '@/core/contexts/toast.context';

export const printBillPdf = async (billId) => {
  try {
    await printPdf(`/bills/${billId}/pdf`);
  } catch (err) {
    console.error('Failed to print bill PDF:', err);
    toast.error(err?.response?.data?.message || err?.message || 'Failed to print bill PDF');
  }
};

export const downloadBillDocx = async (billId, code) => {
  try {
    await downloadDocx(`/bills/${billId}/docx`, `bill-${code || billId}.docx`);
  } catch (err) {
    console.error('Failed to download bill DOCX:', err);
    toast.error(err?.response?.data?.message || err?.message || 'Failed to download bill DOCX');
  }
};

const statusColorMap = {
  UNPAID: 'warning',
  PAID: 'primary',
  CANCELLED: 'error',
};

function CreditMethodCell({ bill }) {
  const [anchorEl, setAnchorEl] = useState(null);
  const branchName = typeof bill.branch === 'object' ? bill.branch?.name : 'N/A';
  const branchCode = typeof bill.branch === 'object' ? bill.branch?.code : 'N/A';
  const deptName = typeof bill.department === 'object' ? bill.department?.name : 'N/A';
  const deptCode = typeof bill.department === 'object' ? bill.department?.code : 'N/A';

  return (
    <>
      <Button
        variant="outlined"
        size="small"
        onClick={(e) => setAnchorEl(e.currentTarget)}
        sx={{ height: 28, px: 1, borderStyle: 'dashed' }}
      >
        CREDIT
      </Button>
      <Popover
        open={Boolean(anchorEl)}
        anchorEl={anchorEl}
        onClose={() => setAnchorEl(null)}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
      >
        <Box sx={{ p: 2, width: 320 }}>
          <Stack spacing={1.5}>
            <Box>
              <Typography variant="subtitle2" fontWeight={600} color="primary.main">
                Credit Details
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Associated branch and department information
              </Typography>
            </Box>
            <Grid container spacing={1} sx={{ borderTop: 1, borderColor: 'divider', pt: 1 }}>
              <Grid size={{ xs: 4 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  Branch
                </Typography>
              </Grid>
              <Grid size={{ xs: 8 }}>
                <Typography variant="caption" fontWeight={600}>
                  {branchName} ({branchCode})
                </Typography>
              </Grid>
              <Grid size={{ xs: 4 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={500}>
                  Department
                </Typography>
              </Grid>
              <Grid size={{ xs: 8 }}>
                <Typography variant="caption" fontWeight={600}>
                  {deptName} ({deptCode})
                </Typography>
              </Grid>
            </Grid>
          </Stack>
        </Box>
      </Popover>
    </>
  );
}

export const useBillColumns = (bills) => {
  const { user } = useAuth();
  const isShopOrSuper =
    user?.role === 'shop_admin' || user?.role === 'staff' || user?.role === 'super_admin';

  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Auto-generated bill code'),
      cell: ({ row }) => <span>{row.getValue('code')}</span>,
    },
    {
      accessorKey: 'items',
      header: () => Hint('Items', 'Total quantity of items in this bill'),
      cell: ({ row }) => {
        const items = row.getValue('items') || [];
        const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
        return (
          <Typography variant="body2" color="text.secondary">
            {totalQty} qty ({items.length} {items.length === 1 ? 'item' : 'items'})
          </Typography>
        );
      },
    },
    {
      accessorKey: 'total',
      header: () => Hint('Total', 'Final billed amount'),
      cell: ({ row }) => <span>{Number(row.getValue('total') || 0).toFixed(2)}</span>,
    },
    {
      accessorKey: 'paymentMethod',
      header: () => Hint('Payment Method', 'How this bill was settled'),
      cell: ({ row }) => {
        const paymentMethod = row.getValue('paymentMethod');
        const bill = row.original;

        if (paymentMethod === 'CREDIT') {
          return <CreditMethodCell bill={bill} />;
        }

        return <Chip size="small" label={paymentMethod} />;
      },
    },
    {
      accessorKey: 'status',
      header: () => Hint('Status', 'Payment status'),
      cell: ({ row }) => {
        const status = row.getValue('status');
        return (
          <Chip
            size="small"
            label={status}
            color={statusColorMap[status] || 'default'}
            variant={status === 'PAID' ? 'filled' : 'outlined'}
          />
        );
      },
    },
    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'View or manage this bill'),
      cell: ({ row }) => {
        const bill = row.original;

        if (!isShopOrSuper) {
          return (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <Tooltip title="View Bill">
                <IconButton size="small" color="primary" onClick={() => bills.openView(bill)}>
                  <VisibilityOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Print Bill">
                <IconButton size="small" color="secondary" onClick={() => printBillPdf(bill._id)}>
                  <PrintOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Download DOCX (Word)">
                <IconButton
                  size="small"
                  color="info"
                  onClick={() => downloadBillDocx(bill._id, bill.code)}
                >
                  <FileDownloadOutlinedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>
          );
        }

        return (
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <Tooltip title="Print Bill">
              <IconButton size="small" color="secondary" onClick={() => printBillPdf(bill._id)}>
                <PrintOutlinedIcon fontSize="small" />
              </IconButton>
            </Tooltip>

            <RowActionsMenu
              items={[
                { label: 'View', onClick: () => bills.openView(bill) },
                { label: 'Edit', onClick: () => bills.openEdit(bill) },
                { label: 'Print Bill', onClick: () => printBillPdf(bill._id) },
                {
                  label: 'Download Word (DOCX)',
                  onClick: () => downloadBillDocx(bill._id, bill.code),
                },
                {
                  label: `Mark as ${bill.status === 'PAID' ? 'Unpaid' : 'Paid'}`,
                  onClick: () => bills.togglePaymentStatus(bill),
                },
                {
                  label: 'Delete Permanently',
                  color: 'error',
                  dividerBefore: true,
                  onClick: () => bills.openErase(bill._id),
                },
              ]}
            />
          </Stack>
        );
      },
    },
  ];
};
