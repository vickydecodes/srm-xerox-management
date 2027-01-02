import { useEffect } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Alert,
  AlertTitle,
  Box,
  Button,
  Chip,
  CircularProgress,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  Grid,
  Link,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import AttachFileOutlinedIcon from '@mui/icons-material/AttachFileOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';
import { useAsync } from '@/core/hooks/useAsync';
import { useClearError } from '@/core/hooks/useClearError';
import { useSubmit } from '@/core/hooks/useSubmit';
import { useAuth } from '@/core/contexts/auth.context';
import { useShopStore } from '@/modules/shop/shop.store';
import { useSettingStore } from '@/modules/setting/setting.store';
import { getSafeUrl, openSafeAttachment } from '@/core/utils/safeurl.util';
import {
  orderCreateSchema,
  orderEditSchema,
  approvalSchema,
} from './order.schema';
import OrderForm from './order.form';
import { useLoader } from '@/core/hooks/useLoader';
import { notify as toast } from '@/core/contexts/toast.context';

const statusColorMap = {
  draft: 'default',
  pending: 'warning',
  in_progress: 'info',
  ready_for_pickup: 'secondary',
  delivered: 'success',
  completed: 'success',
  rejected: 'error',
};

const approvalColorMap = {
  approved: 'success',
  rejected: 'error',
  pending: 'warning',
};

const openProofWindow = (proof) => {
  openSafeAttachment(proof);
};

export const View = ({ order, exported, closeModal } = {}) => {
  const { user } = useAuth();
  const { orders } = exported || {};
  const isSuperAdmin = user?.role === 'super_admin';
  const isBranchAdmin = user?.role === 'branch_admin' || user?.role === 'manager';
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

  const canReadyForPickup =
    order?.status === 'in_progress' && (isSuperAdmin || isShopOrStaff);

  const canProcess =
    order?.status === 'pending' &&
    superAdminStatus === 'approved' &&
    (isSuperAdmin || isShopOrStaff);

  return (
    <>
      <DialogTitle>
        <Stack direction="row" alignItems="center" spacing={1.5}>
          <span>{order?.code || 'Draft Order'}</span>
          <Chip
            size="small"
            variant="outlined"
            color={statusColorMap[order?.status] || 'default'}
            label={order?.status ? order.status.replace(/_/g, ' ').toUpperCase() : '-'}
          />
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {order?.department?.name || '-'} · {order?.branch?.name || '-'} · Shop:{' '}
          {order?.shop?.name || order?.shop || 'All Shops'}
        </Typography>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <Grid container spacing={1.5}>
            {[
              { label: 'Event Name', value: order?.eventName },
              {
                label: 'Event Date',
                value: order?.eventDate
                  ? new Date(order.eventDate).toLocaleDateString(undefined, { timeZone: 'UTC' })
                  : '-',
              },
              {
                label: 'Approved Referral Number',
                value: order?.approvedReferralNumber,
                mono: true,
              },
              {
                label: 'Approved Date',
                value: order?.approvedDate
                  ? new Date(order.approvedDate).toLocaleDateString(undefined, { timeZone: 'UTC' })
                  : '-',
              },
              { label: 'Purpose', value: order?.purpose },
              { label: 'Attachment Sender Email', value: order?.attachmentEmail, mono: true },
            ].map((item) => (
              <Grid key={item.label} size={{ xs: 12, md: 6 }}>
                <Paper variant="outlined" sx={{ p: 1.5 }}>
                  <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                    {item.label}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={item.mono ? { fontFamily: 'monospace' } : undefined}
                  >
                    {item.value || '-'}
                  </Typography>
                </Paper>
              </Grid>
            ))}
          </Grid>

          <Paper variant="outlined" sx={{ p: 1.5 }}>
            <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1 }}>
              Items
            </Typography>
            {order?.items?.length ? (
              <Stack spacing={1}>
                {order.items.map((item, i) => {
                  const isCustom = item.type === 'Service' && item.size === 'Custom';
                  const attachmentUrl =
                    typeof item.attachment === 'object'
                      ? item.attachment?.fileData || item.attachment?.proof
                      : item.attachment;
                  const attachmentName =
                    typeof item.attachment === 'object'
                      ? item.attachment?.filename || item.attachment?.name || 'Service Document'
                      : 'Service Document';

                  return (
                    <Box key={i}>
                      {i > 0 && <Divider sx={{ mb: 1 }} />}
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Stack direction="row" alignItems="center" spacing={0.75} flexWrap="wrap">
                          <Typography variant="body2" fontWeight={500}>
                            {item.name}
                          </Typography>
                          {item.size && (
                            <Typography variant="caption" color="text.secondary">
                              ({isCustom && item.customSize ? item.customSize : item.size})
                            </Typography>
                          )}
                          <Typography variant="caption" color="text.secondary">
                            x{item.quantity}
                          </Typography>
                        </Stack>
                        <Typography variant="body2" fontWeight={600}>
                          ₹{Number(item.total || item.quantity * item.price || 0).toFixed(2)}
                        </Typography>
                      </Stack>
                      {item.attachment && (() => {
                        const safeAttachmentUrl = getSafeUrl(attachmentUrl);
                        return (
                          <Stack direction="row" sx={{ alignItems: 'center', mt: 0.5 }} spacing={0.5}>
                            <AttachFileOutlinedIcon fontSize="small" color="primary" />
                            {safeAttachmentUrl ? (
                              <Link
                                href={safeAttachmentUrl}
                                download={attachmentName}
                                target="_blank"
                                rel="noopener noreferrer"
                                underline="hover"
                                variant="caption"
                              >
                                {attachmentName}
                              </Link>
                            ) : (
                              <Typography variant="caption" color="text.secondary">
                                {attachmentName}
                              </Typography>
                            )}
                          </Stack>
                        );
                      })()}
                    </Box>
                  );
                })}
              </Stack>
            ) : (
              <Typography variant="body2">No items</Typography>
            )}
          </Paper>

          <Grid container spacing={1.5}>
            <Grid size={{ xs: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Management Amount
                </Typography>
                <Typography variant="body2">
                  {Number(order?.managementAmount || 0).toFixed(2)}
                </Typography>
              </Paper>
            </Grid>
            <Grid size={{ xs: 6 }}>
              <Paper variant="outlined" sx={{ p: 1.5 }}>
                <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                  Self Support
                </Typography>
                <Typography variant="body2">
                  {order?.self_supports?.length
                    ? order.self_supports
                        .map(
                          (s) =>
                            `${s.name || 'Self Support'} (₹${Number(s.amount || 0).toFixed(2)})`
                        )
                        .join(', ')
                    : '-'}
                </Typography>
              </Paper>
            </Grid>
          </Grid>

          <Paper variant="outlined" sx={{ p: 1.5 }}>
            <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'block', mb: 1 }}>
              Proof Documents ({order?.proofs?.length || 0})
            </Typography>
            {order?.proofs?.length ? (
              <Stack spacing={1}>
                {order.proofs.map((p, idx) => {
                  const displayName =
                    p.filename ||
                    (p.proof.startsWith('data:')
                      ? `Proof Document #${idx + 1}`
                      : p.proof.split('/').pop());
                  const isImage =
                    p.mimetype?.startsWith('image') || p.proof.startsWith('data:image');

                  return (
                    <Paper key={idx} variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
                      <Stack spacing={1}>
                        <Button
                          variant="text"
                          size="small"
                          startIcon={<DescriptionOutlinedIcon fontSize="small" />}
                          onClick={() => openProofWindow(p.proof, isImage)}
                          sx={{ justifyContent: 'flex-start', textTransform: 'none' }}
                        >
                          {displayName}
                        </Button>
                        {isImage && getSafeUrl(p.proof) && (
                          <Box
                            component="img"
                            src={getSafeUrl(p.proof)}
                            alt={displayName}
                            sx={{ maxHeight: 144, objectFit: 'contain', borderRadius: 1 }}
                          />
                        )}
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>
            ) : (
              <Typography variant="caption" color="text.secondary">
                No proof documents attached
              </Typography>
            )}
          </Paper>

          <Grid container spacing={1.5}>
            {[
              { label: 'Branch Admin Approval', data: order?.branchAdminApproval },
              { label: 'Super Admin Approval', data: order?.superAdminApproval },
            ].map((item) => {
              const st = item.data?.status || 'pending';
              return (
                <Grid key={item.label} size={{ xs: 6 }}>
                  <Paper variant="outlined" sx={{ p: 1.5 }}>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 0.5 }}>
                      {item.label}
                    </Typography>
                    <Chip
                      size="small"
                      variant="outlined"
                      color={approvalColorMap[st] || 'default'}
                      label={st.toUpperCase()}
                    />
                    {item.data?.remarks && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
                        {item.data.remarks}
                      </Typography>
                    )}
                  </Paper>
                </Grid>
              );
            })}
          </Grid>

          {order?.approvalHistory && order.approvalHistory.length > 0 && (
            <Paper variant="outlined" sx={{ p: 1.5 }}>
              <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'block', mb: 1 }}>
                Approval History Track
              </Typography>
              <Stack spacing={1.5} sx={{ pl: 2, borderLeft: 2, borderColor: 'divider' }}>
                {order.approvalHistory.map((history, idx) => (
                  <Box key={idx}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center">
                      <Typography variant="caption" fontWeight={600}>
                        {history.approver?.role === 'branch_admin'
                          ? 'Branch Admin'
                          : history.approver?.role === 'manager'
                            ? 'Manager'
                            : history.approver?.role === 'super_admin'
                              ? 'Super Admin'
                              : history.approver?.role === 'department_admin'
                                ? 'Department Admin'
                                : 'User'}
                        :{' '}
                        <Box
                          component="span"
                          color={
                            history.status === 'approved'
                              ? 'success.main'
                              : history.status === 'rejected'
                                ? 'error.main'
                                : 'primary.main'
                          }
                        >
                          {history.status === 'draft'
                            ? 'Draft Created'
                            : history.status === 'submitted'
                              ? 'Submitted for Approval'
                              : history.status.toUpperCase()}
                        </Box>
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {new Date(history.date).toLocaleString()}
                      </Typography>
                    </Stack>
                    {history.approver && (
                      <Typography variant="caption" color="text.secondary" sx={{ display: 'block' }}>
                        By: {history.approver.name || history.approver.email}
                      </Typography>
                    )}
                    {history.remarks && (
                      <Typography variant="caption" color="text.secondary" sx={{ fontStyle: 'italic', display: 'block', mt: 0.25 }}>
                        &quot;{history.remarks}&quot;
                      </Typography>
                    )}
                  </Box>
                ))}
              </Stack>
            </Paper>
          )}

          {order?.status === 'draft' && (!order?.proofs || order.proofs.length === 0) && (
            <Alert severity="warning" icon={<WarningAmberOutlinedIcon fontSize="small" />}>
              At least one proof document (Image or signed PDF) is required before this order can be
              submitted for approval.
            </Alert>
          )}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, flexWrap: 'wrap', gap: 1 }}>
        {canSubmit && (
          <Button
            variant="contained"
            disabled={!order?.proofs || order.proofs.length === 0}
            onClick={async () => {
              await orders.submit(order._id);
              closeModal?.();
            }}
          >
            Submit Order
          </Button>
        )}
        {canBranchApprove && (
          <Button
            variant="contained"
            onClick={() => {
              closeModal?.();
              orders.openApprovalDialog(order, 'branch');
            }}
          >
            Branch Admin Approval
          </Button>
        )}
        {canSuperAdminApprove && (
          <Button
            variant="contained"
            onClick={() => {
              closeModal?.();
              orders.openApprovalDialog(order, 'super_admin');
            }}
          >
            Super Admin Approval
          </Button>
        )}
        {canDeliver && (
          <Button
            variant="contained"
            onClick={async () => {
              await orders.deliver(order._id);
              closeModal?.();
            }}
          >
            Mark as Delivered
          </Button>
        )}
        {canReadyForPickup && (
          <Button
            variant="contained"
            onClick={async () => {
              await orders.readyForPickup(order._id);
              closeModal?.();
            }}
          >
            Mark Ready for Pickup
          </Button>
        )}
        {canProcess && (
          <Button
            variant="contained"
            onClick={async () => {
              await orders.inProgress(order._id);
              closeModal?.();
            }}
          >
            Start Processing
          </Button>
        )}
        <Button variant="outlined" onClick={closeModal}>
          Close
        </Button>
      </DialogActions>
    </>
  );
};
View.isMui = true;
View.maxWidth = 'md';

export const Create = ({
  submitFn = () => {},
  closeModal = () => {},
  exported,
} = {}) => {
  const { user } = useAuth();
  const shops = useShopStore((state) => state.list);

  const userBranchId =
    typeof user?.branch === 'object' ? user.branch?._id : user?.branch || '';
  const userDeptId =
    typeof user?.department === 'object' ? user.department?._id : user?.department || '';
  const isSuperAdmin = user?.role === 'super_admin';

  const form = useForm({
    resolver: zodResolver(orderCreateSchema),
    defaultValues: {
      branch: userBranchId ? String(userBranchId) : '',
      department: userDeptId ? String(userDeptId) : '',
      shop: '',
      orderType: undefined,
      eventName: '',
      eventDate: '',
      approvedReferralNumber: '',
      approvedDate: '',
      purpose: '',
      attachmentEmail: '',
      fundingMethod: '',
      managementAmount: 0,
      self_supports: [],
      items: [],
      proofFiles: [],
    },
  });

  const { createPreset } = useLoader();
  const loadBranches = createPreset(exported?.branches);
  const loadDepartments = createPreset(exported?.departments);
  const loadSettings = createPreset(exported?.settings);
  const loadShops = createPreset(exported?.shops);

  const watchedEventDate = form.watch('eventDate');
  const minDateStr = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const isLocked = Boolean(watchedEventDate && watchedEventDate < minDateStr);

  const { loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run: (data) => {
      const { proofFiles, ...rest } = data;
      delete rest.fundingMethod;
      delete rest.code;

      const itemAttachmentFiles = [];
      if (Array.isArray(rest.items)) {
        rest.items = rest.items.map((item, idx) => {
          const { attachmentFile, ...cleanItem } = item;
          if (attachmentFile) {
            itemAttachmentFiles.push({ index: idx, file: attachmentFile });
            if (cleanItem.attachment && typeof cleanItem.attachment === 'object') {
              cleanItem.attachment = {
                filename: cleanItem.attachment.filename || attachmentFile.name,
                mimetype: cleanItem.attachment.mimetype || attachmentFile.type,
              };
            }
          }
          return cleanItem;
        });
      }

      if ((proofFiles && proofFiles.length > 0) || itemAttachmentFiles.length > 0) {
        const formData = new FormData();
        Object.entries(rest).forEach(([key, val]) => {
          if (val !== undefined && val !== null) {
            formData.append(key, typeof val === 'object' ? JSON.stringify(val) : String(val));
          }
        });
        if (proofFiles) {
          proofFiles.forEach((file) => formData.append('proofs', file));
        }
        itemAttachmentFiles.forEach(({ index, file }) => {
          formData.append(`item_attachment_${index}`, file);
        });
        return submitFn(formData);
      }
      return submitFn(rest);
    },
    form,
    onSuccess: closeModal,
  });

  useEffect(() => {
    if (exported?.branches) loadBranches();
    if (exported?.departments) loadDepartments();
    if (exported?.settings) loadSettings();
    if (exported?.shops) loadShops();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const settingConfig = useSettingStore((s) => s.config);
  const collegeEmail =
    settingConfig?.srmCollegeEmail ||
    exported?.settings?.config?.srmCollegeEmail ||
    exported?.settings?.state?.srmCollegeEmail ||
    'srmxerox@srmist.edu.in';

  const handleOrderFormInvalid = (errors) => {
    const messages = [];
    if (errors.orderType) messages.push('Please select type of order');
    if (errors.eventName) messages.push('Please enter event name');
    if (errors.eventDate) messages.push(errors.eventDate.message || 'Event date must be at least 72 hours in advance');
    if (errors.approvedReferralNumber) messages.push('Please enter approved referral number');
    if (errors.approvedDate) messages.push('Please enter approved date');
    if (errors.purpose) messages.push('Please enter purpose');
    if (errors.attachmentEmail) messages.push(errors.attachmentEmail.message || 'Please enter a valid email address');
    if (errors.items) {
      if (errors.items.message || errors.items.root?.message) {
        messages.push(errors.items.message || errors.items.root?.message);
      } else if (Array.isArray(errors.items)) {
        errors.items.forEach((itemErr, idx) => {
          if (itemErr) {
            if (itemErr.attachment) messages.push(itemErr.attachment.message || `Item #${idx + 1}: Attachment document is required`);
            if (itemErr.price) messages.push(`Item #${idx + 1}: ${itemErr.price.message}`);
            if (itemErr.quantity) messages.push(`Item #${idx + 1}: ${itemErr.quantity.message}`);
            if (itemErr.item) messages.push(`Item #${idx + 1}: ${itemErr.item.message}`);
          }
        });
      }
    }
    if (errors.proofFiles) messages.push(errors.proofFiles.message || 'At least one proof document (Image or PDF) is required');
    if (errors.fundingMethod) messages.push('Please choose a payment method');
    if (errors.managementAmount) messages.push(errors.managementAmount.message || 'Management amount must be greater than 0');
    if (errors.self_supports || errors.sponsors) messages.push('Please check self-support entries');

    toast.error(messages[0] || 'Please fill in all required fields before saving');
  };

  return (
    <>
      <DialogTitle>
        Create Order
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Raise a new order
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit, handleOrderFormInvalid)}>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Alert severity="info" icon={<MailOutlineOutlinedIcon fontSize="small" />}>
              <AlertTitle>Important Instruction</AlertTitle>
              Please email your attachments/files to:{' '}
              <Box component="strong" sx={{ userSelect: 'all', textDecoration: 'underline' }}>
                {collegeEmail}
              </Box>
              . Ensure you fill the email from which you sent them in the field below.
            </Alert>

            <OrderForm
              form={form}
              branches={exported?.branches?.state || []}
              departments={exported?.departments?.state || []}
              shops={shops || []}
              searchProducts={exported?.search?.searchProducts}
              lockBranchDept={!isSuperAdmin}
            />

            {Object.keys(form.formState.errors).length > 0 && (
              <Alert severity="error" variant="outlined">
                <AlertTitle>Please correct the following before saving:</AlertTitle>
                <Box component="ul" sx={{ pl: 2, m: 0 }}>
                  {form.formState.errors.orderType && <li>Please select Type of Order</li>}
                  {form.formState.errors.eventName && <li>Event Name is required</li>}
                  {form.formState.errors.eventDate && (
                    <li>
                      {form.formState.errors.eventDate.message ||
                        'Event Date must be at least 72 hours in advance'}
                    </li>
                  )}
                  {form.formState.errors.approvedReferralNumber && (
                    <li>Approved Referral Number is required</li>
                  )}
                  {form.formState.errors.approvedDate && <li>Approved Date is required</li>}
                  {form.formState.errors.purpose && <li>Purpose is required</li>}
                  {form.formState.errors.attachmentEmail && (
                    <li>
                      {form.formState.errors.attachmentEmail.message ||
                        'Valid Attachment Sender Email is required'}
                    </li>
                  )}
                  {form.formState.errors.items && (
                    <li>
                      {form.formState.errors.items.message ||
                        form.formState.errors.items.root?.message ||
                        'Please add at least one item and attach documents for Work Order services'}
                    </li>
                  )}
                  {form.formState.errors.proofFiles && (
                    <li>
                      {form.formState.errors.proofFiles.message ||
                        'At least one proof document (Image or PDF) is required'}
                    </li>
                  )}
                </Box>
              </Alert>
            )}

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
            disabled={loading || isLocked}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Saving..' : isLocked ? 'Locked (< 72h)' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Create.isMui = true;
Create.maxWidth = 'md';

export const Edit = ({
  order,
  submitFn = () => {},
  closeModal = () => {},
  exported,
} = {}) => {
  const shops = useShopStore((state) => state.list);
  const form = useForm({
    resolver: zodResolver(orderEditSchema),
    defaultValues: {
      shop: order?.shop?._id || order?.shop || '',
      branch: order?.branch?._id || order?.branch || '',
      department: order?.department?._id || order?.department || '',
      orderType: order?.orderType || undefined,
      eventName: order?.eventName || '',
      eventDate: order?.eventDate ? new Date(order.eventDate).toISOString().slice(0, 10) : '',
      approvedReferralNumber: order?.approvedReferralNumber || '',
      approvedDate: order?.approvedDate ? new Date(order.approvedDate).toISOString().slice(0, 10) : '',
      purpose: order?.purpose || '',
      attachmentEmail: order?.attachmentEmail || '',
      fundingMethod: '',
      managementAmount: order?.managementAmount || 0,
      self_supports: order?.self_supports || [],
      proofFiles: [],
      items:
        order?.items?.map((i) => ({
          type: i.type,
          item: i.item?._id || i.item || '',
          name: i.name,
          quantity: i.quantity,
          price: i.price,
          variant: i.variant,
          size: i.size || '',
          customSize: i.customSize || '',
          customPriceAdded: i.customPriceAdded ?? false,
          customWidth: i.customWidth ?? '',
          customHeight: i.customHeight ?? '',
          customUnit: i.customUnit || 'ft',
          customRate: i.customRate ?? '',
          sizes: i.item?.sizes || i.sizes || [],
          isCustomSize: i.size === 'Custom' || i.item?.isCustomSize || i.isCustomSize || false,
          attachment: i.attachment || null,
          attachmentFile: null,
        })) || [],
    },
  });

  const { createPreset } = useLoader();
  const loadBranches = createPreset(exported?.branches);
  const loadDepartments = createPreset(exported?.departments);
  const loadSettings = createPreset(exported?.settings);
  const loadShops = createPreset(exported?.shops);

  const watchedEventDate = form.watch('eventDate');
  const minDateStr = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const isLocked = Boolean(watchedEventDate && watchedEventDate < minDateStr);

  const { loading, ErrorAlert, clearError } = useAsync(submitFn);
  useClearError(form, clearError);

  const onSubmit = useSubmit({
    run: (data) => {
      const { proofFiles, ...rest } = data;
      delete rest.fundingMethod;

      const itemAttachmentFiles = [];
      if (Array.isArray(rest.items)) {
        rest.items = rest.items.map((item, idx) => {
          const { attachmentFile, ...cleanItem } = item;
          if (attachmentFile) {
            itemAttachmentFiles.push({ index: idx, file: attachmentFile });
            if (cleanItem.attachment && typeof cleanItem.attachment === 'object') {
              cleanItem.attachment = {
                filename: cleanItem.attachment.filename || attachmentFile.name,
                mimetype: cleanItem.attachment.mimetype || attachmentFile.type,
              };
            }
          }
          return cleanItem;
        });
      }

      if ((proofFiles && proofFiles.length > 0) || itemAttachmentFiles.length > 0) {
        const formData = new FormData();
        Object.entries(rest).forEach(([key, val]) => {
          if (val !== undefined && val !== null) {
            formData.append(key, typeof val === 'object' ? JSON.stringify(val) : String(val));
          }
        });
        if (proofFiles) {
          proofFiles.forEach((file) => formData.append('proofs', file));
        }
        itemAttachmentFiles.forEach(({ index, file }) => {
          formData.append(`item_attachment_${index}`, file);
        });
        return submitFn(formData);
      }
      return submitFn(rest);
    },
    form,
    onSuccess: closeModal,
  });

  useEffect(() => {
    if (exported?.branches) loadBranches();
    if (exported?.departments) loadDepartments();
    if (exported?.settings) loadSettings();
    if (exported?.shops) loadShops();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const settingConfig = useSettingStore((s) => s.config);
  const collegeEmail =
    settingConfig?.srmCollegeEmail ||
    exported?.settings?.config?.srmCollegeEmail ||
    exported?.settings?.state?.srmCollegeEmail ||
    'srmxerox@srmist.edu.in';

  return (
    <>
      <DialogTitle>
        Edit Order {order?.code}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Update this order before approval
        </Typography>
      </DialogTitle>

      <form
        onSubmit={form.handleSubmit(onSubmit, () => {
          toast.error('Please fill in all required fields before saving');
        })}
      >
        <DialogContent dividers>
          <Stack spacing={2.5}>
            <Alert severity="info" icon={<MailOutlineOutlinedIcon fontSize="small" />}>
              <AlertTitle>Important Instruction</AlertTitle>
              Please email your attachments/files to:{' '}
              <Box component="strong" sx={{ userSelect: 'all', textDecoration: 'underline' }}>
                {collegeEmail}
              </Box>
              . Ensure you fill the email from which you sent them in the field below.
            </Alert>

            <OrderForm
              form={form}
              branches={exported?.branches?.state || []}
              departments={exported?.departments?.state || []}
              shops={shops || []}
              searchProducts={exported?.search?.searchProducts}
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
            disabled={loading || isLocked}
            startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          >
            {loading ? 'Saving..' : isLocked ? 'Locked (< 72h)' : 'Save'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};
Edit.isMui = true;
Edit.maxWidth = 'md';

export const Delete = ({
  id,
  code,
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
      <DialogTitle>Are you sure? {code}</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            This will be stored as deleted, this order can be retrieved by Admin.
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

export const Erase = ({ id, submitFn, closeModal }) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);
  const handleErase = async () => {
    await run(id);
    closeModal();
  };
  return (
    <>
      <DialogTitle>Are you sure?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            <strong>Note:</strong> This operation is a permanent delete. All data related to this
            order will be lost.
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
          onClick={handleErase}
        >
          Delete Permanently
        </Button>
      </DialogActions>
    </>
  );
};
Erase.isMui = true;

export const Retrieve = ({ id, submitFn, closeModal }) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);
  const handleRetrieve = async () => {
    await run(id);
    closeModal();
  };
  return (
    <>
      <DialogTitle>Are you sure?</DialogTitle>
      <DialogContent>
        <Stack spacing={2}>
          <DialogContentText>
            <strong>Note:</strong> This will restore the order and all related data.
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
          color="primary"
          disabled={loading}
          startIcon={loading ? <CircularProgress size={16} color="inherit" /> : null}
          onClick={handleRetrieve}
        >
          Retrieve
        </Button>
      </DialogActions>
    </>
  );
};
Retrieve.isMui = true;

const ApprovalForm = ({
  title,
  id,
  order,
  submitFn = () => {},
  closeModal = () => {},
}) => {
  const form = useForm({
    resolver: zodResolver(approvalSchema),
    defaultValues: { status: 'approved', remarks: '', verifyProofs: true },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync((data) => submitFn(id, data));
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <>
      <DialogTitle>
        {title}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Review proof documents &amp; submit approval decision
        </Typography>
      </DialogTitle>

      <form onSubmit={form.handleSubmit(onSubmit)}>
        <DialogContent dividers>
          <Stack spacing={2.5}>
            {order?.proofs && order.proofs.length > 0 && (
              <Paper variant="outlined" sx={{ p: 1.5, bgcolor: 'action.hover' }}>
                <Typography variant="caption" fontWeight={600} sx={{ display: 'block', mb: 1 }}>
                  Attached Proof Documents &amp; Signatures ({order.proofs.length})
                </Typography>
                <Stack spacing={1}>
                  {order.proofs.map((p, idx) => {
                    const displayName =
                      p.filename ||
                      (p.proof.startsWith('data:')
                        ? `Proof Document #${idx + 1}`
                        : p.proof.split('/').pop());
                    const isImage =
                      p.mimetype?.startsWith('image') || p.proof.startsWith('data:image');

                    return (
                      <Paper key={idx} variant="outlined" sx={{ p: 1 }}>
                        <Button
                          variant="text"
                          size="small"
                          startIcon={<DescriptionOutlinedIcon fontSize="small" />}
                          onClick={() => openProofWindow(p.proof, isImage)}
                          sx={{ textTransform: 'none' }}
                        >
                          {displayName}
                        </Button>
                        {isImage && getSafeUrl(p.proof) && (
                          <Box
                            component="img"
                            src={getSafeUrl(p.proof)}
                            alt={displayName}
                            sx={{ maxHeight: 112, objectFit: 'contain', borderRadius: 1, mt: 0.5 }}
                          />
                        )}
                      </Paper>
                    );
                  })}
                </Stack>
              </Paper>
            )}

            <Controller
              control={form.control}
              name="status"
              render={({ field }) => (
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={600} sx={{ display: 'block', mb: 1 }}>
                    Decision
                  </Typography>
                  <Stack direction="row" spacing={1}>
                    <Button
                      type="button"
                      variant={field.value === 'approved' ? 'contained' : 'outlined'}
                      color="primary"
                      onClick={() => field.onChange('approved')}
                    >
                      Approve
                    </Button>
                    <Button
                      type="button"
                      variant={field.value === 'rejected' ? 'contained' : 'outlined'}
                      color="error"
                      onClick={() => field.onChange('rejected')}
                    >
                      Reject
                    </Button>
                  </Stack>
                </Box>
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
                  label="Remarks"
                  placeholder="Optional remarks"
                  error={Boolean(fieldState.error)}
                  helperText={fieldState.error?.message}
                />
              )}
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
            {loading ? 'Submitting..' : 'Submit Approval'}
          </Button>
        </DialogActions>
      </form>
    </>
  );
};

export const BranchAdminApproval = (props) => (
  <ApprovalForm title="Branch Admin Approval" {...props} />
);
BranchAdminApproval.isMui = true;

export const SuperAdminApproval = (props) => (
  <ApprovalForm title="Super Admin Approval" {...props} />
);
SuperAdminApproval.isMui = true;
