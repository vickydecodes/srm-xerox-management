import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useAsync } from "@/core/hooks/useAsync";
import { useClearError } from "@/core/hooks/useClearError";
import { useSubmit } from "@/core/hooks/useSubmit";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useAuth } from "@/core/contexts/auth.context";
import { useShopStore } from "@/modules/shop/shop.store";
import { useSettingStore } from "@/modules/setting/setting.store";
import {
  orderCreateSchema,
  orderEditSchema,
  approvalSchema,
} from "./order.schema";
import OrderForm from "./order.form";
import { useLoader } from "@/core/hooks/useLoader";
import { useEffect } from "react";
import { Mail } from "lucide-react";
import { notify as toast } from '@/core/contexts/toast.context';

const statusStyles = {
  draft:
    "border-gray-200 bg-gray-50 text-gray-700 dark:border-gray-800 dark:bg-gray-950 dark:text-gray-400",
  pending:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400",
  in_progress:
    "border-blue-200 bg-blue-50 text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/20 dark:text-blue-400",
  ready_for_pickup:
    "border-indigo-200 bg-indigo-50 text-indigo-800 dark:border-indigo-900/50 dark:bg-indigo-950/20 dark:text-indigo-400",
  delivered:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-indigo-900/50 dark:bg-indigo-950/20 dark:text-indigo-400",
  completed:
    "border-green-200 bg-green-50 text-green-800 dark:border-green-900/50 dark:bg-green-950/20 dark:text-green-400",
  rejected:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400",
};

const approvalStatusStyles = {
  approved:
    "border-emerald-200 bg-emerald-50 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/20 dark:text-emerald-400",
  rejected:
    "border-red-200 bg-red-50 text-red-800 dark:border-red-900/50 dark:bg-red-950/20 dark:text-red-400",
  pending:
    "border-amber-200 bg-amber-50 text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-400",
};

export const View = ({ order, exported, closeModal } = {}) => {
  const { user } = useAuth();
  const { orders } = exported;
  const isSuperAdmin = user?.role === "super_admin";
  const isBranchAdmin = user?.role === "branch_admin" || user?.role === "manager";
  const isDeptAdmin = user?.role === "department_admin";
  const isShopOrStaff = user?.role === "shop_admin" || user?.role === "staff";

  const branchStatus = order?.branchAdminApproval?.status || "pending";
  const superAdminStatus = order?.superAdminApproval?.status || "pending";

  const canSubmit = order?.status === "draft" && (isSuperAdmin || isDeptAdmin);

 const canBranchApprove =
  order?.status !== "draft" &&
  order?.status !== "completed" &&
  branchStatus !== "approved" &&
  (isSuperAdmin || isBranchAdmin);

  const canSuperAdminApprove =
    order?.status !== "draft" &&
    order?.status !== "completed" &&
    branchStatus === "approved" &&
    isSuperAdmin;

  const canDeliver =
    order?.status === "ready_for_pickup" && (isSuperAdmin || isShopOrStaff);

  const canReadyForPickup =
    order?.status === "in_progress" && (isSuperAdmin || isShopOrStaff);

  const canProcess =
    order?.status === "pending" &&
    superAdminStatus === "approved" &&
    (isSuperAdmin || isShopOrStaff);

  return (
    <DialogContent className="w-2xl max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          {order?.code || "Draft Order"}
          <Badge
            variant="outline"
            className={
              statusStyles[order?.status] || "border-gray-200 text-gray-700"
            }
          >
            {order?.status
              ? order.status.replace(/_/g, " ").toUpperCase()
              : "-"}
          </Badge>
        </DialogTitle>
        <DialogDescription>
          {order?.department?.name || "-"} · {order?.branch?.name || "-"} ·
          Shop: {order?.shop?.name || order?.shop || "All Shops"}
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-3 text-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">Event Name</span>
            <span>{order?.eventName || "-"}</span>
          </div>
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">Event Date</span>
            <span>
              {order?.eventDate
                ? new Date(order.eventDate).toLocaleDateString(undefined, {
                    timeZone: "UTC",
                  })
                : "-"}
            </span>
          </div>
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">Approved Referral Number</span>
            <span className="font-mono">{order?.approvedReferralNumber || "-"}</span>
          </div>
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">Approved Date</span>
            <span>
              {order?.approvedDate
                ? new Date(order.approvedDate).toLocaleDateString(undefined, {
                    timeZone: "UTC",
                  })
                : "-"}
            </span>
          </div>
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">Purpose</span>
            <span>{order?.purpose || "-"}</span>
          </div>
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">
              Attachment Sender Email
            </span>
            <span className="font-mono">{order?.attachmentEmail || "-"}</span>
          </div>
        </div>
        <div className="rounded-md border p-3">
          <span className="text-muted-foreground block mb-2">Items</span>
          {order?.items?.length ? (
            order.items.map((item, i) => {
              const isCustom = item.type === "Service" && item.size === "Custom";
              const attachmentUrl =
                typeof item.attachment === "object"
                  ? item.attachment?.fileData || item.attachment?.proof
                  : item.attachment;
              const attachmentName =
                typeof item.attachment === "object"
                  ? item.attachment?.filename || item.attachment?.name || "Service Document"
                  : "Service Document";

              return (
                <div
                  key={i}
                  className="flex flex-col gap-1 border-b py-2.5 last:border-b-0"
                >
                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-medium text-sm">
                        {item.name}
                      </span>
                      {item.size && (
                        <span className="text-xs text-muted-foreground font-medium">
                          ({isCustom && item.customSize ? item.customSize : item.size})
                        </span>
                      )}
                      <span className="text-xs text-muted-foreground">
                        x{item.quantity}
                      </span>
                    </div>
                    <div>
                      <span className="text-sm font-semibold">
                        ₹{Number(item.total || (item.quantity * item.price) || 0).toFixed(2)}
                      </span>
                    </div>
                  </div>
                  {item.attachment && (
                    <div className="flex items-center gap-1.5 text-xs text-primary pt-0.5">
                      <span>📎</span>
                      <a
                        href={attachmentUrl}
                        download={attachmentName}
                        target="_blank"
                        rel="noreferrer"
                        className="hover:underline font-medium truncate max-w-[300px]"
                      >
                        {attachmentName}
                      </a>
                    </div>
                  )}
                </div>
              );
            })
          ) : (
            <span>No items</span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">
              Management Amount
            </span>
            <span>{Number(order?.managementAmount || 0).toFixed(2)}</span>
          </div>
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">Self Support</span>
            <span>
              {order?.self_supports?.length
                ? order.self_supports
                    .map((s) => `${s.name || "Self Support"} (₹${Number(s.amount || 0).toFixed(2)})`)
                    .join(", ")
                : "-"}
            </span>
          </div>
        </div>

        <div className="rounded-md border p-3">
          <span className="text-muted-foreground block mb-2 font-medium">
            Proof Documents ({order?.proofs?.length || 0})
          </span>
          {order?.proofs?.length ? (
            <div className="space-y-2">
              {order.proofs.map((p, idx) => {
                const displayName =
                  p.filename ||
                  (p.proof.startsWith("data:")
                    ? `Proof Document #${idx + 1}`
                    : p.proof.split("/").pop());
                const isImage =
                  p.mimetype?.startsWith("image") ||
                  p.proof.startsWith("data:image");

                return (
                  <div
                    key={idx}
                    className="flex flex-col gap-2 bg-muted/40 p-2.5 rounded text-xs border"
                  >
                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          if (!p?.proof) return;
                          const win = window.open();
                          if (win) {
                            if (isImage) {
                              win.document.write(
                                `<body style="margin:0;background:#111;display:flex;justify-content:center;align-items:center;min-height:100vh;"><img src="${p.proof}" style="max-width:100%;max-height:100vh;" /></body>`
                              );
                            } else {
                              win.document.write(
                                `<body style="margin:0;"><iframe src="${p.proof}" frameborder="0" style="width:100vw;height:100vh;"></iframe></body>`
                              );
                            }
                          }
                        }}
                        className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800 font-medium truncate max-w-full text-left"
                      >
                        📄 {displayName}
                      </button>
                    </div>
                    {isImage && (
                      <div className="mt-1 max-w-full overflow-hidden rounded border bg-background p-1">
                        <img
                          src={p.proof}
                          alt={displayName}
                          className="max-h-36 rounded object-contain"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <span className="text-xs text-muted-foreground">
              No proof documents attached
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">
              Branch Admin Approval
            </span>
            <Badge
              variant="outline"
              className={
                approvalStatusStyles[
                  order?.branchAdminApproval?.status || "pending"
                ]
              }
            >
              {(order?.branchAdminApproval?.status || "pending").toUpperCase()}
            </Badge>
            {order?.branchAdminApproval?.remarks && (
              <p className="text-xs text-muted-foreground mt-1">
                {order.branchAdminApproval.remarks}
              </p>
            )}
          </div>
          <div className="rounded-md border p-3">
            <span className="text-muted-foreground block">
              Super Admin Approval
            </span>
            <Badge
              variant="outline"
              className={
                approvalStatusStyles[
                  order?.superAdminApproval?.status || "pending"
                ]
              }
            >
              {(order?.superAdminApproval?.status || "pending").toUpperCase()}
            </Badge>
            {order?.superAdminApproval?.remarks && (
              <p className="text-xs text-muted-foreground mt-1">
                {order.superAdminApproval.remarks}
              </p>
            )}
          </div>
        </div>

        {order?.approvalHistory && order.approvalHistory.length > 0 && (
          <div className="rounded-md border p-3 mt-3">
            <span className="text-muted-foreground block mb-2 font-medium">
              Approval History Track
            </span>
            <div className="relative pl-4 border-l border-muted space-y-3">
              {order.approvalHistory.map((history, idx) => (
                <div key={idx} className="relative text-xs">
                  {/* Timeline dot */}
                  <span
                    className={`absolute -left-[21px] top-1 size-2 rounded-full border bg-background ${
                      history.status === "approved"
                        ? "border-emerald-500 bg-emerald-50"
                        : history.status === "rejected"
                          ? "border-red-500 bg-red-50"
                          : history.status === "submitted"
                            ? "border-blue-500 bg-blue-50"
                            : "border-gray-400 bg-gray-50"
                    }`}
                  />
                  <div className="flex justify-between font-semibold text-foreground">
                    <span>
                      {history.approver?.role === "branch_admin"
                        ? "Branch Admin"
                        : history.approver?.role === "manager"
                          ? "Manager"
                          : history.approver?.role === "super_admin"
                            ? "Super Admin"
                            : history.approver?.role === "department_admin"
                              ? "Department Admin"
                              : "User"}
                      :{" "}
                      <span
                        className={
                          history.status === "approved"
                            ? "text-emerald-600 dark:text-emerald-400"
                            : history.status === "rejected"
                              ? "text-red-600 dark:text-red-400"
                              : history.status === "submitted"
                                ? "text-blue-600 dark:text-blue-400"
                                : "text-gray-600 dark:text-gray-400"
                        }
                      >
                        {history.status === "draft"
                          ? "Draft Created"
                          : history.status === "submitted"
                            ? "Submitted for Approval"
                            : history.status.toUpperCase()}
                      </span>
                    </span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      {new Date(history.date).toLocaleString()}
                    </span>
                  </div>
                  {history.approver && (
                    <div className="text-muted-foreground text-[10px]">
                      By: {history.approver.name || history.approver.email}
                    </div>
                  )}
                  {history.remarks && (
                    <p className="bg-muted/50 p-1.5 rounded mt-1 text-muted-foreground break-all italic">
                      "{history.remarks}"
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <DialogFooter className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 mt-4">
        {order?.status === "draft" && (!order?.proofs || order.proofs.length === 0) && (
          <div className="w-full text-xs p-2.5 rounded border border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-300">
            ⚠️ At least one proof document (Image or signed PDF) is required before this order can be submitted for approval.
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {canSubmit && (
            <Button
              disabled={!order?.proofs || order.proofs.length === 0}
              title={
                !order?.proofs || order.proofs.length === 0
                  ? "Upload at least one proof document before submitting"
                  : ""
              }
              onClick={async () => {
                await orders.submit(order._id);
                if (closeModal) closeModal();
              }}
            >
              Submit Order
            </Button>
          )}
          {canBranchApprove && (
            <Button
              onClick={() => {
                if (closeModal) closeModal();
                orders.openApprovalDialog(order, "branch");
              }}
            >
              Branch Admin Approval
            </Button>
          )}
          {canSuperAdminApprove && (
            <Button
              onClick={() => {
                if (closeModal) closeModal();
                orders.openApprovalDialog(order, "super_admin");
              }}
            >
              Super Admin Approval
            </Button>
          )}
          {canDeliver && (
            <Button
              onClick={async () => {
                await orders.deliver(order._id);
                if (closeModal) closeModal();
              }}
            >
              Mark as Delivered
            </Button>
          )}
          {canReadyForPickup && (
            <Button
              onClick={async () => {
                await orders.readyForPickup(order._id);
                if (closeModal) closeModal();
              }}
            >
              Mark Ready for Pickup
            </Button>
          )}
          {canProcess && (
            <Button
              onClick={async () => {
                await orders.inProgress(order._id);
                if (closeModal) closeModal();
              }}
            >
              Start Processing
            </Button>
          )}
        </div>
        <DialogClose asChild>
          <Button variant="outline">Close</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  );
};

export const Create = ({
  submitFn = () => {},
  closeModal = () => {},
  exported,
} = {}) => {
  const { user } = useAuth();
  const shops = useShopStore((state) => state.list);

  const userBranchId =
    typeof user?.branch === "object" ? user.branch?._id : user?.branch || "";
  const userDeptId =
    typeof user?.department === "object"
      ? user.department?._id
      : user?.department || "";

  const isSuperAdmin = user?.role === "super_admin";

  const form = useForm({
    resolver: zodResolver(orderCreateSchema),
    defaultValues: {
      branch: userBranchId ? String(userBranchId) : "",
      department: userDeptId ? String(userDeptId) : "",
      shop: "",
      orderType: undefined,
      eventName: "",
      eventDate: "",
      approvedReferralNumber: "",
      approvedDate: "",
      purpose: "",
      attachmentEmail: "",
      fundingMethod: "",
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

  const watchedEventDate = form.watch("eventDate");
  const minDateStr = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const isLocked = Boolean(watchedEventDate && watchedEventDate < minDateStr);

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);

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
            if (cleanItem.attachment && typeof cleanItem.attachment === "object") {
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
            formData.append(
              key,
              typeof val === "object" ? JSON.stringify(val) : String(val)
            );
          }
        });
        if (proofFiles) {
          proofFiles.forEach((file) => formData.append("proofs", file));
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
    "srmxerox@srmist.edu.in";

  const handleOrderFormInvalid = (errors) => {
    console.error("Order form validation errors:", errors);
    const messages = [];
    if (errors.orderType) messages.push("Please select type of order");
    if (errors.eventName) messages.push("Please enter event name");
    if (errors.eventDate) messages.push(errors.eventDate.message || "Event date must be at least 72 hours in advance");
    if (errors.approvedReferralNumber) messages.push("Please enter approved referral number");
    if (errors.approvedDate) messages.push("Please enter approved date");
    if (errors.purpose) messages.push("Please enter purpose");
    if (errors.attachmentEmail) messages.push(errors.attachmentEmail.message || "Please enter a valid email address");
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
    if (errors.proofFiles) messages.push(errors.proofFiles.message || "At least one proof document (Image or PDF) is required");
    if (errors.fundingMethod) messages.push("Please choose a payment method");
    if (errors.managementAmount) messages.push(errors.managementAmount.message || "Management amount must be greater than 0");
    if (errors.self_supports || errors.sponsors) messages.push("Please check self-support entries");

    const firstMsg = messages[0] || "Please fill in all required fields before saving";
    toast.error(firstMsg);
  };

  return (
    <DialogContent className="w-[95vw] sm:max-w-3xl max-h-[90vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Create Order</DialogTitle>
        <DialogDescription>Raise a new order</DialogDescription>
      </DialogHeader>

      <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 text-sm text-indigo-900 flex items-start gap-3 shadow-sm dark:border-indigo-950 dark:bg-indigo-950/20 dark:text-indigo-200 my-2">
        <Mail className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5 dark:text-indigo-400" />
        <div className="flex-1">
          <h5 className="font-semibold mb-1 text-xs uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Important Instruction
          </h5>
          <p className="text-xs leading-relaxed text-indigo-600 dark:text-indigo-400">
            Please email your attachments/files to:{" "}
            <strong className="text-indigo-900 font-bold select-all underline decoration-dashed dark:text-indigo-200">
              {collegeEmail}
            </strong>
            . Ensure you fill the email from which you sent them in the field
            below.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          className="grid gap-4 py-2"
          onSubmit={form.handleSubmit(onSubmit, handleOrderFormInvalid)}
        >
          <OrderForm
            form={form}
            branches={exported?.branches?.state || []}
            departments={exported?.departments?.state || []}
            shops={shops || []}
            searchProducts={exported?.search?.searchProducts}
            lockBranchDept={!isSuperAdmin} // optional: lock for non-super-admin
          />
          {Object.keys(form.formState.errors).length > 0 && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive space-y-1">
              <p className="font-semibold">Please correct the following before saving:</p>
              <ul className="list-disc list-inside space-y-0.5">
                {form.formState.errors.orderType && <li>Please select Type of Order</li>}
                {form.formState.errors.eventName && <li>Event Name is required</li>}
                {form.formState.errors.eventDate && <li>{form.formState.errors.eventDate.message || "Event Date must be at least 72 hours in advance"}</li>}
                {form.formState.errors.approvedReferralNumber && <li>Approved Referral Number is required</li>}
                {form.formState.errors.approvedDate && <li>Approved Date is required</li>}
                {form.formState.errors.purpose && <li>Purpose is required</li>}
                {form.formState.errors.attachmentEmail && (
                  <li>{form.formState.errors.attachmentEmail.message || "Valid Attachment Sender Email is required"}</li>
                )}
                {form.formState.errors.items && (
                  <li>{form.formState.errors.items.message || form.formState.errors.items.root?.message || "Please add at least one item and attach documents for Work Order services"}</li>
                )}
                {form.formState.errors.proofFiles && (
                  <li>{form.formState.errors.proofFiles.message || "At least one proof document (Image or PDF) is required"}</li>
                )}
              </ul>
            </div>
          )}
          {ErrorAlert}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Saving.." disabled={isLocked}>
              {isLocked ? "Locked (< 72h)" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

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
      shop: order?.shop?._id || order?.shop || "",
      branch: order?.branch?._id || order?.branch || "",
      department: order?.department?._id || order?.department || "",
      orderType: order?.orderType || undefined,
      eventName: order?.eventName || "",
      eventDate: order?.eventDate
        ? new Date(order.eventDate).toISOString().slice(0, 10)
        : "",
      approvedReferralNumber: order?.approvedReferralNumber || "",
      approvedDate: order?.approvedDate
        ? new Date(order.approvedDate).toISOString().slice(0, 10)
        : "",
      purpose: order?.purpose || "",
      attachmentEmail: order?.attachmentEmail || "",
      fundingMethod: "",
      managementAmount: order?.managementAmount || 0,
      self_supports: order?.self_supports || order?.self_supports || [],
      proofFiles: [],
      items:
        order?.items?.map((i) => ({
          type: i.type,
          item: i.item?._id || i.item || "",
          name: i.name,
          quantity: i.quantity,
          price: i.price,
          variant: i.variant,
          size: i.size || "",
          customSize: i.customSize || "",
          customPriceAdded: i.customPriceAdded ?? false,
          customWidth: i.customWidth ?? "",
          customHeight: i.customHeight ?? "",
          customUnit: i.customUnit || "ft",
          customRate: i.customRate ?? "",
          sizes: i.item?.sizes || i.sizes || [],
          isCustomSize: i.size === "Custom" || i.item?.isCustomSize || i.isCustomSize || false,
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

  const watchedEventDate = form.watch("eventDate");
  const minDateStr = new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const isLocked = Boolean(watchedEventDate && watchedEventDate < minDateStr);

  const { run, loading, ErrorAlert, clearError } = useAsync(submitFn);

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
            if (cleanItem.attachment && typeof cleanItem.attachment === "object") {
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
            formData.append(
              key,
              typeof val === "object" ? JSON.stringify(val) : String(val)
            );
          }
        });
        if (proofFiles) {
          proofFiles.forEach((file) => formData.append("proofs", file));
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
    "srmxerox@srmist.edu.in";

  return (
    <DialogContent className="w-2xl max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>Edit Order {order?.code}</DialogTitle>
        <DialogDescription>Update this order before approval</DialogDescription>
      </DialogHeader>

      <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 text-sm text-indigo-900 flex items-start gap-3 shadow-sm dark:border-indigo-950 dark:bg-indigo-950/20 dark:text-indigo-200 my-2">
        <Mail className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5 dark:text-indigo-400" />
        <div className="flex-1">
          <h5 className="font-semibold mb-1 text-xs uppercase tracking-wider text-indigo-700 dark:text-indigo-300">
            Important Instruction
          </h5>
          <p className="text-xs leading-relaxed text-indigo-600 dark:text-indigo-400">
            Please email your attachments/files to:{" "}
            <strong className="text-indigo-900 font-bold select-all underline decoration-dashed dark:text-indigo-200">
              {collegeEmail}
            </strong>
            . Ensure you fill the email from which you sent them in the field
            below.
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          className="grid gap-4 py-2"
          onSubmit={form.handleSubmit(onSubmit, (errors) => {
            console.error("Order edit validation errors:", errors);
            toast.error("Please fill in all required fields before saving");
          })}
        >
          <OrderForm
            form={form}
            branches={exported?.branches?.state || []}
            departments={exported?.departments?.state || []}
            shops={shops || []}
            searchProducts={exported?.search?.searchProducts}
          />
          {Object.keys(form.formState.errors).length > 0 && (
            <div className="rounded-md border border-destructive/50 bg-destructive/10 p-3 text-xs text-destructive space-y-1">
              <p className="font-semibold">Please correct the following before saving:</p>
              <ul className="list-disc list-inside space-y-0.5">
                {form.formState.errors.orderType && <li>Please select Type of Order</li>}
                {form.formState.errors.eventName && <li>Event Name is required</li>}
                {form.formState.errors.eventDate && <li>{form.formState.errors.eventDate.message || "Event Date must be at least 72 hours in advance"}</li>}
                {form.formState.errors.approvedReferralNumber && <li>Approved Referral Number is required</li>}
                {form.formState.errors.approvedDate && <li>Approved Date is required</li>}
                {form.formState.errors.purpose && <li>Purpose is required</li>}
                {form.formState.errors.attachmentEmail && (
                  <li>{form.formState.errors.attachmentEmail.message || "Valid Attachment Sender Email is required"}</li>
                )}
                {form.formState.errors.items && (
                  <li>{form.formState.errors.items.message || form.formState.errors.items.root?.message || "Please add at least one item and attach documents for Work Order services"}</li>
                )}
              </ul>
            </div>
          )}
          {ErrorAlert}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Saving.." disabled={isLocked}>
              {isLocked ? "Locked (< 72h)" : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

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
    <DialogContent className="sm:max-w-[425px]">
      <DialogHeader>
        <DialogTitle>Are you sure? {code}</DialogTitle>
        <DialogDescription>
          This will be stored as deleted, this order can be retrieved by Admin.
        </DialogDescription>
      </DialogHeader>

      {ErrorAlert}

      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button variant="destructive" loading={loading} onClick={handleDelete}>
          Delete
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

export const Erase = ({ id, submitFn, closeModal }) => {
  const { run, loading, ErrorAlert } = useAsync(useAsync(submitFn));
  const handleErase = async () => {
    await run(id);
    closeModal();
  };
  return (
    <DialogContent className="sm:max-w-[425px] pe-10">
      <DialogHeader>
        <DialogTitle>Are you sure?</DialogTitle>
        <DialogDescription>
          <strong>Note:</strong> This operation is a permanent delete. All data
          related to this order will be lost.
        </DialogDescription>
      </DialogHeader>
      {ErrorAlert}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button onClick={handleErase} loading={loading} variant="destructive">
          Delete Permanently
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

export const Retrieve = ({ id, submitFn, closeModal }) => {
  const { run, loading, ErrorAlert } = useAsync(submitFn);
  const handleRetrieve = async () => {
    await run(id);
    closeModal();
  };
  return (
    <DialogContent className="sm:max-w-[425px] pe-10">
      <DialogHeader>
        <DialogTitle>Are you sure?</DialogTitle>
        <DialogDescription>
          <strong>Note:</strong> This will restore the order and all related
          data.
        </DialogDescription>
      </DialogHeader>
      {ErrorAlert}
      <DialogFooter>
        <DialogClose asChild>
          <Button variant="outline">Cancel</Button>
        </DialogClose>
        <Button onClick={handleRetrieve} loading={loading} variant="default">
          Retrieve
        </Button>
      </DialogFooter>
    </DialogContent>
  );
};

const ApprovalForm = ({
  title,
  id,
  order,
  submitFn = () => {},
  closeModal = () => {},
}) => {
  const form = useForm({
    resolver: zodResolver(approvalSchema),
    defaultValues: { status: "approved", remarks: "", verifyProofs: true },
  });

  const { run, loading, ErrorAlert, clearError } = useAsync((data) =>
    submitFn(id, data),
  );
  useClearError(form, clearError);
  const onSubmit = useSubmit({ run, form, onSuccess: closeModal });

  return (
    <DialogContent className="sm:max-w-[500px] max-h-[85vh] overflow-y-auto">
      <DialogHeader>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>
          Review proof documents & submit approval decision
        </DialogDescription>
      </DialogHeader>

      {order?.proofs && order.proofs.length > 0 && (
        <div className="rounded-md border p-3 bg-muted/20 space-y-2">
          <span className="text-xs font-semibold text-foreground block">
            Attached Proof Documents & Signatures ({order.proofs.length})
          </span>
          <div className="space-y-2">
            {order.proofs.map((p, idx) => {
              const displayName =
                p.filename ||
                (p.proof.startsWith("data:")
                  ? `Proof Document #${idx + 1}`
                  : p.proof.split("/").pop());
              const isImage =
                p.mimetype?.startsWith("image") ||
                p.proof.startsWith("data:image");

              return (
                <div
                  key={idx}
                  className="flex flex-col gap-1.5 bg-background p-2 rounded border text-xs"
                >
                  <div className="flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        if (!p?.proof) return;
                        const win = window.open();
                        if (win) {
                          if (isImage) {
                            win.document.write(
                              `<body style="margin:0;background:#111;display:flex;justify-content:center;align-items:center;min-height:100vh;"><img src="${p.proof}" style="max-width:100%;max-height:100vh;" /></body>`
                            );
                          } else {
                            win.document.write(
                              `<body style="margin:0;"><iframe src="${p.proof}" frameborder="0" style="width:100vw;height:100vh;"></iframe></body>`
                            );
                          }
                        }
                      }}
                      className="text-blue-600 dark:text-blue-400 underline hover:text-blue-800 font-medium truncate max-w-full text-left"
                    >
                      📄 {displayName}
                    </button>
                  </div>
                  {isImage && (
                    <div className="mt-1 max-w-full overflow-hidden rounded border bg-muted/20 p-1">
                      <img
                        src={p.proof}
                        alt={displayName}
                        className="max-h-28 rounded object-contain"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      <Form {...form}>
        <form
          className="grid gap-4 py-2"
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <FormField
            control={form.control}
            name="status"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Decision</FormLabel>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant={field.value === "approved" ? "default" : "outline"}
                    onClick={() => field.onChange("approved")}
                  >
                    Approve
                  </Button>
                  <Button
                    type="button"
                    variant={
                      field.value === "rejected" ? "destructive" : "outline"
                    }
                    onClick={() => field.onChange("rejected")}
                  >
                    Reject
                  </Button>
                </div>
                <FormMessage />
              </FormItem>
            )}
          />



          <FormField
            control={form.control}
            name="remarks"
            render={({ field }) => (
              <FormItem>
                <FormLabel>Remarks</FormLabel>
                <FormControl>
                  <Textarea placeholder="Optional remarks" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />

          {ErrorAlert}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">Cancel</Button>
            </DialogClose>
            <Button type="submit" loading={loading} loadingText="Submitting..">
              Submit Approval
            </Button>
          </DialogFooter>
        </form>
      </Form>
    </DialogContent>
  );
};

export const BranchAdminApproval = (props) => (
  <ApprovalForm title="Branch Admin Approval" {...props} />
);

export const SuperAdminApproval = (props) => (
  <ApprovalForm title="Super Admin Approval" {...props} />
);
