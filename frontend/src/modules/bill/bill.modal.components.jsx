import {
  Box,
  Button,
  Chip,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';

const statusColorMap = {
  UNPAID: 'warning',
  PAID: 'primary',
  CANCELLED: 'error',
};

const formatMoney = (val) => `₹${Number(val || 0).toFixed(2)}`;

export const View = ({ bill, closeModal } = {}) => {
  const isCredit = bill?.paymentMethod === 'CREDIT';
  const branchName = typeof bill?.branch === 'object' ? bill.branch?.name : null;
  const branchCode = typeof bill?.branch === 'object' ? bill.branch?.code : null;
  const deptName = typeof bill?.department === 'object' ? bill.department?.name : null;
  const deptCode = typeof bill?.department === 'object' ? bill.department?.code : null;
  const createdByName = typeof bill?.createdBy === 'object' ? bill.createdBy?.name : null;
  const linkedOrderCode =
    (typeof bill?.eventOrder === 'object' && bill.eventOrder?.code) ||
    (typeof bill?.xeroxOrder === 'object' && bill.xeroxOrder?.code) ||
    (typeof bill?.order === 'object' && bill.order?.code) ||
    null;

  return (
    <>
      <DialogTitle>
        <Stack direction="row" flexWrap="wrap" alignItems="center" justifyContent="space-between" spacing={1}>
          <Stack direction="row" alignItems="center" spacing={1}>
            <ReceiptLongOutlinedIcon color="primary" fontSize="small" />
            <Typography variant="h6" fontWeight={700}>
              Bill {bill?.code || '-'}
            </Typography>
          </Stack>
          <Stack direction="row" spacing={1}>
            {bill?.paymentMethod && (
              <Chip
                size="small"
                label={bill.paymentMethod}
                sx={{ fontFamily: 'monospace', textTransform: 'uppercase' }}
              />
            )}
            <Chip
              size="small"
              label={bill?.status || 'UNKNOWN'}
              color={statusColorMap[bill?.status] || 'default'}
              variant={bill?.status === 'PAID' ? 'filled' : 'outlined'}
            />
          </Stack>
        </Stack>

        <Stack direction="row" flexWrap="wrap" spacing={2} useFlexGap sx={{ mt: 1 }}>
          <Stack direction="row" alignItems="center" spacing={0.5}>
            <CalendarTodayOutlinedIcon sx={{ fontSize: 14 }} color="action" />
            <Typography variant="caption" color="text.secondary">
              {bill?.createdAt ? new Date(bill.createdAt).toLocaleString() : '-'}
            </Typography>
          </Stack>
          {createdByName && (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <PersonOutlineOutlinedIcon sx={{ fontSize: 14 }} color="action" />
              <Typography variant="caption" color="text.secondary">
                Billed by {createdByName}
              </Typography>
            </Stack>
          )}
          {linkedOrderCode && (
            <Stack direction="row" alignItems="center" spacing={0.5}>
              <DescriptionOutlinedIcon sx={{ fontSize: 14 }} color="primary" />
              <Typography variant="caption" color="primary.main" sx={{ fontFamily: 'monospace' }}>
                Order: {linkedOrderCode}
              </Typography>
            </Stack>
          )}
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 6 }}>
                <Stack direction="row" alignItems="center" spacing={0.5}>
                  <CreditCardOutlinedIcon sx={{ fontSize: 14 }} color="action" />
                  <Typography variant="caption" color="text.secondary">
                    Payment Type
                  </Typography>
                </Stack>
                <Typography variant="body2" fontWeight={600} sx={{ mt: 0.5 }}>
                  {bill?.paymentMethod || '-'}
                </Typography>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Payment Status
                </Typography>
                <Box sx={{ mt: 0.5 }}>
                  <Chip
                    size="small"
                    label={bill?.status || '-'}
                    color={statusColorMap[bill?.status] || 'default'}
                    variant={bill?.status === 'PAID' ? 'filled' : 'outlined'}
                  />
                </Box>
              </Grid>
            </Grid>
          </Paper>

          {(isCredit || branchName || deptName) && (
            <Paper variant="outlined" sx={{ p: 2, borderColor: 'primary.light' }}>
              <Grid container spacing={2}>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <AccountTreeOutlinedIcon sx={{ fontSize: 14 }} color="primary" />
                    <Typography variant="caption" color="text.secondary">
                      Branch
                    </Typography>
                  </Stack>
                  <Typography variant="body2" fontWeight={500} sx={{ mt: 0.5 }}>
                    {branchName || 'N/A'}
                    {branchCode && (
                      <Box
                        component="span"
                        sx={{ ml: 0.75, fontSize: '0.75rem', fontFamily: 'monospace', color: 'text.secondary' }}
                      >
                        ({branchCode})
                      </Box>
                    )}
                  </Typography>
                </Grid>
                <Grid size={{ xs: 12, sm: 6 }}>
                  <Stack direction="row" alignItems="center" spacing={0.5}>
                    <ApartmentOutlinedIcon sx={{ fontSize: 14 }} color="primary" />
                    <Typography variant="caption" color="text.secondary">
                      Department
                    </Typography>
                  </Stack>
                  <Typography variant="body2" fontWeight={500} sx={{ mt: 0.5 }}>
                    {deptName || 'N/A'}
                    {deptCode && (
                      <Box
                        component="span"
                        sx={{ ml: 0.75, fontSize: '0.75rem', fontFamily: 'monospace', color: 'text.secondary' }}
                      >
                        ({deptCode})
                      </Box>
                    )}
                  </Typography>
                </Grid>
              </Grid>
            </Paper>
          )}

          {bill?.remarks && (
            <Paper variant="outlined" sx={{ px: 2, py: 1, bgcolor: 'action.hover' }}>
              <Typography variant="caption">
                <Box component="span" fontWeight={600} color="text.secondary">
                  Remarks:{' '}
                </Box>
                {bill.remarks}
              </Typography>
            </Paper>
          )}

          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell>Item</TableCell>
                  <TableCell align="right">Qty</TableCell>
                  <TableCell align="right">Rate</TableCell>
                  <TableCell align="right">Total</TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {bill?.items?.length > 0 ? (
                  bill.items.map((item, i) => (
                    <TableRow key={item._id || item.id || i} hover>
                      <TableCell sx={{ fontWeight: 500 }}>{item.name}</TableCell>
                      <TableCell align="right" sx={{ color: 'text.secondary' }}>
                        {item.quantity}
                      </TableCell>
                      <TableCell align="right" sx={{ color: 'text.secondary' }}>
                        {formatMoney(item.price)}
                      </TableCell>
                      <TableCell align="right" sx={{ fontWeight: 500 }}>
                        {formatMoney(item.total)}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      No items found in this bill.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Paper variant="outlined" sx={{ width: { xs: '100%', sm: 288 }, p: 2 }}>
              <Stack spacing={1}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">
                    Subtotal
                  </Typography>
                  <Typography variant="body2">{formatMoney(bill?.subtotal)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="success.main">
                    Discount
                  </Typography>
                  <Typography variant="body2" color="success.main">
                    - {formatMoney(bill?.discount)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="warning.main">
                    Tax
                  </Typography>
                  <Typography variant="body2" color="warning.main">
                    + {formatMoney(bill?.tax)}
                  </Typography>
                </Stack>
                <Divider />
                <Stack direction="row" justifyContent="space-between" alignItems="baseline">
                  <Typography variant="subtitle1" fontWeight={700}>
                    Total
                  </Typography>
                  <Typography variant="subtitle1" fontWeight={700} color="primary.main">
                    {formatMoney(bill?.total)}
                  </Typography>
                </Stack>
              </Stack>
            </Paper>
          </Box>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" onClick={closeModal}>
          Close
        </Button>
      </DialogActions>
    </>
  );
};
View.isMui = true;
View.maxWidth = 'md';

export const Erase = ({ id, submitFn, closeModal }) => (
  <>
    <DialogTitle>Are you sure?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        <strong>Note:</strong> This operation is Permenent Delete. All the data related to this
        bill will be lost.
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="error"
        onClick={() => {
          submitFn(id);
          closeModal();
        }}
      >
        Delete Permanently
      </Button>
    </DialogActions>
  </>
);
Erase.isMui = true;
Erase.maxWidth = 'xs';
