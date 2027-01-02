import { useState, useEffect, useMemo } from 'react';
import {
  Autocomplete,
  Box,
  Button,
  Checkbox,
  Chip,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import VisibilityOutlinedIcon from '@mui/icons-material/VisibilityOutlined';
import { useLoader } from '@/core/hooks/useLoader';
import { notify as toast } from '@/core/contexts/toast.context';
import { useUI } from '@/core/contexts/ui.context';
import { modals as billModals } from '../bill/bill.modals';
import { useDepartmentStore } from '@/modules/department/department.store';

export const Create = ({ closeModal, exported }) => {
  const { openModal } = useUI();
  const { user } = exported || {};
  const [departments, setDepartments] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState('');
  const [selectedDeptId, setSelectedDeptId] = useState('');

  const [unpaidBills, setUnpaidBills] = useState([]);
  const [loadingBills, setLoadingBills] = useState(false);
  const [selectedBillIds, setSelectedBillIds] = useState([]);
  const [amount, setAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('CASH');
  const [otherPaymentMethod, setOtherPaymentMethod] = useState('');
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const isDeptAdmin = user?.role === 'department_admin';
  const isShopOrSuper = user?.role === 'shop_admin' || user?.role === 'super_admin';
  const userDeptId = user?.department?._id || user?.department;

  const { createPreset } = useLoader();
  const loadDepartmentsPreset = createPreset(exported?.departments);

  useEffect(() => {
    if (exported?.departments) {
      loadDepartmentsPreset();
    }
  }, []);

  const allDepts = useDepartmentStore((s) => s.list);
  const loadingDepts = useDepartmentStore((s) => s.loading.getAll);

  const branches = useMemo(() => {
    const map = new Map();
    for (const d of allDepts) {
      const b = d.branch;
      const bId = typeof b === 'object' ? b?._id || b?.id : b;
      if (!bId) continue;
      if (!map.has(String(bId))) {
        map.set(String(bId), {
          _id: String(bId),
          name: typeof b === 'object' ? b.name || String(bId) : String(bId),
          code: typeof b === 'object' ? b.code || '' : '',
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [allDepts]);

  const selectedBranchDetails = useMemo(
    () => branches.find((b) => String(b._id) === String(selectedBranchId)) || null,
    [branches, selectedBranchId]
  );

  useEffect(() => {
    if (allDepts.length > 0) {
      const filtered = allDepts.filter((d) => {
        if (isShopOrSuper) {
          if (!selectedBranchId) return false;
          const dBranch = d.branch?._id || d.branch;
          return String(dBranch) === String(selectedBranchId);
        }
        if (user?.role === 'branch_admin' || user?.role === 'manager') {
          const uBranch = user.branch?._id || user.branch;
          const dBranch = d.branch?._id || d.branch;
          return String(uBranch) === String(dBranch);
        }
        if (isDeptAdmin) {
          return String(d._id) === String(userDeptId);
        }
        return false;
      });
      setDepartments(filtered);
      if (isDeptAdmin && filtered.length > 0 && !selectedDeptId) {
        setSelectedDeptId(String(filtered[0]._id));
      }
    }
  }, [allDepts, user, isDeptAdmin, isShopOrSuper, selectedBranchId, userDeptId]);

  useEffect(() => {
    if (!selectedDeptId) {
      setUnpaidBills([]);
      setSelectedBillIds([]);
      setAmount(0);
      return;
    }
    const loadUnpaidBills = async () => {
      try {
        setLoadingBills(true);
        const data = await exported.bills.crud.getAll(
          {
            department: selectedDeptId,
            paymentMethod: 'CREDIT',
            status: 'UNPAID',
            full: true,
          },
          { __options: { skipStore: true } }
        );
        setUnpaidBills(data || []);
        setSelectedBillIds([]);
        setAmount(0);
      } catch (err) {
        console.error('Error loading bills in modal:', err);
      } finally {
        setLoadingBills(false);
      }
    };
    if (exported?.bills) loadUnpaidBills();
  }, [selectedDeptId, exported]);

  const handleToggleBill = (billId) => {
    setSelectedBillIds((prev) => {
      const next = prev.includes(billId)
        ? prev.filter((id) => id !== billId)
        : [...prev, billId];
      const sum = unpaidBills
        .filter((b) => next.includes(b._id))
        .reduce((s, b) => s + (b.total || 0), 0);
      setAmount(sum);
      return next;
    });
  };

  const handleToggleAll = () => {
    if (selectedBillIds.length === unpaidBills.length) {
      setSelectedBillIds([]);
      setAmount(0);
    } else {
      const allIds = unpaidBills.map((b) => b._id);
      setSelectedBillIds(allIds);
      const sum = unpaidBills.reduce((s, b) => s + (b.total || 0), 0);
      setAmount(sum);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedDeptId) {
      toast.error('Please select a department');
      return;
    }
    if (selectedBillIds.length === 0) {
      toast.error('Please select at least one bill to clear');
      return;
    }

    const billsTotal = unpaidBills
      .filter((b) => selectedBillIds.includes(b._id))
      .reduce((sum, b) => sum + (b.total || 0), 0);

    if (amount < billsTotal) {
      toast.error(`Amount must be at least ${billsTotal.toLocaleString()} INR`);
      return;
    }

    if (paymentMethod === 'OTHER' && !otherPaymentMethod.trim()) {
      toast.error('Please specify the other payment method');
      return;
    }

    try {
      setSubmitting(true);
      await exported.departments.clearCredit(selectedDeptId, {
        billIds: selectedBillIds,
        amount,
        paymentMethod,
        otherPaymentMethod:
          paymentMethod === 'OTHER' ? otherPaymentMethod.trim() : undefined,
        remarks,
      });
      toast.success('Payment recorded successfully!');
      closeModal();
      exported?.fetch?.();
    } catch (err) {
      toast.error(err.message || 'Failed to settle credit');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedDeptDetails = useMemo(
    () => departments.find((d) => String(d._id) === String(selectedDeptId)) || null,
    [departments, selectedDeptId]
  );

  const selectedBillsSum = useMemo(
    () =>
      unpaidBills
        .filter((b) => selectedBillIds.includes(b._id))
        .reduce((s, b) => s + (b.total || 0), 0),
    [unpaidBills, selectedBillIds]
  );

  const excess = Math.max(0, amount - selectedBillsSum);
  const formatCurrency = (amt) => `${(amt || 0).toLocaleString()} INR`;
  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1}>
          <CreditCardOutlinedIcon color="primary" />
          <Typography variant="h6" fontWeight={800}>
            Create New Credit Payment
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Clear outstanding bills for a department. Excess payments increase the credit balance.
        </Typography>
      </DialogTitle>

      <form onSubmit={handleSubmit}>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            {isShopOrSuper && (
              <Box>
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={700}
                  sx={{ textTransform: 'uppercase', display: 'block', mb: 0.75 }}
                >
                  Branch
                </Typography>
                {loadingDepts ? (
                  <Skeleton variant="rounded" height={40} />
                ) : (
                  <Autocomplete
                    size="small"
                    options={branches}
                    value={selectedBranchDetails}
                    getOptionLabel={(b) =>
                      b ? `${b.name}${b.code ? ` (${b.code})` : ''}` : ''
                    }
                    isOptionEqualToValue={(opt, val) => String(opt._id) === String(val?._id)}
                    onChange={(_, val) => {
                      setSelectedBranchId(val?._id || '');
                      setSelectedDeptId('');
                    }}
                    renderInput={(params) => (
                      <TextField {...params} placeholder="Select branch..." />
                    )}
                  />
                )}
              </Box>
            )}

            <Box>
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ textTransform: 'uppercase', display: 'block', mb: 0.75 }}
              >
                Department
              </Typography>
              {loadingDepts ? (
                <Skeleton variant="rounded" height={40} />
              ) : !isDeptAdmin ? (
                <Autocomplete
                  size="small"
                  options={departments}
                  value={selectedDeptDetails}
                  getOptionLabel={(d) => (d ? `${d.name} (${d.code})` : '')}
                  isOptionEqualToValue={(opt, val) => String(opt._id) === String(val?._id)}
                  onChange={(_, val) => setSelectedDeptId(val?._id || '')}
                  renderOption={(props, d) => {
                    const { key, ...other } = props;
                    return (
                      <Box
                        component="li"
                        key={key}
                        {...other}
                        sx={{ display: 'flex', justifyContent: 'space-between !important', width: '100%' }}
                      >
                        <Typography variant="body2" fontWeight={600}>
                          {d.name} ({d.code})
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                          Balance: {formatCurrency(d.outstandingCredit)}
                        </Typography>
                      </Box>
                    );
                  }}
                  renderInput={(params) => (
                    <TextField {...params} placeholder="Select department..." />
                  )}
                />
              ) : (
                <Paper variant="outlined" sx={{ px: 1.5, py: 1, bgcolor: 'action.hover' }}>
                  <Typography variant="body2" fontWeight={600}>
                    {selectedDeptDetails?.name} (Code: {selectedDeptDetails?.code})
                  </Typography>
                </Paper>
              )}
            </Box>

            {selectedDeptDetails && (
              <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
                <Grid container spacing={2}>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      Outstanding Balance:
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={800} color="warning.dark">
                      {formatCurrency(selectedDeptDetails.outstandingCredit)}
                    </Typography>
                  </Grid>
                  <Grid size={{ xs: 6 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                      Credit Balance:
                    </Typography>
                    <Typography variant="subtitle2" fontWeight={700}>
                      {formatCurrency(selectedDeptDetails.creditBalance)}
                    </Typography>
                  </Grid>
                </Grid>
              </Paper>
            )}

            {selectedDeptId && (
              <Box>
                <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1 }}>
                  <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ textTransform: 'uppercase' }}>
                    Select Bills to Settle
                  </Typography>
                  {unpaidBills.length > 0 && (
                    <Button size="small" variant="text" onClick={handleToggleAll}>
                      {selectedBillIds.length === unpaidBills.length ? 'Deselect All' : 'Select All'}
                    </Button>
                  )}
                </Stack>

                {loadingBills ? (
                  <Typography variant="caption" color="text.secondary">
                    Loading unpaid credit invoices...
                  </Typography>
                ) : unpaidBills.length === 0 ? (
                  <Paper variant="outlined" sx={{ py: 3, textAlign: 'center', borderStyle: 'dashed' }}>
                    <Typography variant="caption" color="text.secondary">
                      No unpaid credit bills found for this department.
                    </Typography>
                  </Paper>
                ) : (
                  <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 200 }}>
                    <Table size="small" stickyHeader>
                      <TableHead>
                        <TableRow>
                          <TableCell align="center" sx={{ width: 48 }} />
                          <TableCell>Code</TableCell>
                          <TableCell>Date</TableCell>
                          <TableCell align="right">Amount</TableCell>
                          <TableCell align="center" sx={{ width: 56 }}>
                            Actions
                          </TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {unpaidBills.map((bill) => (
                          <TableRow
                            key={bill._id}
                            hover
                            onClick={() => handleToggleBill(bill._id)}
                            sx={{ cursor: 'pointer' }}
                          >
                            <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                              <Checkbox
                                size="small"
                                checked={selectedBillIds.includes(bill._id)}
                                onChange={() => handleToggleBill(bill._id)}
                              />
                            </TableCell>
                            <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.75rem' }}>
                              {bill.code}
                            </TableCell>
                            <TableCell sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                              {formatDate(bill.createdAt)}
                            </TableCell>
                            <TableCell align="right" sx={{ fontWeight: 600 }}>
                              {formatCurrency(bill.total)}
                            </TableCell>
                            <TableCell align="center" onClick={(e) => e.stopPropagation()}>
                              <Tooltip title="View Bill Details">
                                <IconButton
                                  size="small"
                                  color="primary"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    openModal(billModals.view, { bill });
                                  }}
                                >
                                  <VisibilityOutlinedIcon fontSize="small" />
                                </IconButton>
                              </Tooltip>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </TableContainer>
                )}
              </Box>
            )}

            {selectedBillIds.length > 0 && (
              <>
                <Divider />
                <Grid container spacing={2}>
                  <Grid size={{ xs: 12, md: 6 }}>
                    <TextField
                      fullWidth
                      size="small"
                      type="number"
                      label="Payment Amount Given"
                      slotProps={{ htmlInput: { min: selectedBillsSum } }}
                      value={amount}
                      onChange={(e) => setAmount(Number(e.target.value))}
                      helperText={
                        excess > 0
                          ? `Sum: ${formatCurrency(selectedBillsSum)} (+${formatCurrency(excess)} excess added to balance)`
                          : `Sum of selected bills: ${formatCurrency(selectedBillsSum)}`
                      }
                    />
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <FormControl fullWidth size="small">
                      <InputLabel id="credit-method-label">Payment Method</InputLabel>
                      <Select
                        labelId="credit-method-label"
                        label="Payment Method"
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                      >
                        <MenuItem value="CASH">CASH</MenuItem>
                        <MenuItem value="UPI">UPI</MenuItem>
                        <MenuItem value="OTHER">OTHER</MenuItem>
                      </Select>
                    </FormControl>
                  </Grid>
                </Grid>

                {paymentMethod === 'OTHER' && (
                  <TextField
                    fullWidth
                    size="small"
                    label="Specify Other Payment Method"
                    value={otherPaymentMethod}
                    onChange={(e) => setOtherPaymentMethod(e.target.value)}
                    placeholder="e.g. Cheque, Bank Transfer, Card"
                  />
                )}

                <TextField
                  fullWidth
                  size="small"
                  multiline
                  minRows={2}
                  label="Remarks"
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  placeholder="Payment confirmation details (optional)"
                />
              </>
            )}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button type="button" variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={submitting || selectedBillIds.length === 0}
          >
            {submitting ? 'Processing...' : 'Record Clearance'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;
Create.maxWidth = 'md';

export const ViewBills = ({ closeModal, payment }) => {
  const { openModal } = useUI();
  const formatCurrency = (amt) => `${(Number(amt) || 0).toLocaleString()} INR`;
  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const billItems = Array.isArray(payment?.bills) ? payment.bills : [];
  const billsTotal = billItems.reduce(
    (s, b) => s + (typeof b === 'object' && b !== null ? Number(b.total) || 0 : 0),
    0
  );
  const excess = Math.max(0, (Number(payment?.amount) || 0) - billsTotal);
  const departmentName =
    typeof payment?.department === 'object'
      ? payment?.department?.name || 'Unknown Department'
      : payment?.department || 'Unknown Department';
  const paidByName =
    typeof payment?.paidBy === 'object'
      ? payment?.paidBy?.name || payment?.paidBy?.login_id || '-'
      : payment?.paidBy || '-';
  const methodLabel =
    payment?.paymentMethod === 'OTHER' && payment?.otherPaymentMethod
      ? payment.otherPaymentMethod.toUpperCase()
      : payment?.paymentMethod || '-';

  return (
    <>
      <DialogTitle>
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
            <ApartmentOutlinedIcon color="primary" />
            <Typography variant="h6" fontWeight={800}>
              Settlement Details: {departmentName}
            </Typography>
          </Stack>
          {payment?.paymentMethod && (
            <Chip size="small" label={methodLabel} variant="outlined" />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Cleared on {formatDate(payment?.date || payment?.createdAt)} by{' '}
          <Box component="span" fontWeight={600} color="text.primary">
            {paidByName}
          </Box>
          .
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
            <Grid container spacing={2}>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block' }}>
                  Amount Paid (Gave)
                </Typography>
                <Typography variant="h6" fontWeight={800} color="success.main">
                  {formatCurrency(payment?.amount)}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block' }}>
                  Bills Cleared (Received)
                </Typography>
                <Typography variant="h6" fontWeight={700}>
                  {formatCurrency(billsTotal)}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block' }}>
                  Credit Balance Addition
                </Typography>
                <Typography variant="h6" fontWeight={700} color="warning.main">
                  {formatCurrency(excess)}
                </Typography>
              </Grid>
            </Grid>
          </Paper>

          <TableContainer component={Paper} variant="outlined">
            <Table size="small">
              <TableHead>
                <TableRow sx={{ bgcolor: 'action.hover' }}>
                  <TableCell>Bill Code</TableCell>
                  <TableCell>Created Date</TableCell>
                  <TableCell>Created By</TableCell>
                  <TableCell>Payment Status</TableCell>
                  <TableCell align="right">Amount</TableCell>
                  <TableCell align="center" sx={{ width: 64 }}>
                    Actions
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {billItems.length > 0 ? (
                  billItems.map((bill, idx) => {
                    const isBillObj = typeof bill === 'object' && bill !== null;
                    const billId = isBillObj ? bill._id || bill.id || idx : bill;
                    const createdByName =
                      isBillObj && typeof bill.createdBy === 'object' && bill.createdBy !== null
                        ? bill.createdBy.name || bill.createdBy.login_id || 'Staff'
                        : 'Staff';
                    const billStatus = isBillObj ? bill.status || 'UNKNOWN' : 'ID ONLY';

                    return (
                      <TableRow key={billId}>
                        <TableCell sx={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.75rem' }}>
                          {isBillObj ? bill.code || '-' : String(bill)}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                          {isBillObj ? formatDate(bill.createdAt) : '-'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                          {createdByName}
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            color={
                              billStatus === 'PAID'
                                ? 'success'
                                : billStatus === 'CANCELLED'
                                  ? 'error'
                                  : 'warning'
                            }
                            variant="outlined"
                            label={billStatus}
                          />
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600 }}>
                          {formatCurrency(isBillObj ? bill.total : 0)}
                        </TableCell>
                        <TableCell align="center">
                          {isBillObj && (
                            <Tooltip title="View Bill Details">
                              <IconButton
                                size="small"
                                color="primary"
                                aria-label={`View bill ${bill.code || idx + 1}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openModal(billModals.view, { bill });
                                }}
                              >
                                <VisibilityOutlinedIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                        </TableCell>
                      </TableRow>
                    );
                  })
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 3, color: 'text.secondary' }}>
                      No bills linked to this transaction.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {payment?.remarks && (
            <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
              <Typography variant="caption" fontWeight={700} color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                Remarks
              </Typography>
              <Typography variant="caption">{payment.remarks}</Typography>
            </Paper>
          )}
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
ViewBills.isMui = true;
ViewBills.maxWidth = 'md';
