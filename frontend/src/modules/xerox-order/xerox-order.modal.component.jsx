import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Box,
  Button,
  Checkbox,
  Chip,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormHelperText,
  FormLabel,
  Grid,
  Link,
  Paper,
  Radio,
  RadioGroup,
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
import { useAuth } from '@/core/contexts/auth.context';
import { approvalSchema } from './xerox-order.schema';
import { notify as toast } from '@/core/contexts/toast.context';
import formatdate from '@/core/utils/formatdate.util';
import { getSafeUrl } from '@/core/utils/safeurl.util';

const statusColorMap = {
  draft: 'default',
  pending: 'warning',
  in_progress: 'info',
  ready_for_pickup: 'secondary',
  delivered: 'success',
  completed: 'success',
  rejected: 'error',
};

export const View = ({ order, exported, closeModal } = {}) => {
  const { user } = useAuth();
  const { xeroxOrders } = exported || {};
  const isSuperAdmin = user?.role === 'super_admin';
  const isBranchAdmin = user?.role === 'manager';
  const isDeptAdmin = user?.role === 'department_admin';
  const isShopOrStaff = user?.role === 'shop_admin' || user?.role === 'staff';

  const branchStatus = order?.branchAdminApproval?.status || 'pending';
  const superAdminStatus = order?.superAdminApproval?.status || 'pending';

  const canSubmit = order?.status === 'draft' && (isSuperAdmin || isDeptAdmin);
  const canBranchApprove =
    order?.status !== 'draft' &&
    order?.status !== 'completed' &&
    branchStatus !== 'approved' &&
    (isSuperAdmin || isBranchAdmin);

  const canSuperAdminApprove =
    order?.status !== 'draft' &&
    order?.status !== 'completed' &&
    branchStatus === 'approved' &&
    isSuperAdmin;

  const canDeliver =
    order?.status === 'ready_for_pickup' && (isSuperAdmin || isShopOrStaff);

  const canProcess =
    order?.status === 'pending' &&
    superAdminStatus === 'approved' &&
    (isSuperAdmin || isShopOrStaff);

  const canConvertToBill =
    (order?.status === 'in_progress' ||
      order?.status === 'approved' ||
      order?.status === 'pending') &&
    (isSuperAdmin || isShopOrStaff);

  const totalCost = (order?.items || []).reduce(
    (sum, item) => sum + Number(item?.quantity || 1) * Number(item?.price || 0),
    0
  );

  return (
    <>
      <DialogTitle>
        <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={2}>
          <Box>
            <Typography variant="h6" fontWeight={700}>
              Xerox Order: {order?.code || 'Draft'}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              Created on {formatdate(order?.createdAt)}
            </Typography>
          </Box>
          <Chip
            size="small"
            variant="outlined"
            color={statusColorMap[order?.status] || 'default'}
            label={order?.status ? order.status.replace(/_/g, ' ').toUpperCase() : 'DRAFT'}
          />
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.5}>
          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
            <Typography variant="subtitle2" color="primary.main" fontWeight={600} sx={{ mb: 1.5 }}>
              Order Form Details
            </Typography>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Email
                </Typography>
                <Typography variant="caption" fontWeight={500}>
                  {order?.attachmentEmail || '-'}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Branch
                </Typography>
                <Typography variant="caption" fontWeight={500}>
                  {order?.branch?.name || '-'}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 4 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Department
                </Typography>
                <Typography variant="caption" fontWeight={500}>
                  {order?.department?.name || '-'}
                </Typography>
              </Grid>
            </Grid>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover' }}>
            <Typography variant="subtitle2" color="primary.main" fontWeight={600} sx={{ mb: 1.5 }}>
              Printing Request Overview
            </Typography>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Purpose / Work Title
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {order?.purpose || '-'}
                </Typography>
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Assigned Shop
                </Typography>
                <Typography variant="caption" fontWeight={500}>
                  {order?.shop?.name || 'All Shops'}
                </Typography>
              </Grid>
              {order?.approvedReferralNumber && (
                <Grid size={{ xs: 12 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Approval Ref &amp; Date
                  </Typography>
                  <Typography variant="caption" fontWeight={500}>
                    {order.approvedReferralNumber} (
                    {order?.approvedDate ? formatdate(order.approvedDate) : '-'})
                  </Typography>
                </Grid>
              )}
            </Grid>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
              <Typography variant="subtitle2" color="primary.main" fontWeight={600}>
                Products &amp; Services
              </Typography>
              <Typography variant="caption" fontWeight={700}>
                Total: ₹{totalCost.toFixed(2)}
              </Typography>
            </Stack>

            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow sx={{ bgcolor: 'action.hover' }}>
                    <TableCell>Item / Service</TableCell>
                    <TableCell align="center">Type</TableCell>
                    <TableCell align="center">Quantity</TableCell>
                    <TableCell align="right">Unit Price</TableCell>
                    <TableCell align="right">Subtotal</TableCell>
                    <TableCell align="center">Attachment</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {(order?.items || []).map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell>
                        <Typography variant="caption" fontWeight={500} sx={{ display: 'block' }}>
                          {item.name}
                        </Typography>
                        {(item.paperSize || item.colorMode || item.binding) && (
                          <Typography variant="caption" color="text.secondary">
                            {[item.paperSize, item.colorMode, item.printSide, item.binding]
                              .filter(Boolean)
                              .join(' • ')}
                          </Typography>
                        )}
                      </TableCell>
                      <TableCell align="center">
                        <Chip
                          size="small"
                          variant="outlined"
                          label={
                            item.type === 'InventoryProduct'
                              ? 'Product'
                              : item.type || 'Service'
                          }
                        />
                      </TableCell>
                      <TableCell align="center" sx={{ fontWeight: 600 }}>
                        {item.quantity || item.copies || 1}
                      </TableCell>
                      <TableCell align="right">₹{Number(item.price || 0).toFixed(2)}</TableCell>
                      <TableCell align="right" sx={{ fontWeight: 600, color: 'primary.main' }}>
                        ₹
                        {(
                          Number(item.quantity || item.copies || 1) * Number(item.price || 0)
                        ).toFixed(2)}
                      </TableCell>
                      <TableCell align="center">
                        {item.attachment ? (() => {
                          const safeHref = getSafeUrl(item.attachment.fileData || item.attachment.proof);
                          return safeHref ? (
                            <Link
                              href={safeHref}
                              download={item.attachment.filename || 'document'}
                              target="_blank"
                              rel="noopener noreferrer"
                              variant="caption"
                            >
                              {item.attachment.filename || 'View File'}
                            </Link>
                          ) : (
                            <Typography variant="caption" color="text.secondary">
                              {item.attachment.filename || 'Unavailable'}
                            </Typography>
                          );
                        })() : (
                          <Typography variant="caption" color="text.secondary">
                            -
                          </Typography>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <Paper variant="outlined" sx={{ p: 2 }}>
            <Typography variant="subtitle2" color="primary.main" fontWeight={600} sx={{ mb: 1.5 }}>
              Funding Allocation
            </Typography>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Management Amount
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    ₹{Number(order?.managementAmount || 0).toFixed(2)}
                  </Typography>
                </Paper>
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    Self Support
                  </Typography>
                  <Typography variant="body2" fontWeight={700}>
                    ₹
                    {(order?.self_supports || [])
                      .reduce((s, x) => s + Number(x?.amount || 0), 0)
                      .toFixed(2)}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>
          </Paper>

          {order?.proofs && order.proofs.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="primary.main" fontWeight={600} sx={{ mb: 1.5 }}>
                Approval Proof Documents
              </Typography>
              <Grid container spacing={1}>
                {order.proofs.map((proof, idx) => (
                  <Grid key={idx} size={{ xs: 12, sm: 6 }}>
                    <Paper variant="outlined" sx={{ p: 1.25 }}>
                      <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                        <Stack direction="row" alignItems="center" spacing={1} sx={{ minWidth: 0 }}>
                          <Typography variant="caption" fontWeight={500} noWrap>
                            {proof.filename || `Proof #${idx + 1}`}
                          </Typography>
                          <Chip
                            size="small"
                            color={proof.verified ? 'primary' : 'default'}
                            label={proof.verified ? 'Verified' : 'Unverified'}
                          />
                        </Stack>
                        {getSafeUrl(proof.proof) ? (
                          <Link
                            href={getSafeUrl(proof.proof)}
                            download={proof.filename || 'proof'}
                            target="_blank"
                            rel="noopener noreferrer"
                            variant="caption"
                            sx={{ flexShrink: 0 }}
                          >
                            Download
                          </Link>
                        ) : (
                          <Typography variant="caption" color="text.secondary">
                            Unavailable
                          </Typography>
                        )}
                      </Stack>
                    </Paper>
                  </Grid>
                ))}
              </Grid>
            </Paper>
          )}

          {order?.approvalHistory && order.approvalHistory.length > 0 && (
            <Paper variant="outlined" sx={{ p: 2 }}>
              <Typography variant="subtitle2" color="primary.main" fontWeight={600} sx={{ mb: 1 }}>
                Approval History
              </Typography>
              <Stack spacing={1}>
                {order.approvalHistory.map((h, i) => (
                  <Paper key={i} variant="outlined" sx={{ p: 1.25, bgcolor: 'action.hover' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption">
                        <Box component="span" fontWeight={600} sx={{ textTransform: 'capitalize' }}>
                          {h.status}:{' '}
                        </Box>
                        <Box component="span" color="text.secondary" sx={{ fontStyle: 'italic' }}>
                          &quot;{h.remarks || 'No remarks'}&quot;
                        </Box>
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {formatdate(h.date)}
                      </Typography>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            </Paper>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1, justifyContent: 'space-between' }}>
        <Button variant="outlined" size="small" onClick={closeModal}>
          Close
        </Button>
        <Stack direction="row" spacing={1} flexWrap="wrap">
          {canSubmit && (
            <Button
              variant="contained"
              size="small"
              onClick={async () => {
                await xeroxOrders?.submit(order._id);
                closeModal?.();
              }}
            >
              Submit for Approval
            </Button>
          )}
          {canBranchApprove && (
            <Button
              variant="contained"
              size="small"
              onClick={() => {
                closeModal?.();
                xeroxOrders?.openApprovalDialog(order, 'branch');
              }}
            >
              {user?.role === 'manager' ? 'Manager Approval' : 'Branch Approval'}
            </Button>
          )}
          {canSuperAdminApprove && (
            <Button
              variant="contained"
              size="small"
              onClick={() => {
                closeModal?.();
                xeroxOrders?.openApprovalDialog(order, 'super_admin');
              }}
            >
              Super Admin Approval
            </Button>
          )}
          {canProcess && (
            <Button
              variant="contained"
              size="small"
              onClick={async () => {
                await xeroxOrders?.inProgress(order._id);
                closeModal?.();
              }}
            >
              Start Processing
            </Button>
          )}
          {canConvertToBill && (
            <Button
              variant="contained"
              size="small"
              onClick={() => {
                xeroxOrders?.convertToBill(order);
                closeModal?.();
              }}
            >
              Convert to Bill
            </Button>
          )}
          {canDeliver && (
            <Button
              variant="contained"
              size="small"
              onClick={async () => {
                await xeroxOrders?.deliver(order._id);
                closeModal?.();
              }}
            >
              Mark Delivered
            </Button>
          )}
        </Stack>
      </DialogActions>
    </>
  );
};
View.isMui = true;
View.maxWidth = 'md';

export const BranchAdminApproval = ({ id, order, submitFn, closeModal } = {}) => {
  const form = useForm({
    resolver: zodResolver(approvalSchema),
    defaultValues: { status: 'approved', remarks: '' },
  });

  const onSubmit = async (data) => {
    try {
      await submitFn(id, data);
      toast.success(`Xerox Order branch approval: ${data.status}`);
      closeModal?.();
    } catch {}
  };

  return (
    <>
      <DialogTitle>
        Branch / Manager Approval
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Approve or reject Xerox Order {order?.code || ''}.
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Controller
              control={form.control}
              name="status"
              render={({ field, fieldState }) => (
                <FormControl error={Boolean(fieldState.error)}>
                  <FormLabel>Decision</FormLabel>
                  <RadioGroup row value={field.value} onChange={(_, val) => field.onChange(val)}>
                    <FormControlLabel
                      value="approved"
                      control={<Radio size="small" color="success" />}
                      label={<Typography color="success.main" fontWeight={500}>Approve</Typography>}
                    />
                    <FormControlLabel
                      value="rejected"
                      control={<Radio size="small" color="error" />}
                      label={<Typography color="error.main" fontWeight={500}>Reject</Typography>}
                    />
                  </RadioGroup>
                  {fieldState.error?.message && (
                    <FormHelperText>{fieldState.error.message}</FormHelperText>
                  )}
                </FormControl>
              )}
            />

            <Controller
              control={form.control}
              name="remarks"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  multiline
                  minRows={3}
                  label="Remarks (Optional)"
                  placeholder="Enter any review remarks..."
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                />
              )}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button type="button" variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            Submit Decision
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
BranchAdminApproval.isMui = true;
BranchAdminApproval.maxWidth = 'xs';

export const SuperAdminApproval = ({ id, order, submitFn, closeModal } = {}) => {
  const form = useForm({
    resolver: zodResolver(approvalSchema),
    defaultValues: { status: 'approved', remarks: '', verifyProofs: true },
  });

  const onSubmit = async (data) => {
    try {
      await submitFn(id, data);
      toast.success(`Xerox Order super admin approval: ${data.status}`);
      closeModal?.();
    } catch {}
  };

  return (
    <>
      <DialogTitle>
        Super Admin Approval
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Final approval for Xerox Order {order?.code || ''}.
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2}>
            <Controller
              control={form.control}
              name="status"
              render={({ field, fieldState }) => (
                <FormControl error={Boolean(fieldState.error)}>
                  <FormLabel>Decision</FormLabel>
                  <RadioGroup row value={field.value} onChange={(_, val) => field.onChange(val)}>
                    <FormControlLabel
                      value="approved"
                      control={<Radio size="small" color="success" />}
                      label={<Typography color="success.main" fontWeight={500}>Approve</Typography>}
                    />
                    <FormControlLabel
                      value="rejected"
                      control={<Radio size="small" color="error" />}
                      label={<Typography color="error.main" fontWeight={500}>Reject</Typography>}
                    />
                  </RadioGroup>
                  {fieldState.error?.message && (
                    <FormHelperText>{fieldState.error.message}</FormHelperText>
                  )}
                </FormControl>
              )}
            />

            <Controller
              control={form.control}
              name="verifyProofs"
              render={({ field }) => (
                <FormControlLabel
                  control={
                    <Checkbox
                      size="small"
                      checked={Boolean(field.value)}
                      onChange={(e) => field.onChange(e.target.checked)}
                    />
                  }
                  label={
                    <Typography variant="caption">
                      Mark all submitted proof documents as verified
                    </Typography>
                  }
                />
              )}
            />

            <Controller
              control={form.control}
              name="remarks"
              render={({ field, fieldState }) => (
                <TextField
                  {...field}
                  fullWidth
                  size="small"
                  multiline
                  minRows={3}
                  label="Remarks (Optional)"
                  placeholder="Enter final approval remarks..."
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                />
              )}
            />
          </Stack>
        </DialogContent>

        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button type="button" variant="outlined" onClick={closeModal}>
            Cancel
          </Button>
          <Button type="submit" variant="contained">
            Submit Final Approval
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
SuperAdminApproval.isMui = true;
SuperAdminApproval.maxWidth = 'xs';

export const Delete = ({ id, code, submitFn, closeModal } = {}) => (
  <>
    <DialogTitle>Delete Xerox Order?</DialogTitle>
    <DialogContent>
      <DialogContentText>
        Are you sure you want to delete order {code || ''}? This can be restored later.
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="error"
        onClick={async () => {
          await submitFn(id);
          closeModal?.();
        }}
      >
        Delete
      </Button>
    </DialogActions>
  </>
);
Delete.isMui = true;
Delete.maxWidth = 'xs';

export const Retrieve = ({ id, submitFn, closeModal } = {}) => (
  <>
    <DialogTitle>Restore Xerox Order</DialogTitle>
    <DialogContent>
      <DialogContentText>
        Restore this previously soft-deleted xerox order?
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="primary"
        onClick={async () => {
          await submitFn(id);
          closeModal?.();
        }}
      >
        Restore
      </Button>
    </DialogActions>
  </>
);
Retrieve.isMui = true;
Retrieve.maxWidth = 'xs';

export const Erase = ({ id, submitFn, closeModal } = {}) => (
  <>
    <DialogTitle sx={{ color: 'error.main' }}>Permanently Erase Order</DialogTitle>
    <DialogContent>
      <DialogContentText>
        This action cannot be undone. All data relating to this xerox order will be permanently
        deleted.
      </DialogContentText>
    </DialogContent>
    <DialogActions sx={{ px: 3, pb: 2 }}>
      <Button variant="outlined" onClick={closeModal}>
        Cancel
      </Button>
      <Button
        variant="contained"
        color="error"
        onClick={async () => {
          await submitFn(id);
          closeModal?.();
        }}
      >
        Erase Permanently
      </Button>
    </DialogActions>
  </>
);
Erase.isMui = true;
Erase.maxWidth = 'xs';
