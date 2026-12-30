import React, { useEffect } from 'react';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormControl,
  FormControlLabel,
  Grid,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
} from '@mui/material';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { useLoader } from '@/core/hooks/useLoader';
import { notify as toast } from '@/core/contexts/toast.context';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  departmentCreateSchema,
  departmentEditSchema,
} from './department.schema';
import DepartmentForm from './department.form';

export const Create = ({
  submitFn = () => {},
  closeModal = () => {},
  data,
  exported,
} = {}) => {
  const { createPreset } = useLoader();

  const form = useForm({
    resolver: zodResolver(data ? departmentEditSchema : departmentCreateSchema),
    defaultValues: data
      ? {
          code: data.code,
          name: data.name,
          branch:
            typeof data.branch === 'object' ? data.branch?._id : data.branch,
        }
      : {
          code: '',
          name: '',
          branch: '',
        },
  });

  const modal = createPreset(exported.branches);

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);

  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run,
    form,
    onSuccess: closeModal,
  });

  useEffect(() => {
    modal();
  }, []);

  return (
    <>
      <DialogTitle>
        {data ? 'Edit Department' : 'Create Department'}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Enter details of Department
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5} sx={{ pt: 0.5 }}>
            <DepartmentForm
              form={form}
              isEdit={data}
              branches={exported.branches.state}
            />
            {ErrorAlert}
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Saving the department..' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;

export const ClearCreditByBill = ({ department, exported, closeModal }) => {
  const [bills, setBills] = React.useState([]);
  const [selectedBillIds, setSelectedBillIds] = React.useState([]);
  const [fetching, setFetching] = React.useState(true);
  const [paymentMethod, setPaymentMethod] = React.useState('CASH');
  const [otherPaymentMethod, setOtherPaymentMethod] = React.useState('');
  const [remarks, setRemarks] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  useEffect(() => {
    const fetchBills = async () => {
      setFetching(true);
      try {
        const data = await exported.bills.crud.getByDepartment(department._id);
        setBills(data || []);
      } catch (err) {
        toast.error(err.message || 'Failed to load department bills');
      } finally {
        setFetching(false);
      }
    };

    if (department?._id && exported?.bills) fetchBills();
  }, [department, exported]);

  const toggleBill = (billId) => {
    setSelectedBillIds((prev) =>
      prev.includes(billId)
        ? prev.filter((id) => id !== billId)
        : [...prev, billId]
    );
  };

  const selectedBills = bills.filter((b) => selectedBillIds.includes(b._id));
  const totalAmount = selectedBills.reduce(
    (sum, b) => sum + Number(b.total || 0),
    0
  );

  const handleClearCredit = async (e) => {
    e.preventDefault();
    if (selectedBillIds.length === 0) {
      toast.error('Please select at least one bill');
      return;
    }

    if (paymentMethod === 'OTHER' && !otherPaymentMethod.trim()) {
      toast.error('Please specify the other payment method');
      return;
    }

    setLoading(true);
    try {
      const updatedDept = await exported.departments.clearCredit(department._id, {
        billIds: selectedBillIds,
        amount: totalAmount,
        paymentMethod,
        otherPaymentMethod:
          paymentMethod === 'OTHER' ? otherPaymentMethod.trim() : undefined,
        remarks,
      });

      if (exported && exported.departments) {
        exported.departments.update(department._id, updatedDept);
      }
      toast.success(`Credit cleared for ${selectedBillIds.length} bill(s)`);
      closeModal();
    } catch (err) {
      toast.error(err.message || 'Failed to clear credit');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DialogTitle>
        Clear Credit: {department?.name}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Select one or more bills raised by this department and clear their outstanding credit.
        </Typography>
      </DialogTitle>

      <form onSubmit={handleClearCredit}>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Box>
              <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ mb: 1, display: 'block' }}>
                Select Bills
              </Typography>

              {fetching ? (
                <Typography variant="body2" color="text.secondary">
                  Loading bills...
                </Typography>
              ) : bills.length === 0 ? (
                <Typography variant="caption" color="text.secondary">
                  No bills found for this department.
                </Typography>
              ) : (
                <Paper variant="outlined" sx={{ maxHeight: 240, overflowY: 'auto' }}>
                  {bills.map((bill, idx) => (
                    <Box key={bill._id}>
                      {idx > 0 && <Divider />}
                      <Box
                        sx={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          px: 1.5,
                          py: 0.75,
                          cursor: 'pointer',
                          '&:hover': { bgcolor: 'action.hover' },
                        }}
                        onClick={() => toggleBill(bill._id)}
                      >
                        <Stack direction="row" alignItems="center" spacing={1}>
                          <FormControlLabel
                            control={
                              <Checkbox
                                size="small"
                                checked={selectedBillIds.includes(bill._id)}
                                onChange={() => toggleBill(bill._id)}
                                onClick={(e) => e.stopPropagation()}
                              />
                            }
                            label={
                              <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
                                {bill.code}
                              </Typography>
                            }
                            sx={{ mr: 0 }}
                          />
                          <Chip label={bill.status} size="small" variant="outlined" />
                        </Stack>
                        <Typography variant="body2" fontWeight={600}>
                          {Number(bill.total || 0).toLocaleString()} INR
                        </Typography>
                      </Box>
                    </Box>
                  ))}
                </Paper>
              )}
            </Box>

            {selectedBillIds.length > 0 && (
              <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
                <Stack spacing={0.5}>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Bills Selected
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {selectedBillIds.length}
                    </Typography>
                  </Stack>
                  <Stack direction="row" justifyContent="space-between">
                    <Typography variant="body2" color="text.secondary">
                      Total Amount
                    </Typography>
                    <Typography variant="body2" fontWeight={600}>
                      {totalAmount.toLocaleString()} INR
                    </Typography>
                  </Stack>
                </Stack>
              </Paper>
            )}

            <FormControl fullWidth size="small">
              <InputLabel id="clear-payment-method-label">Payment Method</InputLabel>
              <Select
                labelId="clear-payment-method-label"
                label="Payment Method"
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
              >
                <MenuItem value="CASH">CASH</MenuItem>
                <MenuItem value="UPI">UPI</MenuItem>
                <MenuItem value="OTHER">OTHER</MenuItem>
              </Select>
            </FormControl>

            {paymentMethod === 'OTHER' && (
              <TextField
                fullWidth
                size="small"
                label="Specify Other Payment Method"
                placeholder="e.g. Cheque, Card"
                value={otherPaymentMethod}
                onChange={(e) => setOtherPaymentMethod(e.target.value)}
              />
            )}

            <TextField
              fullWidth
              size="small"
              label="Remarks (Optional)"
              placeholder="E.g., Bulk clearing for March bills"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button type="button" variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant="contained"
            disabled={loading || selectedBillIds.length === 0}
          >
            {loading ? 'Clearing...' : `Clear Credit (${selectedBillIds.length})`}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
ClearCreditByBill.isMui = true;

export const Delete = ({
  id,
  name,
  submitFn = () => {},
  closeModal = () => {},
}) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);

  const handleDelete = async () => {
    await run(id);
    closeModal();
  };

  return (
    <>
      <DialogTitle>
        Are you sure? {id} {name}
      </DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            This will be stored as deleted, this department record can be retrieved by Admin.
          </DialogContentText>
          {ErrorAlert}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          onClick={handleDelete}
        >
          Delete
        </Button>
      </DialogActions>
    </>
  );
};
Delete.isMui = true;

export const Erase = ({ id, submitFn, closeModal }) => (
  <>
    <DialogTitle>Are you sure?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        <strong>Note:</strong> This operation is Permenent Delete. All the data related to this
        department will be lost.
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

export const Retrieve = ({ id, submitFn, closeModal }) => (
  <>
    <DialogTitle>Are you sure?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        <strong>Note:</strong> this operation is retrieve All the data related to this department
        will be back.
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="primary"
        onClick={() => {
          submitFn(id);
          closeModal();
        }}
      >
        Retrieve
      </Button>
    </DialogActions>
  </>
);
Retrieve.isMui = true;

export const ActiveStatus = ({
  id,
  status,
  submitFn,
  closeModal,
  loading = false,
}) => {
  const actionLabel = status ? 'Deactivate' : 'Activate';

  const onConfirm = async () => {
    await submitFn(id, {
      active: !status,
    });
    closeModal();
  };

  return (
    <>
      <DialogTitle>{actionLabel} Branch</DialogTitle>
      <DialogContent>
        <DialogContentText>
          {status ? (
            <>
              This will <strong>deactivate</strong> the Branch.
              <br />
              Students will no longer be able to Join this Branch.
            </>
          ) : (
            <>
              This will <strong>activate</strong> the Branch.
              <br />
              The Branch will become available again.
            </>
          )}
        </DialogContentText>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2 }}>
        <Button variant="outlined" onClick={closeModal} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={status ? 'error' : 'primary'}
          onClick={onConfirm}
          disabled={loading}
        >
          {loading ? 'Updating...' : actionLabel}
        </Button>
      </DialogActions>
    </>
  );
};
ActiveStatus.isMui = true;

export const View = ({ department, closeModal } = {}) => {
  return (
    <>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <span>{department?.name || 'Department'}</span>
          {department?.active !== undefined && (
            <Chip
              size="small"
              label={department.active ? 'Active' : 'Inactive'}
              color={department.active ? 'primary' : 'default'}
            />
          )}
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Created on{' '}
          {department?.createdAt
            ? new Date(department.createdAt).toLocaleDateString()
            : '—'}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              ID
            </Typography>
            <Typography variant="body2" sx={{ fontFamily: 'monospace' }}>
              {department?.id || '—'}
            </Typography>
          </Box>

          <Divider />

          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={600}>
              Name
            </Typography>
            <Typography variant="body2">{department?.name || '—'}</Typography>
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

export const ManageCredit = ({ department, exported, closeModal }) => {
  const [amount, setAmount] = React.useState(department?.outstandingCredit || 0);
  const [paymentMethod, setPaymentMethod] = React.useState('CASH');
  const [otherPaymentMethod, setOtherPaymentMethod] = React.useState('');
  const [remarks, setRemarks] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  useEffect(() => {
    if (department) {
      setAmount(department.outstandingCredit || 0);
    }
  }, [department]);

  const handleClearCredit = async (e) => {
    e.preventDefault();
    if (amount <= 0) {
      toast.error('Clear amount must be greater than 0');
      return;
    }

    if (paymentMethod === 'OTHER' && !otherPaymentMethod.trim()) {
      toast.error('Please specify the other payment method');
      return;
    }

    setLoading(true);
    try {
      const updatedDept = await exported.departments.clearCredit(department._id, {
        amount,
        paymentMethod,
        otherPaymentMethod:
          paymentMethod === 'OTHER' ? otherPaymentMethod.trim() : undefined,
        remarks,
      });

      if (exported && exported.departments) {
        exported.departments.update(department._id, updatedDept);
      }
      toast.success(`${amount} INR credit cleared successfully`);
      closeModal();
    } catch (err) {
      toast.error(err.message || 'Failed to clear credit');
    } finally {
      setLoading(false);
    }
  };

  const payments = department?.creditPayments || [];

  return (
    <>
      <DialogTitle>
        <Stack direction="row" justifyContent="space-between" alignItems="center">
          <span>Manage Credit: {department?.name}</span>
          <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
            {department?.code}
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          View department credit balance, history, and clear outstanding amounts.
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={3}>
          <Grid container spacing={2}>
            <Grid size={{ xs: 6 }}>
              <Paper
                variant="outlined"
                sx={{ p: 2, textAlign: 'center', bgcolor: 'success.50', borderColor: 'success.light' }}
              >
                <Typography variant="caption" fontWeight={700} color="success.dark" sx={{ display: 'block', textTransform: 'uppercase' }}>
                  Credit Balance
                </Typography>
                <Typography variant="h6" fontWeight={700} color="success.dark">
                  {(department?.creditBalance || 0).toLocaleString()} INR
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Paper
                variant="outlined"
                sx={{ p: 2, textAlign: 'center', bgcolor: 'warning.50', borderColor: 'warning.light' }}
              >
                <Typography variant="caption" fontWeight={700} color="warning.dark" sx={{ display: 'block', textTransform: 'uppercase' }}>
                  Outstanding Credit
                </Typography>
                <Typography variant="h6" fontWeight={700} color="warning.dark">
                  {(department?.outstandingCredit || 0).toLocaleString()} INR
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Divider />

          <Paper component="form" onSubmit={handleClearCredit} variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
            <Stack spacing={2}>
              <Typography variant="subtitle2" fontWeight={600}>
                Settle Credit / Make Advance Payment
              </Typography>

              <Grid container spacing={2} alignItems="flex-end">
                <Grid size={{ xs: 12, md: 4 }}>
                  <TextField
                    fullWidth
                    size="small"
                    type="number"
                    label="Amount (INR)"
                    slotProps={{ htmlInput: { min: 1 } }}
                    value={amount}
                    onChange={(e) => setAmount(parseFloat(e.target.value) || 0)}
                    required
                  />
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel id="manage-payment-method-label">Payment Method</InputLabel>
                    <Select
                      labelId="manage-payment-method-label"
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

                <Grid size={{ xs: 12, md: 4 }}>
                  <Button type="submit" variant="contained" fullWidth disabled={loading}>
                    Clear Credit
                  </Button>
                </Grid>
              </Grid>

              {paymentMethod === 'OTHER' && (
                <TextField
                  fullWidth
                  size="small"
                  label="Specify Other Payment Method"
                  placeholder="e.g. Cheque, Card"
                  value={otherPaymentMethod}
                  onChange={(e) => setOtherPaymentMethod(e.target.value)}
                  required
                />
              )}

              <TextField
                fullWidth
                size="small"
                label="Payment Remarks (Optional)"
                placeholder="E.g., Monthly bulk clearing by dept head"
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
              />
            </Stack>
          </Paper>

          <Divider />

          <Box>
            <Typography variant="subtitle2" fontWeight={600} sx={{ mb: 1.5 }}>
              Credit Payments History
            </Typography>
            {payments.length > 0 ? (
              <TableContainer component={Paper} variant="outlined">
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: 'action.hover' }}>
                      <TableCell>Date</TableCell>
                      <TableCell align="right">Amount</TableCell>
                      <TableCell>Method</TableCell>
                      <TableCell>Cleared By</TableCell>
                      <TableCell>Remarks</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {[...payments].reverse().map((pay, idx) => (
                      <TableRow key={idx}>
                        <TableCell sx={{ fontSize: '0.75rem' }}>
                          {new Date(pay.date).toLocaleString()}
                        </TableCell>
                        <TableCell align="right" sx={{ fontWeight: 600, color: 'success.dark' }}>
                          -{pay.amount.toLocaleString()} INR
                        </TableCell>
                        <TableCell>
                          <Chip
                            size="small"
                            variant="outlined"
                            label={
                              pay.paymentMethod === 'OTHER' && pay.otherPaymentMethod
                                ? pay.otherPaymentMethod.toUpperCase()
                                : pay.paymentMethod
                            }
                          />
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem' }}>
                          {pay.paidBy?.name || 'System'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', fontStyle: 'italic', color: 'text.secondary' }}>
                          {pay.remarks || '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableContainer>
            ) : (
              <Paper variant="outlined" sx={{ py: 3, textAlign: 'center', borderStyle: 'dashed' }}>
                <Typography variant="body2" color="text.secondary">
                  No payments logged yet.
                </Typography>
              </Paper>
            )}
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
ManageCredit.isMui = true;
ManageCredit.maxWidth = 'md';
