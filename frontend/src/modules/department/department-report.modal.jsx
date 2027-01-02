import { useState, useEffect } from 'react';
import {
  Box,
  Button,
  Chip,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tabs,
  TextField,
  Typography,
} from '@mui/material';
import PrintOutlinedIcon from '@mui/icons-material/PrintOutlined';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import RotateLeftOutlinedIcon from '@mui/icons-material/RotateLeftOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import LayersOutlinedIcon from '@mui/icons-material/LayersOutlined';
import CheckCircleOutlineOutlinedIcon from '@mui/icons-material/CheckCircleOutlineOutlined';
import AccessTimeOutlinedIcon from '@mui/icons-material/AccessTimeOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import api, { downloadDocx, printPdf } from '@/core/api/api.service';
import { notify as toast } from '@/core/contexts/toast.context';

export const DepartmentReportModal = ({ department, departmentId, closeModal }) => {
  const deptId =
    departmentId ||
    (typeof department === 'object' ? department?._id || department?.id : department);

  const [loading, setLoading] = useState(false);
  const [downloadingDocx, setDownloadingDocx] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [report, setReport] = useState(null);
  const [tab, setTab] = useState('shops');

  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [status, setStatus] = useState('ALL');

  const fetchReport = async () => {
    if (!deptId) return;
    setLoading(true);
    try {
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;
      if (status && status !== 'ALL') params.status = status;

      const res = await api.get(`/bills/department/${deptId}/report`, { params });
      setReport(res.data?.data || null);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to load department report');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReport();
  }, [deptId]);

  const handleResetFilters = () => {
    setFrom('');
    setTo('');
    setStatus('ALL');
  };

  const handleDownloadDocx = async () => {
    if (!deptId) return;
    setDownloadingDocx(true);
    try {
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;
      if (status && status !== 'ALL') params.status = status;

      const deptCode = report?.department?.code || 'report';
      await downloadDocx(
        `/bills/department/${deptId}/report/docx`,
        `department-report-${deptCode}.docx`,
        { params }
      );
      toast.success('Department report DOCX downloaded');
    } catch {
      toast.error('Failed to download report DOCX');
    } finally {
      setDownloadingDocx(false);
    }
  };

  const handlePrint = async () => {
    if (!deptId) return;
    setPrinting(true);
    try {
      const params = {};
      if (from) params.from = from;
      if (to) params.to = to;
      if (status && status !== 'ALL') params.status = status;

      await printPdf(`/bills/department/${deptId}/report/pdf`, { params });
    } catch {
      toast.error('Failed to open report print preview');
    } finally {
      setPrinting(false);
    }
  };

  const deptData = report?.department || (typeof department === 'object' ? department : {});
  const summary = report?.summary || {};
  const shopBreakdown = report?.shopBreakdown || [];
  const itemBreakdown = report?.itemBreakdown || [];
  const bills = report?.bills || [];

  const formatCurrency = (amt) =>
    `₹${Number(amt || 0).toLocaleString('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  return (
    <>
      <DialogTitle sx={{ pb: 1.5 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems={{ xs: 'flex-start', sm: 'center' }}
          justifyContent="space-between"
          spacing={1.5}
        >
          <Box>
            <Stack direction="row" alignItems="center" spacing={1}>
              <ReceiptLongOutlinedIcon color="primary" fontSize="small" />
              <Typography variant="h6" fontWeight={700}>
                Department Billing & Item Report
              </Typography>
            </Stack>
            <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
              <Box component="span" fontWeight={600} color="text.primary">
                {deptData.name || 'Department'}
              </Box>
              {deptData.code && (
                <Box component="span" color="primary.main" sx={{ ml: 0.75 }}>
                  ({deptData.code})
                </Box>
              )}
              {deptData.branch?.name && (
                <Box component="span" sx={{ ml: 1 }}>
                  · Branch: {deptData.branch.name}
                </Box>
              )}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1}>
            <Button
              variant="outlined"
              size="small"
              startIcon={<PrintOutlinedIcon fontSize="small" />}
              onClick={handlePrint}
              disabled={printing || loading}
            >
              {printing ? 'Preparing...' : 'Print Report'}
            </Button>
            <Button
              variant="outlined"
              size="small"
              startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
              onClick={handleDownloadDocx}
              disabled={downloadingDocx || loading}
            >
              {downloadingDocx ? 'Exporting...' : 'Download DOCX'}
            </Button>
          </Stack>
        </Stack>

        <Stack direction="row" flexWrap="wrap" alignItems="center" spacing={1.5} useFlexGap sx={{ pt: 2 }}>
          <TextField
            size="small"
            type="date"
            label="From"
            slotProps={{ inputLabel: { shrink: true } }}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            sx={{ width: 150 }}
          />
          <TextField
            size="small"
            type="date"
            label="To"
            slotProps={{ inputLabel: { shrink: true } }}
            value={to}
            onChange={(e) => setTo(e.target.value)}
            sx={{ width: 150 }}
          />
          <FormControl size="small" sx={{ minWidth: 130 }}>
            <InputLabel id="report-status-label">Status</InputLabel>
            <Select
              labelId="report-status-label"
              label="Status"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              <MenuItem value="ALL">All Bills</MenuItem>
              <MenuItem value="PAID">Paid</MenuItem>
              <MenuItem value="UNPAID">Unpaid</MenuItem>
            </Select>
          </FormControl>

          <Button variant="contained" size="small" onClick={fetchReport} disabled={loading}>
            Apply Filter
          </Button>
          {(from || to || status !== 'ALL') && (
            <Button
              variant="text"
              size="small"
              startIcon={<RotateLeftOutlinedIcon fontSize="small" />}
              onClick={handleResetFilters}
            >
              Reset
            </Button>
          )}
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        {loading ? (
          <Box sx={{ py: 6, textAlign: 'center' }}>
            <Typography variant="body2" color="text.secondary">
              Generating department report...
            </Typography>
          </Box>
        ) : (
          <Stack spacing={2.5}>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6, sm: 2.4 }}>
                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      TOTAL BILLS
                    </Typography>
                    <ReceiptLongOutlinedIcon sx={{ fontSize: 16 }} color="action" />
                  </Stack>
                  <Typography variant="h6" fontWeight={700}>
                    {summary.totalBills || 0}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    All logged bills
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 6, sm: 2.4 }}>
                <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                      TOTAL ITEMS
                    </Typography>
                    <LayersOutlinedIcon sx={{ fontSize: 16 }} color="action" />
                  </Stack>
                  <Typography variant="h6" fontWeight={700}>
                    {summary.totalItemsCount || 0}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Total units billed
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 6, sm: 2.4 }}>
                <Paper variant="outlined" sx={{ p: 1.5, borderColor: 'success.light' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                    <Typography variant="caption" color="success.main" fontWeight={600}>
                      PAID BILLS
                    </Typography>
                    <CheckCircleOutlineOutlinedIcon sx={{ fontSize: 16 }} color="success" />
                  </Stack>
                  <Typography variant="h6" fontWeight={700} color="success.dark">
                    {formatCurrency(summary.paidBillsTotal)}
                  </Typography>
                  <Typography variant="caption" color="success.main">
                    {summary.paidBillsCount || 0} bills settled
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 6, sm: 2.4 }}>
                <Paper variant="outlined" sx={{ p: 1.5, borderColor: 'warning.light' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                    <Typography variant="caption" color="warning.main" fontWeight={600}>
                      UNPAID DUES
                    </Typography>
                    <AccessTimeOutlinedIcon sx={{ fontSize: 16 }} color="warning" />
                  </Stack>
                  <Typography variant="h6" fontWeight={700} color="warning.dark">
                    {formatCurrency(summary.unpaidBillsTotal)}
                  </Typography>
                  <Typography variant="caption" color="warning.main">
                    {summary.unpaidBillsCount || 0} bills pending
                  </Typography>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, sm: 2.4 }}>
                <Paper variant="outlined" sx={{ p: 1.5, borderColor: 'primary.light' }}>
                  <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 0.5 }}>
                    <Typography variant="caption" color="primary.main" fontWeight={600}>
                      TOTAL SPEND
                    </Typography>
                    <MonetizationOnOutlinedIcon sx={{ fontSize: 16 }} color="primary" />
                  </Stack>
                  <Typography variant="h6" fontWeight={700} color="primary.main">
                    {formatCurrency(summary.totalAmount)}
                  </Typography>
                  <Typography variant="caption" color="primary.main">
                    Cumulative spend
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            <Box>
              <Tabs value={tab} onChange={(_, val) => setTab(val)} sx={{ borderBottom: 1, borderColor: 'divider' }}>
                <Tab
                  value="shops"
                  icon={<StorefrontOutlinedIcon fontSize="small" />}
                  iconPosition="start"
                  label={`Counters (${shopBreakdown.length})`}
                />
                <Tab
                  value="items"
                  icon={<LayersOutlinedIcon fontSize="small" />}
                  iconPosition="start"
                  label={`Item Counts (${itemBreakdown.length})`}
                />
                <Tab
                  value="bills"
                  icon={<ReceiptLongOutlinedIcon fontSize="small" />}
                  iconPosition="start"
                  label={`Bills (${bills.length})`}
                />
              </Tabs>

              {tab === 'shops' && (
                <TableContainer component={Paper} variant="outlined" sx={{ mt: 1.5 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'action.hover' }}>
                        <TableCell>Service Counter / Shop</TableCell>
                        <TableCell align="right">Bills</TableCell>
                        <TableCell align="right">Items Qty</TableCell>
                        <TableCell align="right">Paid</TableCell>
                        <TableCell align="right">Unpaid</TableCell>
                        <TableCell align="right">Total Spend</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {shopBreakdown.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                            No service counters found for this department.
                          </TableCell>
                        </TableRow>
                      ) : (
                        shopBreakdown.map((s) => (
                          <TableRow key={s.shopId}>
                            <TableCell sx={{ fontWeight: 600 }}>
                              <Stack direction="row" alignItems="center" spacing={1}>
                                <StorefrontOutlinedIcon sx={{ fontSize: 16 }} color="action" />
                                <span>{s.shopName}</span>
                              </Stack>
                            </TableCell>
                            <TableCell align="right">{s.billsCount}</TableCell>
                            <TableCell align="right" sx={{ color: 'text.secondary' }}>
                              {s.itemsCount}
                            </TableCell>
                            <TableCell align="right" sx={{ color: 'success.main', fontWeight: 500 }}>
                              {formatCurrency(s.paidAmount)}
                            </TableCell>
                            <TableCell align="right" sx={{ color: 'warning.main', fontWeight: 500 }}>
                              {formatCurrency(s.unpaidAmount)}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {formatCurrency(s.totalAmount)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              {tab === 'items' && (
                <TableContainer component={Paper} variant="outlined" sx={{ mt: 1.5 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'action.hover' }}>
                        <TableCell align="center" sx={{ width: 48 }}>#</TableCell>
                        <TableCell>Particulars / Item</TableCell>
                        <TableCell>Type</TableCell>
                        <TableCell align="right">Total Quantity</TableCell>
                        <TableCell align="right">Invoices</TableCell>
                        <TableCell align="right">Total Spent</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {itemBreakdown.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                            No item records found in this range.
                          </TableCell>
                        </TableRow>
                      ) : (
                        itemBreakdown.map((item, idx) => (
                          <TableRow key={idx}>
                            <TableCell align="center" sx={{ color: 'text.secondary' }}>
                              {idx + 1}
                            </TableCell>
                            <TableCell sx={{ fontWeight: 500 }}>{item.name}</TableCell>
                            <TableCell>
                              <Chip label={item.type} size="small" variant="outlined" />
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                              {item.totalQuantity}
                            </TableCell>
                            <TableCell align="right" sx={{ color: 'text.secondary' }}>
                              {item.billCount}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {formatCurrency(item.totalAmount)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}

              {tab === 'bills' && (
                <TableContainer component={Paper} variant="outlined" sx={{ mt: 1.5 }}>
                  <Table size="small">
                    <TableHead>
                      <TableRow sx={{ bgcolor: 'action.hover' }}>
                        <TableCell align="center" sx={{ width: 48 }}>#</TableCell>
                        <TableCell>Bill Code</TableCell>
                        <TableCell>Date</TableCell>
                        <TableCell>Counter</TableCell>
                        <TableCell align="right">Items</TableCell>
                        <TableCell align="center">Status</TableCell>
                        <TableCell align="right">Total</TableCell>
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {bills.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                            No bills match the selected criteria.
                          </TableCell>
                        </TableRow>
                      ) : (
                        bills.map((b, idx) => (
                          <TableRow key={b._id}>
                            <TableCell align="center" sx={{ color: 'text.secondary' }}>
                              {idx + 1}
                            </TableCell>
                            <TableCell sx={{ fontWeight: 600, color: 'primary.main' }}>
                              {b.code}
                            </TableCell>
                            <TableCell sx={{ color: 'text.secondary' }}>
                              {new Date(b.createdAt).toLocaleDateString('en-IN', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                              })}
                            </TableCell>
                            <TableCell sx={{ color: 'text.secondary' }}>{b.shopName}</TableCell>
                            <TableCell align="right">{b.itemsCount}</TableCell>
                            <TableCell align="center">
                              <Chip
                                size="small"
                                label={b.status}
                                color={b.status === 'PAID' ? 'success' : 'warning'}
                                variant={b.status === 'PAID' ? 'filled' : 'outlined'}
                              />
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 700 }}>
                              {formatCurrency(b.total)}
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </TableContainer>
              )}
            </Box>
          </Stack>
        )}
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" size="small" onClick={closeModal}>
          Close
        </Button>
      </DialogActions>
    </>
  );
};
DepartmentReportModal.isMui = true;
DepartmentReportModal.maxWidth = 'lg';

export default DepartmentReportModal;
