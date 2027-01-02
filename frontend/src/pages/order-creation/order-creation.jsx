import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm, useFieldArray, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogContentText,
  DialogTitle,
  Divider,
  FormHelperText,
  Grid,
  IconButton,
  InputAdornment,
  Link,
  MenuItem,
  Paper,
  Select,
  Stack,
  Tab,
  Tabs,
  TextField,
  Typography,
} from "@mui/material";
import {
  EventOutlined,
  PrintOutlined,
  AddOutlined,
  DeleteOutlineOutlined,
  FileUploadOutlined,
  CheckOutlined,
  CloseOutlined,
  SearchOutlined,
} from "@mui/icons-material";
import { useApi } from "@/core/contexts/api.context";
import { useAuth } from "@/core/contexts/auth.context";
import { useLoader } from "@/core/hooks/useLoader";
import { notify as toast } from "@/core/contexts/toast.context";
import { isAllowedAttachmentFile } from "@/core/utils/safeurl.util";
import { MuiDatePicker } from "@/components/common/MuiDatePicker";
import { eventOrderCreateSchema } from "@/modules/event-order/event-order.schema";
import { xeroxOrderCreateSchema } from "@/modules/xerox-order/xerox-order.schema";
import { BillingItemSearchCombobox } from "@/modules/search/search.combobox";
import { useBranchStore } from "@/modules/branch/branch.store";
import { useDepartmentStore } from "@/modules/department/department.store";
import { useServiceStore } from "@/modules/service/service.store";
import { useShopStore } from "@/modules/shop/shop.store";
import { useSettingStore } from "@/modules/setting/setting.store";
import formatdate from "@/core/utils/formatdate.util";

const isWorkOrderService = (s) =>
  Boolean(
    s &&
      (s.isWorkOrder === true ||
        s.is_work_order === true ||
        s.details?.isWorkOrder === true ||
        String(s.isWorkOrder) === "true" ||
        String(s.is_work_order) === "true" ||
        String(s.details?.isWorkOrder) === "true")
  );

const resolveBranchAndDeptNames = (user, userBranchId, userDeptId, branches, departments) => {
  const branchName =
    user?.branch?.name ||
    user?.branchObj?.name ||
    user?.department?.branch?.name ||
    user?.department?.branchObj?.name ||
    branches.find(
      (b) =>
        String(b._id || b.id) ===
        String(user?.branch?._id || user?.branch?.id || user?.branch || userBranchId)
    )?.name ||
    (typeof user?.branch === "string" &&
    !user?.branch.match(/^[0-9a-fA-F]{24}$/) &&
    user?.branch.trim()
      ? user.branch
      : "") ||
    user?.branchName ||
    branches[0]?.name ||
    "Main Campus";

  const deptName =
    user?.department?.name ||
    user?.dept?.name ||
    user?.departmentObj?.name ||
    user?.department?.dept_name ||
    departments.find(
      (d) =>
        String(d._id || d.id) ===
        String(
          user?.department?._id ||
            user?.department?.id ||
            user?.department ||
            userDeptId
        )
    )?.name ||
    (typeof user?.department === "string" &&
    !user?.department.match(/^[0-9a-fA-F]{24}$/) &&
    user?.department.trim()
      ? user.department
      : "") ||
    user?.departmentName ||
    user?.deptName ||
    departments[0]?.name ||
    "Department Requisition";

  return { branchName, deptName };
};

function FieldLabel({ htmlFor, children }) {
  return (
    <Typography
      component="label"
      htmlFor={htmlFor}
      variant="caption"
      fontWeight={600}
      color="text.primary"
      display="block"
      sx={{ mb: 0.75 }}
    >
      {children}
    </Typography>
  );
}

function CollegeEmailNote({ collegeEmail }) {
  return (
    <Alert severity="warning" variant="outlined">
      <Typography variant="caption" component="span" sx={{ lineHeight: 1.6 }}>
        <strong>NOTE:</strong> Send your approved design copies to{" "}
        <Link href={`mailto:${collegeEmail}`} fontWeight={600} underline="always">
          {collegeEmail}
        </Link>
        .
      </Typography>
    </Alert>
  );
}

function BranchDeptEmailRow({
  form,
  branchName,
  deptName,
  emailLabel,
  emailPlaceholder,
  emailFieldId,
}) {
  return (
    <Grid container spacing={2}>
      <Grid size={{ xs: 12, md: 4 }}>
        <FieldLabel>Branch / Campus</FieldLabel>
        <TextField size="small" fullWidth disabled value={branchName} />
        <input type="hidden" {...form.register("branch")} />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <FieldLabel>Department</FieldLabel>
        <TextField size="small" fullWidth disabled value={deptName} />
        <input type="hidden" {...form.register("department")} />
      </Grid>

      <Grid size={{ xs: 12, md: 4 }}>
        <Controller
          control={form.control}
          name="attachmentEmail"
          render={({ field, fieldState }) => (
            <Box>
              <FieldLabel htmlFor={emailFieldId}>{emailLabel}</FieldLabel>
              <TextField
                id={emailFieldId}
                size="small"
                fullWidth
                placeholder={emailPlaceholder}
                {...field}
                error={Boolean(fieldState.error)}
                helperText={fieldState.error?.message}
              />
            </Box>
          )}
        />
      </Grid>
    </Grid>
  );
}

function FundingAllocationSection({
  form,
  fundingMethod,
  totalCost,
  description,
  managementLabel,
  departmentCardTitle,
  selfSupportCardTitle,
  selectId,
  selectPlaceholder,
  showBalanceBanner = false,
}) {
  return (
    <Stack spacing={2}>
      <Typography variant="subtitle1" fontWeight={600} color="primary">
        3. Funding Allocation
      </Typography>
      <Typography variant="caption" color="text.secondary">
        {description}
      </Typography>

      <Controller
        control={form.control}
        name="fundingMethod"
        render={({ field, fieldState }) => (
          <Box>
            <FieldLabel htmlFor={selectId}>Funding Source *</FieldLabel>
            <Select
              id={selectId}
              size="small"
              fullWidth
              displayEmpty
              value={field.value || ""}
              onChange={(e) => field.onChange(e.target.value)}
              error={Boolean(fieldState.error)}
            >
              <MenuItem value="" disabled>
                {selectPlaceholder}
              </MenuItem>
              <MenuItem value="department">{managementLabel}</MenuItem>
              <MenuItem value="self_support">Self Support</MenuItem>
            </Select>
            {fieldState.error && (
              <FormHelperText error>{fieldState.error.message}</FormHelperText>
            )}
          </Box>
        )}
      />

      {fundingMethod === "department" && (
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            bgcolor: "action.hover",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="caption"
              fontWeight={600}
              color="text.secondary"
              sx={{ textTransform: "uppercase", letterSpacing: 0.5, display: "block" }}
            >
              {departmentCardTitle}
            </Typography>
            <Typography variant="h6" fontWeight={700} color="primary" sx={{ mt: 0.5 }}>
              ₹{totalCost.toFixed(2)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              100% full amount allocated from department budget.
            </Typography>
          </Box>
          <Chip label="Full Department Coverage" size="small" color="default" />
        </Paper>
      )}

      {fundingMethod === "self_support" && (
        <Paper
          variant="outlined"
          sx={{
            p: 2,
            bgcolor: "action.hover",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 2,
          }}
        >
          <Box>
            <Typography
              variant="caption"
              fontWeight={600}
              color="text.secondary"
              sx={{ textTransform: "uppercase", letterSpacing: 0.5, display: "block" }}
            >
              {selfSupportCardTitle}
            </Typography>
            <Typography variant="h6" fontWeight={700} color="primary" sx={{ mt: 0.5 }}>
              ₹{totalCost.toFixed(2)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              100% full amount covered through self support.
            </Typography>
          </Box>
          <Chip label="Full Self Support Coverage" size="small" color="default" />
        </Paper>
      )}

      {showBalanceBanner && (
        <Alert
          severity="success"
          variant="outlined"
          icon={<CheckOutlined fontSize="small" />}
          action={
            <Chip
              label="Fully Covered"
              size="small"
              color="success"
              variant="outlined"
              sx={{ fontSize: 10 }}
            />
          }
        >
          <Typography variant="caption" component="span">
            Total Funding: <strong>₹{totalCost.toFixed(2)}</strong> (Full amount covered by{" "}
            {fundingMethod === "self_support" ? "Self Support" : "Department"})
          </Typography>
        </Alert>
      )}
    </Stack>
  );
}

function DraftOrderReviewDialog({
  draftOrder,
  submitting,
  onClose,
  onSubmitDraft,
  title,
  description,
  firstLabel,
  firstValue,
  secondLabel,
  secondValue,
  deptName,
  branchName,
  itemsTitle,
  showItemSize = false,
}) {
  const total = (draftOrder?.items || []).reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.price) || 0),
    0
  );

  return (
    <Dialog
      open={Boolean(draftOrder)}
      onClose={(_, reason) => {
        if (submitting && (reason === "backdropClick" || reason === "escapeKeyDown")) return;
        onClose();
      }}
      maxWidth="sm"
      fullWidth
    >
      <DialogTitle>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
          <Typography variant="h6" component="span" fontWeight={700}>
            {title}
          </Typography>
          <Chip
            label={(draftOrder?.status || "draft").replace(/_/g, " ").toUpperCase()}
            size="small"
            variant="outlined"
          />
        </Stack>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2}>
          <DialogContentText>{description}</DialogContentText>

          <Paper variant="outlined" sx={{ p: 1.5, bgcolor: "action.hover" }}>
            <Grid container spacing={1.5}>
              <Grid size={{ xs: 6 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  {firstLabel}
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {firstValue}
                </Typography>
              </Grid>
              {secondLabel && (
                <Grid size={{ xs: 6 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    {secondLabel}
                  </Typography>
                  <Typography variant="body2" fontWeight={500}>
                    {secondValue}
                  </Typography>
                </Grid>
              )}
              <Grid size={{ xs: 6 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Department
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {draftOrder?.department?.name || deptName}
                </Typography>
              </Grid>
              <Grid size={{ xs: 6 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Branch / Campus
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {draftOrder?.branch?.name || branchName}
                </Typography>
              </Grid>
              <Grid size={{ xs: secondLabel ? 12 : 6 }}>
                <Typography variant="caption" color="text.secondary" display="block">
                  Assigned Shops
                </Typography>
                <Typography variant="body2" fontWeight={500}>
                  {draftOrder?.shop?.name || "All Shops"}
                </Typography>
              </Grid>
            </Grid>
          </Paper>

          <Stack spacing={1}>
            <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between" }}>
              <Typography variant="body2" fontWeight={600}>
                {itemsTitle}
              </Typography>
              <Typography variant="body2" fontWeight={600}>
                Total: ₹{total.toFixed(2)}
              </Typography>
            </Stack>

            <Paper variant="outlined" sx={{ p: 1.5, maxHeight: 192, overflowY: "auto" }}>
              <Stack spacing={1}>
                {(draftOrder?.items || []).map((item, index) => (
                  <Stack
                    key={`${item.item || item.name}-${index}`}
                    direction="row"
                    sx={{ justifyContent: "space-between", gap: 1.5 }}
                  >
                    <Typography variant="body2">
                      {item.name || "Order item"}
                      {showItemSize && (item.size || item.customSize)
                        ? ` (${item.customSize || item.size})`
                        : ""}{" "}
                      × {item.quantity || 1}
                    </Typography>
                    <Typography variant="body2" fontWeight={500} sx={{ flexShrink: 0 }}>
                      ₹{((Number(item.price) || 0) * (Number(item.quantity) || 1)).toFixed(2)}
                    </Typography>
                  </Stack>
                ))}
              </Stack>
            </Paper>
          </Stack>
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button variant="outlined" onClick={onClose} disabled={submitting}>
          Keep as Draft
        </Button>
        <Button variant="contained" onClick={onSubmitDraft} disabled={submitting}>
          {submitting ? "Submitting..." : "Submit for Approval"}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

export default function OrderCreation() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const {
    eventOrders,
    xeroxOrders,
    services,
    shops,
    branches,
    departments,
    search,
    settings,
  } = useApi();
  const { createPreset } = useLoader();

  const branchList = useBranchStore((s) => s.list) || branches?.state || [];
  const deptList = useDepartmentStore((s) => s.list) || departments?.state || [];
  const storeServices = useServiceStore((s) => s.list);
  const servicesLoading = useServiceStore(
    (s) => s.loading?.getAll || s.loading?.global || false
  );
  const serviceList =
    storeServices && storeServices.length > 0 ? storeServices : services?.state || [];
  const shopList = useShopStore((s) => s.list) || shops?.state || [];

  const tabParam = searchParams.get("tab");
  const getNormalizedTab = (t) => {
    if (t === "xerox") return "xerox";
    if (t === "work-order" || t === "event" || t === "work") return "work-order";
    return "xerox";
  };
  const [activeTab, setActiveTab] = useState(getNormalizedTab(tabParam));

  useEffect(() => {
    if (tabParam) {
      setActiveTab(getNormalizedTab(tabParam));
    }
  }, [tabParam]);

  const loadResources = createPreset(services, shops, branches, departments, settings);

  useEffect(() => {
    loadResources();
  }, []);

  const settingConfig = useSettingStore((s) => s.config);

  const collegeEmail =
    settingConfig?.srmCollegeEmail ||
    settings?.config?.srmCollegeEmail ||
    settings?.state?.srmCollegeEmail ||
    settings?.data?.srmCollegeEmail ||
    (Array.isArray(settings?.state) ? settings.state[0]?.srmCollegeEmail : null) ||
    settings?.srmCollegeEmail ||
    "srm.netevents@gmail.com";

  const handleTabChange = (_, val) => {
    setActiveTab(val);
    setSearchParams({ tab: val });
  };

  const userBranchId =
    typeof user?.branch === "object"
      ? user.branch?._id || user.branch?.id
      : user?.branch || "";
  const userDeptId =
    typeof user?.department === "object"
      ? user.department?._id || user.department?.id
      : user?.department || "";
  const isSuperAdmin = user?.role === "super_admin";

  return (
    <Stack spacing={3}>
      <Box>
        <Typography variant="h5" component="h1" fontWeight={700}>
          Create Requisition Order
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Generate standard departmental Xerox orders or campus Event Orders.
        </Typography>
      </Box>

      <Tabs
        value={activeTab}
        onChange={handleTabChange}
        aria-label="Order requisition type"
        sx={{ borderBottom: 1, borderColor: "divider" }}
      >
        <Tab
          value="xerox"
          icon={<PrintOutlined fontSize="small" />}
          iconPosition="start"
          label="Xerox Order"
          sx={{ fontWeight: 600, textTransform: "none", minHeight: 44 }}
        />
        <Tab
          value="work-order"
          icon={<EventOutlined fontSize="small" />}
          iconPosition="start"
          label="Event Order"
          sx={{ fontWeight: 600, textTransform: "none", minHeight: 44 }}
        />
      </Tabs>

      {activeTab === "xerox" && (
        <XeroxOrderForm
          user={user}
          isSuperAdmin={isSuperAdmin}
          userBranchId={userBranchId}
          userDeptId={userDeptId}
          branches={branchList}
          departments={deptList}
          shops={shopList}
          searchProducts={search?.searchProducts}
          collegeEmail={collegeEmail}
          onSubmitSuccess={() =>
            navigate(
              user?.role === "department_admin"
                ? "/department_admin/"
                : `/${user?.role}/xerox-order`
            )
          }
          onCancel={() =>
            navigate(
              user?.role === "department_admin"
                ? "/department_admin/"
                : `/${user?.role}/xerox-order`
            )
          }
          xeroxOrders={xeroxOrders}
        />
      )}

      {activeTab === "work-order" && (
        <EventOrderForm
          user={user}
          isSuperAdmin={isSuperAdmin}
          userBranchId={userBranchId}
          userDeptId={userDeptId}
          branches={branchList}
          departments={deptList}
          shops={shopList}
          services={(serviceList || []).filter(isWorkOrderService)}
          servicesLoading={servicesLoading}
          searchProducts={search?.searchProducts}
          collegeEmail={collegeEmail}
          onSubmitSuccess={() =>
            navigate(
              user?.role === "department_admin"
                ? "/department_admin/"
                : `/${user?.role}/event-order`
            )
          }
          onCancel={() =>
            navigate(
              user?.role === "department_admin"
                ? "/department_admin/"
                : `/${user?.role}/event-order`
            )
          }
          eventOrders={eventOrders}
        />
      )}
    </Stack>
  );
}

// ==========================================
// Event Order Item Row Builder
// ==========================================
const buildEventOrderItemRow = (selectedItem) => {
  const rawSizes = selectedItem.sizes || selectedItem.details?.sizes || [];

  const itemIsCustom = Boolean(
    selectedItem.isCustomSize ?? selectedItem.details?.isCustomSize ?? true
  );

  let itemSizes = Array.isArray(rawSizes) ? [...rawSizes] : [];
  if (itemSizes.length > 0) {
    itemSizes = itemSizes.filter((s) =>
      typeof s === "object" ? s.size !== "Standard" : s !== "Standard"
    );
  }

  const firstSize = itemSizes.length > 0 ? itemSizes[0] : null;
  const initialSize = firstSize
    ? typeof firstSize === "object"
      ? firstSize.size
      : firstSize
    : itemIsCustom
      ? "Custom"
      : "Standard";

  let initialPrice = Number(selectedItem.price) || 0;
  if (
    firstSize &&
    typeof firstSize === "object" &&
    firstSize.price !== undefined &&
    firstSize.price !== null &&
    Number(firstSize.price) > 0
  ) {
    initialPrice = Number(firstSize.price) || 0;
  } else if (initialSize === "Custom") {
    initialPrice = 0;
  }

  const dimMatch =
    typeof initialSize === "string"
      ? initialSize.match(/^(\d+(?:\.\d+)?)\s*[xX*×]\s*(\d+(?:\.\d+)?)$/)
      : null;
  const initialWidth = dimMatch ? Number(dimMatch[2]) : "";
  const initialHeight = dimMatch ? Number(dimMatch[1]) : "";
  const initialUnit =
    selectedItem.unit === "inch" || selectedItem.details?.unit === "inch"
      ? "inch"
      : "ft";
  const initialCustomSize = dimMatch
    ? `${dimMatch[1]}×${dimMatch[2]} ${initialUnit}`
    : "";

  return {
    type: "Service",
    item: selectedItem._id || selectedItem.id,
    name: selectedItem.name,
    quantity: 1,
    price: initialPrice,
    variant: selectedItem.variant || null,
    size: initialSize,
    customSize: initialCustomSize,
    customWidth: initialWidth,
    customHeight: initialHeight,
    customUnit: initialUnit,
    customRate:
      Number(selectedItem.price) ||
      (firstSize && typeof firstSize === "object" && Number(firstSize.price)) ||
      0,
    sizes: itemSizes,
    hasSizes: true,
    isCustomSize: itemIsCustom,
    isWorkOrder: true,
    customPriceAdded: false,
    attachment: null,
    attachmentFile: null,
  };
};

function EventOrderForm({
  user,
  userBranchId,
  userDeptId,
  branches,
  departments,
  services,
  servicesLoading = false,
  collegeEmail = "srmxerox@srmist.edu.in",
  onSubmitSuccess,
  onCancel,
  eventOrders,
}) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [draftOrder, setDraftOrder] = useState(null);
  const [serviceRequirements, setServiceRequirements] = useState({});
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [serviceSearch, setServiceSearch] = useState("");

  const defaultMinDate = new Date(Date.now() + 72 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const form = useForm({
    resolver: zodResolver(eventOrderCreateSchema),
    defaultValues: {
      branch: userBranchId ? String(userBranchId) : "",
      department: userDeptId ? String(userDeptId) : "",
      eventName: "",
      eventStartDate: defaultMinDate,
      eventEndDate: defaultMinDate,
      eventVenues: [],
      convenors: [],
      coordinators: [],
      approvedReferralNumber: "",
      approvedDate: new Date().toISOString().slice(0, 10),
      attachmentEmail: "",
      fundingMethod: "department",
      managementAmount: 0,
      self_supports: [],
      registrationFeeAmount: 0,
      items: [],
    },
  });

  useEffect(() => {
    const bId =
      user?.branch?._id ||
      user?.branch?.id ||
      (typeof user?.branch === "string" ? user.branch : "") ||
      userBranchId ||
      branches[0]?._id ||
      branches[0]?.id;
    if (bId && !form.getValues("branch")) {
      form.setValue("branch", String(bId));
    }
    const dId =
      user?.department?._id ||
      user?.department?.id ||
      (typeof user?.department === "string" ? user.department : "") ||
      userDeptId ||
      departments[0]?._id ||
      departments[0]?.id;
    if (dId && !form.getValues("department")) {
      form.setValue("department", String(dId));
    }
  }, [user, userBranchId, userDeptId, branches, departments, form]);

  const { branchName, deptName } = resolveBranchAndDeptNames(
    user,
    userBranchId,
    userDeptId,
    branches,
    departments
  );

  const {
    fields: itemFields,
    append: appendItem,
    remove: removeItem,
    replace: replaceItems,
  } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch("items") || [];
  const watchedFundingMethod = form.watch("fundingMethod") || "department";

  const totalCost = watchedItems.reduce(
    (sum, i) => sum + (Number(i?.quantity) || 0) * (Number(i?.price) || 0),
    0
  );

  const workOrderServices = useMemo(
    () => (services || []).filter(isWorkOrderService),
    [services]
  );

  const unselectedCount = useMemo(
    () =>
      workOrderServices.filter(
        (s) => !serviceRequirements[String(s._id || s.id || "")]
      ).length,
    [workOrderServices, serviceRequirements]
  );

  const filteredServices = useMemo(() => {
    if (!serviceSearch.trim()) return workOrderServices;
    const q = serviceSearch.toLowerCase().trim();
    return workOrderServices.filter(
      (s) =>
        s?.name?.toLowerCase().includes(q) ||
        s?.code?.toLowerCase().includes(q) ||
        s?.description?.toLowerCase().includes(q)
    );
  }, [workOrderServices, serviceSearch]);

  const alphabetizedServices = useMemo(
    () =>
      [...filteredServices].sort((a, b) =>
        String(a?.name || "").localeCompare(String(b?.name || ""), undefined, {
          sensitivity: "base",
        })
      ),
    [filteredServices]
  );

  const handleMarkRemainingNotRequired = () => {
    setServiceRequirements((prev) => {
      const updated = { ...prev };
      workOrderServices.forEach((s) => {
        const sId = String(s._id || s.id || "");
        if (sId && !updated[sId]) {
          updated[sId] = "not_required";
        }
      });
      return updated;
    });
    toast.info("All remaining services marked as Not Required.");
  };

  const recalcCustomPrice = (index, width, height, unit = "ft", rate) => {
    const w = Number(width) || 0;
    const h = Number(height) || 0;
    const r = Number(rate) || 0;
    const isInch = unit === "inch" || unit === "in";

    if (w > 0 && h > 0) {
      const sqft = isInch
        ? Math.round(((w * h) / 144) * 100) / 100
        : Math.round(w * h * 100) / 100;
      const calculatedPrice = r > 0 ? Math.round(sqft * r * 100) / 100 : 0;
      const label = `${h}×${w} ${unit}${sqft > 0 ? ` (${sqft} sq.ft)` : ""}`;

      if (calculatedPrice > 0) {
        form.setValue(`items.${index}.price`, calculatedPrice, {
          shouldValidate: true,
        });
      }
      form.setValue(`items.${index}.customSize`, label, {
        shouldValidate: true,
      });
      form.setValue(`items.${index}.customWidth`, width, {
        shouldValidate: true,
      });
      form.setValue(`items.${index}.customHeight`, height, {
        shouldValidate: true,
      });
      form.setValue(`items.${index}.customUnit`, unit, {
        shouldValidate: true,
      });
      form.setValue(`items.${index}.customPriceAdded`, true, {
        shouldValidate: true,
      });
    } else {
      const label = w > 0 && h > 0 ? `${h}×${w} ${unit}` : "";
      form.setValue(`items.${index}.customSize`, label);
    }
  };

  const handleServiceRequirementChange = (service, requirement) => {
    if (!service) return;
    const sId = String(service._id || service.id || "");
    if (!sId) return;

    setServiceRequirements((prev) => {
      const updated = { ...prev };
      if (!requirement) {
        delete updated[sId];
      } else {
        updated[sId] = requirement;
      }
      return updated;
    });

    const currentItems = form.getValues("items") || [];

    if (requirement === "required") {
      const exists = currentItems.some((i) => String(i.item) === sId);
      if (!exists) {
        const newRow = buildEventOrderItemRow(service);
        if (newRow) appendItem(newRow, { shouldFocus: false });
      }
    } else {
      const remainingItems = currentItems.filter((i) => String(i.item) !== sId);
      replaceItems(remainingItems);
    }
  };

  const handleAddServiceInstance = (serviceName, serviceItemId) => {
    const parentService = workOrderServices.find(
      (s) => String(s._id || s.id) === String(serviceItemId)
    );
    if (parentService) {
      appendItem(buildEventOrderItemRow(parentService), { shouldFocus: false });
      toast.info(`Added another item row for "${parentService.name}".`);
    } else {
      appendItem(
        {
          type: "Service",
          item: serviceItemId,
          name: serviceName,
          quantity: 1,
          price: 0,
          size: "Standard",
          customSize: "",
          customWidth: 0,
          customHeight: 0,
          customUnit: "ft",
          customRate: 0,
          sizes: [],
          hasSizes: true,
          isCustomSize: false,
          isWorkOrder: true,
          customPriceAdded: false,
          attachment: null,
          attachmentFile: null,
        },
        { shouldFocus: false }
      );
      toast.info(`Added another item row for "${serviceName}".`);
    }
  };

  const handleRemoveItemRow = (idx, serviceItemId) => {
    const currentItems = form.getValues("items") || [];
    removeItem(idx);

    const remainingForService = currentItems.filter(
      (item, i) => i !== idx && String(item.item) === String(serviceItemId)
    );
    if (remainingForService.length === 0) {
      setServiceRequirements((prev) => ({
        ...prev,
        [String(serviceItemId)]: "not_required",
      }));
    }
  };

  const handleItemFileChange = (index, file) => {
    if (file && !isAllowedAttachmentFile(file)) {
      toast.error("Only PDF and image files (PNG, JPEG, WEBP, GIF) are allowed");
      const inputEl = document.getElementById(`item-attachment-${index}`);
      if (inputEl) inputEl.value = "";
      return;
    }
    if (file && file.size > 2 * 1024 * 1024) {
      toast.error("Each proof document must be 2MB or less");
      const inputEl = document.getElementById(`item-attachment-${index}`);
      if (inputEl) inputEl.value = "";
      return;
    }
    form.setValue(`items.${index}.attachmentFile`, file, { shouldValidate: true });
    if (file) {
      form.setValue(
        `items.${index}.attachment`,
        {
          filename: file.name,
          mimetype: file.type,
        },
        { shouldValidate: true }
      );
    } else {
      form.setValue(`items.${index}.attachment`, null, { shouldValidate: true });
    }
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const { ...rest } = data;
      const isDept =
        rest.fundingMethod === "department" || rest.fundingMethod === "management";
      if (isDept) {
        rest.managementAmount = totalCost;
        rest.self_supports = [];
      } else {
        rest.managementAmount = 0;
        rest.self_supports = [{ name: "Self Support", amount: totalCost }];
      }
      delete rest.fundingMethod;
      delete rest.registrationFeeAmount;
      delete rest.shop;
      delete rest.code;

      rest.eventDate = rest.eventStartDate || rest.eventDate;

      const itemAttachmentFiles = [];
      if (Array.isArray(rest.items)) {
        rest.items = rest.items.map((item, idx) => {
          const { attachmentFile, ...cleanItem } = item;
          if (attachmentFile) {
            itemAttachmentFiles.push({ index: idx, file: attachmentFile });
          }
          return cleanItem;
        });
      }

      const formData = new FormData();
      Object.entries(rest).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          formData.append(key, typeof val === "object" ? JSON.stringify(val) : String(val));
        }
      });

      itemAttachmentFiles.forEach(({ index, file }) => {
        formData.append(`item_attachment_${index}`, file);
      });

      const createdDraft = await eventOrders.crud.create(formData);
      if (createdDraft) {
        setDraftOrder(createdDraft);
      } else {
        toast.error(
          "The draft was created but its details could not be loaded. Check the Event Orders list."
        );
        onSubmitSuccess();
      }
    } catch {
      // Error handled by CRUD layer
    } finally {
      setSubmitting(false);
    }
  };

  const closeDraftDialog = () => {
    setDraftOrder(null);
    onSubmitSuccess();
  };

  const submitDraft = async () => {
    const draftOrderId = draftOrder?._id || draftOrder?.id;
    if (!draftOrderId) {
      toast.error("The draft order could not be submitted because its ID is missing.");
      return;
    }

    setSubmitting(true);
    try {
      await eventOrders.submit(draftOrderId);
      closeDraftDialog();
    } catch {
      // Error handled by CRUD layer
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = (errors) => {
    console.error("Event Order validation errors:", errors);
    const msgs = [];
    if (errors.eventName) msgs.push(errors.eventName.message || "Event Name is required");
    if (errors.eventStartDate)
      msgs.push(errors.eventStartDate.message || "Event Start Date is required");
    if (errors.approvedReferralNumber)
      msgs.push(
        errors.approvedReferralNumber.message || "Approved Referral Number is required"
      );
    if (errors.approvedDate)
      msgs.push(errors.approvedDate.message || "Approved Date is required");
    if (errors.attachmentEmail)
      msgs.push(errors.attachmentEmail.message || "Valid Email is required");
    if (errors.items) {
      if (typeof errors.items.message === "string") {
        msgs.push(errors.items.message);
      } else if (Array.isArray(errors.items)) {
        errors.items.forEach((itemErr, idx) => {
          if (itemErr?.attachment)
            msgs.push(
              `Item #${idx + 1}: ${itemErr.attachment.message || "Attach approved draft is required"}`
            );
          if (itemErr?.item) msgs.push(`Item #${idx + 1}: Please select a service`);
        });
      }
    }
    toast.error(msgs[0] || "Please check required fields in the form");
  };

  const handleFormSubmit = (e) => {
    setAttemptedSubmit(true);

    if (workOrderServices.length > 0) {
      const unselectedServices = workOrderServices.filter(
        (s) => !serviceRequirements[String(s._id || s.id)]
      );
      if (unselectedServices.length > 0) {
        e.preventDefault();
        toast.error(
          `Please mark each service as either Required or Not Required ("${unselectedServices[0].name}" is pending).`
        );
        return;
      }

      const hasRequired = Object.values(serviceRequirements).some((v) => v === "required");
      if (!hasRequired) {
        e.preventDefault();
        toast.error("Please mark at least one service as Required.");
        return;
      }
    }

    const currentItems = form.getValues("items") || [];
    if (currentItems.length === 0) {
      e.preventDefault();
      toast.error("Please configure at least one required service item.");
      return;
    }

    form.handleSubmit(onSubmit, onInvalid)(e);
  };

  return (
    <Card variant="outlined">
      <CardHeader
        title={
          <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
            <EventOutlined color="primary" fontSize="small" />
            <Typography variant="h6" fontWeight={700}>
              Event Order Specifications
            </Typography>
          </Stack>
        }
        subheader="For seminars, conferences, symposiums, departmental celebrations, and custom event printing."
        action={
          <Chip
            label="Minimum 72h advance notice required"
            size="small"
            color="default"
            sx={{ mt: 0.5 }}
          />
        }
      />

      <CardContent>
        <Box component="form" onSubmit={handleFormSubmit}>
          <Stack spacing={3}>
            <CollegeEmailNote collegeEmail={collegeEmail} />

            <BranchDeptEmailRow
              form={form}
              branchName={branchName}
              deptName={deptName}
              emailLabel="Enter Your E mail"
              emailPlaceholder="name@srmist.edu.in"
              emailFieldId="event-attachment-email"
            />

            <Divider />

            {/* Section 1: Event Details */}
            <Stack spacing={2}>
              <Typography variant="subtitle1" fontWeight={600} color="primary">
                1. Event Details
              </Typography>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 8 }}>
                  <Controller
                    control={form.control}
                    name="eventName"
                    render={({ field, fieldState }) => (
                      <Box>
                        <FieldLabel htmlFor="event-name-input">Event name *</FieldLabel>
                        <TextField
                          id="event-name-input"
                          size="small"
                          fullWidth
                          placeholder="e.g. International Conference on Computational Intelligence 2026"
                          {...field}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      </Box>
                    )}
                  />
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={form.control}
                    name="eventStartDate"
                    render={({ field, fieldState }) => (
                      <Box>
                        <FieldLabel htmlFor="event-start-date">Event Date *</FieldLabel>
                        <MuiDatePicker
                          id="event-start-date"
                          value={field.value}
                          onChange={field.onChange}
                          minDate={defaultMinDate}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      </Box>
                    )}
                  />
                </Grid>
              </Grid>

              <Grid container spacing={2}>
                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={form.control}
                    name="approvedReferralNumber"
                    render={({ field, fieldState }) => (
                      <Box>
                        <FieldLabel htmlFor="event-referral-number">
                          Approval Referral Number *
                        </FieldLabel>
                        <TextField
                          id="event-referral-number"
                          size="small"
                          fullWidth
                          placeholder="e.g. SRM/CSE/EVT/2026/042"
                          {...field}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      </Box>
                    )}
                  />
                </Grid>

                <Grid size={{ xs: 12, md: 4 }}>
                  <Controller
                    control={form.control}
                    name="approvedDate"
                    render={({ field, fieldState }) => (
                      <Box>
                        <FieldLabel htmlFor="event-approved-date">Approval Date *</FieldLabel>
                        <MuiDatePicker
                          id="event-approved-date"
                          value={field.value}
                          onChange={field.onChange}
                          error={Boolean(fieldState.error)}
                          helperText={fieldState.error?.message}
                        />
                      </Box>
                    )}
                  />
                </Grid>
              </Grid>
            </Stack>

            <Divider />

            {/* Section 2: Event Order Services Checklist */}
            <Stack id="section-event-services-checklist" spacing={2}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", gap: 1.5 }}
              >
                <Box>
                  <Typography variant="subtitle1" fontWeight={600} color="primary">
                    2. Event Order Services
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Please mark each service as either{" "}
                    <Box component="span" sx={{ fontWeight: 600, color: "text.primary" }}>
                      Required
                    </Box>{" "}
                    or{" "}
                    <Box component="span" sx={{ fontWeight: 600, color: "text.primary" }}>
                      Not Required
                    </Box>{" "}
                    (mandatory for all services).
                  </Typography>
                </Box>

                <Stack direction="row" spacing={1}>
                  <Chip
                    label={`${
                      Object.values(serviceRequirements).filter((v) => v === "required").length
                    } Required`}
                    size="small"
                    variant="outlined"
                  />
                  {workOrderServices.length > 0 && (
                    <Chip
                      label={`${Object.keys(serviceRequirements).length} of ${
                        workOrderServices.length
                      } Selected`}
                      size="small"
                    />
                  )}
                </Stack>
              </Stack>

              {workOrderServices.length > 0 && (
                <Stack
                  direction={{ xs: "column", sm: "row" }}
                  sx={{ alignItems: { sm: "center" }, justifyContent: "space-between", gap: 1.5 }}
                >
                  <TextField
                    size="small"
                    placeholder="Search event services..."
                    value={serviceSearch}
                    onChange={(e) => setServiceSearch(e.target.value)}
                    sx={{ maxWidth: 320, width: "100%" }}
                    slotProps={{
                      input: {
                        startAdornment: (
                          <InputAdornment position="start">
                            <SearchOutlined fontSize="small" color="action" />
                          </InputAdornment>
                        ),
                        endAdornment: serviceSearch ? (
                          <InputAdornment position="end">
                            <IconButton
                              size="small"
                              aria-label="Clear service search"
                              onClick={() => setServiceSearch("")}
                            >
                              <CloseOutlined fontSize="small" />
                            </IconButton>
                          </InputAdornment>
                        ) : null,
                      },
                    }}
                  />

                  {unselectedCount > 0 && (
                    <Button
                      type="button"
                      variant="outlined"
                      size="small"
                      onClick={handleMarkRemainingNotRequired}
                    >
                      Mark {unselectedCount} Remaining as Not Required
                    </Button>
                  )}
                </Stack>
              )}

              {servicesLoading && workOrderServices.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 3, textAlign: "center" }}>
                  <Stack direction="row" sx={{ alignItems: "center", justifyContent: "center", gap: 1 }}>
                    <CircularProgress size={18} />
                    <Typography variant="body2" color="text.secondary">
                      Loading event order services...
                    </Typography>
                  </Stack>
                </Paper>
              ) : workOrderServices.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 3, textAlign: "center" }}>
                  <Typography variant="body2" color="text.secondary">
                    No event order services configured. Please contact administrator.
                  </Typography>
                </Paper>
              ) : filteredServices.length === 0 ? (
                <Paper variant="outlined" sx={{ p: 3, textAlign: "center" }}>
                  <Typography variant="caption" color="text.secondary">
                    No services match &ldquo;{serviceSearch}&rdquo;.
                  </Typography>
                </Paper>
              ) : (
                <Paper variant="outlined" sx={{ overflow: "hidden" }}>
                  <Stack divider={<Divider />}>
                    {alphabetizedServices.map((service, serviceIndex) => {
                      if (!service) return null;
                      const sId = String(service._id || service.id || "");
                      if (!sId) return null;
                      const currentReq = serviceRequirements[sId];
                      const isUnselected = attemptedSubmit && !currentReq;
                      const isRequired = currentReq === "required";

                      const serviceItemEntries = itemFields
                        .map((field, idx) => ({ field, idx }))
                        .filter(({ idx }) => String(form.watch(`items.${idx}.item`) || "") === sId);

                      return (
                        <Box
                          key={sId}
                          sx={{
                            border: isUnselected ? 2 : 0,
                            borderColor: isUnselected ? "error.main" : "transparent",
                            bgcolor: isUnselected
                              ? "error.lighter"
                              : isRequired
                                ? "action.selected"
                                : "background.paper",
                          }}
                        >
                          <Stack
                            direction={{ xs: "column", sm: "row" }}
                            sx={{
                              p: 2,
                              alignItems: { sm: "center" },
                              justifyContent: "space-between",
                              gap: 1.5,
                            }}
                          >
                            <Typography variant="body2" fontWeight={600}>
                              {serviceIndex + 1}. Do you need {service.name}?
                            </Typography>

                            <Paper
                              variant="outlined"
                              sx={{
                                p: 0.5,
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 0.5,
                                bgcolor: "action.hover",
                                alignSelf: { xs: "flex-start", sm: "auto" },
                              }}
                            >
                              <Stack
                                component="label"
                                htmlFor={`req-required-${sId}`}
                                direction="row"
                                sx={{
                                  alignItems: "center",
                                  gap: 0.5,
                                  pr: 1.5,
                                  pl: 0.5,
                                  py: 0.25,
                                  borderRadius: 1,
                                  cursor: "pointer",
                                  bgcolor: isRequired ? "background.paper" : "transparent",
                                  border: 1,
                                  borderColor: isRequired ? "success.main" : "transparent",
                                }}
                              >
                                <Checkbox
                                  id={`req-required-${sId}`}
                                  size="small"
                                  color="success"
                                  checked={isRequired}
                                  slotProps={{
                                    input: {
                                      "aria-label": `Required for ${service.name}`,
                                    },
                                  }}
                                  onChange={(e) => {
                                    handleServiceRequirementChange(
                                      service,
                                      e.target.checked ? "required" : null
                                    );
                                  }}
                                />
                                <Typography
                                  variant="caption"
                                  fontWeight={isRequired ? 600 : 500}
                                  color={isRequired ? "success.main" : "text.primary"}
                                >
                                  Required
                                </Typography>
                              </Stack>

                              <Stack
                                component="label"
                                htmlFor={`req-not-required-${sId}`}
                                direction="row"
                                sx={{
                                  alignItems: "center",
                                  gap: 0.5,
                                  pr: 1.5,
                                  pl: 0.5,
                                  py: 0.25,
                                  borderRadius: 1,
                                  cursor: "pointer",
                                  bgcolor:
                                    currentReq === "not_required"
                                      ? "background.paper"
                                      : "transparent",
                                  border: 1,
                                  borderColor:
                                    currentReq === "not_required"
                                      ? "text.secondary"
                                      : "transparent",
                                }}
                              >
                                <Checkbox
                                  id={`req-not-required-${sId}`}
                                  size="small"
                                  checked={currentReq === "not_required"}
                                  slotProps={{
                                    input: {
                                      "aria-label": `Not Required for ${service.name}`,
                                    },
                                  }}
                                  onChange={(e) => {
                                    handleServiceRequirementChange(
                                      service,
                                      e.target.checked ? "not_required" : null
                                    );
                                  }}
                                />
                                <Typography
                                  variant="caption"
                                  fontWeight={currentReq === "not_required" ? 600 : 500}
                                  color={
                                    currentReq === "not_required"
                                      ? "text.primary"
                                      : "text.secondary"
                                  }
                                >
                                  Not Required
                                </Typography>
                              </Stack>
                            </Paper>
                          </Stack>

                          {isRequired && (
                            <Box
                              sx={{
                                px: 2,
                                pb: 2,
                                pt: 1.5,
                                borderTop: 1,
                                borderColor: "divider",
                                bgcolor: "action.hover",
                              }}
                            >
                              <Stack spacing={1.5}>
                                <Stack
                                  direction="row"
                                  sx={{ alignItems: "center", justifyContent: "space-between" }}
                                >
                                  <Stack direction="row" sx={{ alignItems: "center", gap: 0.75 }}>
                                    <EventOutlined color="primary" fontSize="small" />
                                    <Typography variant="caption" fontWeight={600} color="primary">
                                      {service.name} Specifications
                                    </Typography>
                                  </Stack>
                                  <Chip
                                    size="small"
                                    variant="outlined"
                                    label={`${serviceItemEntries.length} ${
                                      serviceItemEntries.length === 1
                                        ? "Configuration"
                                        : "Configurations"
                                    }`}
                                  />
                                </Stack>

                                {serviceItemEntries.map(({ field, idx }, entryIdx) => {
                                  const itemServiceId = form.watch(`items.${idx}.item`);
                                  const currentAttachment = form.watch(`items.${idx}.attachment`);
                                  const currentSizeVal = form.watch(`items.${idx}.size`) || "";
                                  const currentSizes = form.watch(`items.${idx}.sizes`) || [];
                                  const attachmentErr =
                                    form.formState.errors?.items?.[idx]?.attachment;

                                  return (
                                    <Paper key={field.id} variant="outlined" sx={{ p: 2 }}>
                                      <Stack spacing={2}>
                                        {serviceItemEntries.length > 1 && (
                                          <Stack
                                            direction="row"
                                            sx={{
                                              alignItems: "center",
                                              justifyContent: "space-between",
                                              pb: 1,
                                              borderBottom: 1,
                                              borderColor: "divider",
                                            }}
                                          >
                                            <Typography
                                              variant="caption"
                                              fontWeight={600}
                                              color="text.secondary"
                                            >
                                              Configuration #{entryIdx + 1}
                                            </Typography>
                                            <IconButton
                                              size="small"
                                              color="error"
                                              title="Remove this configuration"
                                              onClick={() =>
                                                handleRemoveItemRow(idx, itemServiceId)
                                              }
                                            >
                                              <DeleteOutlineOutlined fontSize="small" />
                                            </IconButton>
                                          </Stack>
                                        )}

                                        <Grid container spacing={1.5} sx={{ alignItems: "flex-start" }}>
                                          <Grid size={{ xs: 12, md: 3 }}>
                                            <Stack
                                              direction="row"
                                              sx={{
                                                alignItems: "center",
                                                justifyContent: "space-between",
                                                mb: 0.75,
                                              }}
                                            >
                                              <Typography
                                                component="label"
                                                htmlFor={`event-size-${idx}`}
                                                variant="caption"
                                                fontWeight={600}
                                              >
                                                Size / Variant
                                              </Typography>
                                              {currentSizeVal === "Custom" && (
                                                <Typography
                                                  variant="caption"
                                                  color="primary"
                                                  fontWeight={600}
                                                >
                                                  Custom Specs
                                                </Typography>
                                              )}
                                            </Stack>
                                            <Select
                                              id={`event-size-${idx}`}
                                              size="small"
                                              fullWidth
                                              displayEmpty
                                              value={currentSizeVal}
                                              onChange={(e) => {
                                                const val = e.target.value;
                                                form.setValue(`items.${idx}.size`, val, {
                                                  shouldValidate: true,
                                                });
                                                if (val !== "Custom") {
                                                  const dimMatch =
                                                    typeof val === "string"
                                                      ? val.match(
                                                          /^(\d+(?:\.\d+)?)\s*[xX*×]\s*(\d+(?:\.\d+)?)$/
                                                        )
                                                      : null;
                                                  if (dimMatch) {
                                                    const d1 = Number(dimMatch[1]);
                                                    const d2 = Number(dimMatch[2]);
                                                    const u =
                                                      form.watch(`items.${idx}.customUnit`) || "ft";
                                                    const sqft = Math.round(d1 * d2 * 100) / 100;
                                                    form.setValue(`items.${idx}.customWidth`, d2, {
                                                      shouldValidate: true,
                                                    });
                                                    form.setValue(`items.${idx}.customHeight`, d1, {
                                                      shouldValidate: true,
                                                    });
                                                    form.setValue(
                                                      `items.${idx}.customSize`,
                                                      `${d1}×${d2} ${u}${
                                                        sqft > 0 ? ` (${sqft} sq.ft)` : ""
                                                      }`,
                                                      { shouldValidate: true }
                                                    );
                                                  } else {
                                                    form.setValue(`items.${idx}.customSize`, "");
                                                    form.setValue(`items.${idx}.customWidth`, "");
                                                    form.setValue(`items.${idx}.customHeight`, "");
                                                  }
                                                  form.setValue(
                                                    `items.${idx}.customPriceAdded`,
                                                    false
                                                  );

                                                  const matchedSize = currentSizes.find((sz) =>
                                                    typeof sz === "object"
                                                      ? sz.size === val
                                                      : sz === val
                                                  );
                                                  if (
                                                    matchedSize &&
                                                    typeof matchedSize === "object" &&
                                                    matchedSize.price !== undefined &&
                                                    matchedSize.price !== null &&
                                                    Number(matchedSize.price) > 0
                                                  ) {
                                                    form.setValue(
                                                      `items.${idx}.price`,
                                                      Number(matchedSize.price) || 0,
                                                      { shouldValidate: true }
                                                    );
                                                  } else if (form.watch(`items.${idx}.customRate`)) {
                                                    form.setValue(
                                                      `items.${idx}.price`,
                                                      Number(form.watch(`items.${idx}.customRate`)) ||
                                                        0,
                                                      { shouldValidate: true }
                                                    );
                                                  }
                                                } else {
                                                  const w = form.watch(`items.${idx}.customWidth`);
                                                  const h = form.watch(`items.${idx}.customHeight`);
                                                  const u =
                                                    form.watch(`items.${idx}.customUnit`) || "ft";
                                                  const r =
                                                    Number(form.watch(`items.${idx}.customRate`)) ||
                                                    Number(form.watch(`items.${idx}.price`)) ||
                                                    0;
                                                  form.setValue(`items.${idx}.customRate`, r);
                                                  recalcCustomPrice(idx, w, h, u, r);
                                                }
                                              }}
                                            >
                                              {currentSizes.map((sz, szIdx) => {
                                                if (!sz) return null;
                                                const szPrice =
                                                  typeof sz === "object" ? sz.price : undefined;
                                                const szLabel =
                                                  typeof sz === "object"
                                                    ? szPrice !== undefined &&
                                                      szPrice !== null &&
                                                      Number(szPrice) > 0
                                                      ? `${sz.size || "Standard"} (₹${szPrice})`
                                                      : sz.size || "Standard"
                                                    : String(sz);
                                                const szVal =
                                                  typeof sz === "object"
                                                    ? sz?.size || `size-${szIdx}`
                                                    : String(sz);
                                                if (!szVal) return null;
                                                return (
                                                  <MenuItem key={`${szVal}-${szIdx}`} value={szVal}>
                                                    {szLabel}
                                                  </MenuItem>
                                                );
                                              })}
                                              {currentSizes.length === 0 && (
                                                <MenuItem value="Standard">
                                                  Standard{" "}
                                                  {form.watch(`items.${idx}.customRate`)
                                                    ? `(₹${form.watch(`items.${idx}.customRate`)})`
                                                    : ""}
                                                </MenuItem>
                                              )}
                                              <MenuItem value="Custom">
                                                Custom (Enter Dimensions)
                                              </MenuItem>
                                            </Select>
                                          </Grid>

                                          <Grid size={{ xs: 12, md: 2 }}>
                                            <FieldLabel htmlFor={`event-qty-${idx}`}>
                                              Quantity *
                                            </FieldLabel>
                                            <TextField
                                              id={`event-qty-${idx}`}
                                              size="small"
                                              fullWidth
                                              type="number"
                                              slotProps={{ htmlInput: { min: 1 } }}
                                              {...form.register(`items.${idx}.quantity`, {
                                                valueAsNumber: true,
                                              })}
                                            />
                                          </Grid>

                                          <Grid size={{ xs: 12, md: 2 }}>
                                            <FieldLabel htmlFor={`event-price-${idx}`}>
                                              Unit Price (₹) *
                                            </FieldLabel>
                                            <TextField
                                              id={`event-price-${idx}`}
                                              size="small"
                                              fullWidth
                                              type="number"
                                              disabled
                                              slotProps={{
                                                htmlInput: { min: 0, step: 0.01, tabIndex: -1 },
                                              }}
                                              {...form.register(`items.${idx}.price`, {
                                                valueAsNumber: true,
                                              })}
                                            />
                                          </Grid>

                                          <Grid size={{ xs: 12, md: 5 }}>
                                            <FieldLabel htmlFor={`item-attachment-${idx}`}>
                                              Approved Draft *
                                            </FieldLabel>
                                            <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                                              <input
                                                id={`item-attachment-${idx}`}
                                                type="file"
                                                accept="image/png,image/jpeg,image/webp,image/gif,application/pdf"
                                                aria-label="Attach approved draft"
                                                style={{ display: "none" }}
                                                onChange={(e) =>
                                                  handleItemFileChange(
                                                    idx,
                                                    e.target.files?.[0] || null
                                                  )
                                                }
                                              />
                                              <Button
                                                type="button"
                                                fullWidth
                                                size="medium"
                                                variant={currentAttachment ? "contained" : "outlined"}
                                                color={
                                                  attachmentErr
                                                    ? "error"
                                                    : currentAttachment
                                                      ? "success"
                                                      : "primary"
                                                }
                                                startIcon={
                                                  currentAttachment ? (
                                                    <CheckOutlined fontSize="small" />
                                                  ) : (
                                                    <FileUploadOutlined fontSize="small" />
                                                  )
                                                }
                                                sx={{
                                                  justifyContent: "flex-start",
                                                  textTransform: "none",
                                                  overflow: "hidden",
                                                  textOverflow: "ellipsis",
                                                  whiteSpace: "nowrap",
                                                }}
                                                onClick={() => {
                                                  document
                                                    .getElementById(`item-attachment-${idx}`)
                                                    ?.click();
                                                }}
                                              >
                                                {currentAttachment
                                                  ? currentAttachment.filename || "Draft attached"
                                                  : "Attach approved draft"}
                                              </Button>

                                              {currentAttachment && (
                                                <IconButton
                                                  size="small"
                                                  color="error"
                                                  title="Remove attached file"
                                                  onClick={() => {
                                                    handleItemFileChange(idx, null);
                                                    const inputEl = document.getElementById(
                                                      `item-attachment-${idx}`
                                                    );
                                                    if (inputEl) inputEl.value = "";
                                                  }}
                                                >
                                                  <DeleteOutlineOutlined fontSize="small" />
                                                </IconButton>
                                              )}
                                            </Stack>
                                            <Typography
                                              variant="caption"
                                              color="text.secondary"
                                              display="block"
                                              sx={{ mt: 0.5 }}
                                            >
                                              Max 2MB per document (PDF or Image)
                                            </Typography>
                                            {attachmentErr && (
                                              <FormHelperText error>
                                                {attachmentErr.message ||
                                                  "Attach approved draft is required"}
                                              </FormHelperText>
                                            )}
                                          </Grid>
                                        </Grid>

                                        {currentSizeVal === "Custom" && (
                                          <Paper
                                            variant="outlined"
                                            sx={{ p: 1.5, bgcolor: "action.hover" }}
                                          >
                                            <Stack spacing={1.5}>
                                              <Stack
                                                direction="row"
                                                sx={{
                                                  alignItems: "center",
                                                  justifyContent: "space-between",
                                                }}
                                              >
                                                <Typography
                                                  variant="caption"
                                                  fontWeight={600}
                                                  color="text.secondary"
                                                >
                                                  Custom Dimensions & Sizing
                                                </Typography>
                                                <Stack
                                                  direction="row"
                                                  spacing={1}
                                                  sx={{ alignItems: "center" }}
                                                >
                                                  <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                  >
                                                    Unit:
                                                  </Typography>
                                                  <Select
                                                    size="small"
                                                    value={form.watch(`items.${idx}.customUnit`) || "ft"}
                                                    onChange={(e) => {
                                                      const newUnit = e.target.value;
                                                      form.setValue(
                                                        `items.${idx}.customUnit`,
                                                        newUnit
                                                      );
                                                      recalcCustomPrice(
                                                        idx,
                                                        form.watch(`items.${idx}.customWidth`),
                                                        form.watch(`items.${idx}.customHeight`),
                                                        newUnit,
                                                        form.watch(`items.${idx}.customRate`)
                                                      );
                                                    }}
                                                  >
                                                    <MenuItem value="ft">Feet (ft)</MenuItem>
                                                    <MenuItem value="inch">Inches (in)</MenuItem>
                                                  </Select>
                                                </Stack>
                                              </Stack>

                                              <Grid container spacing={1.5}>
                                                <Grid size={{ xs: 12, sm: 4 }}>
                                                  <FieldLabel>Length / Height</FieldLabel>
                                                  <TextField
                                                    size="small"
                                                    fullWidth
                                                    type="number"
                                                    placeholder="Length"
                                                    slotProps={{ htmlInput: { min: 0.1, step: 0.1 } }}
                                                    value={form.watch(`items.${idx}.customHeight`) ?? ""}
                                                    onChange={(e) => {
                                                      const val = e.target.value;
                                                      form.setValue(`items.${idx}.customHeight`, val);
                                                      recalcCustomPrice(
                                                        idx,
                                                        form.watch(`items.${idx}.customWidth`),
                                                        val,
                                                        form.watch(`items.${idx}.customUnit`) ||
                                                          "ft",
                                                        form.watch(`items.${idx}.customRate`)
                                                      );
                                                    }}
                                                  />
                                                </Grid>

                                                <Grid size={{ xs: 12, sm: 4 }}>
                                                  <FieldLabel>Width</FieldLabel>
                                                  <TextField
                                                    size="small"
                                                    fullWidth
                                                    type="number"
                                                    placeholder="Width"
                                                    slotProps={{ htmlInput: { min: 0.1, step: 0.1 } }}
                                                    value={form.watch(`items.${idx}.customWidth`) ?? ""}
                                                    onChange={(e) => {
                                                      const val = e.target.value;
                                                      form.setValue(`items.${idx}.customWidth`, val);
                                                      recalcCustomPrice(
                                                        idx,
                                                        val,
                                                        form.watch(`items.${idx}.customHeight`),
                                                        form.watch(`items.${idx}.customUnit`) ||
                                                          "ft",
                                                        form.watch(`items.${idx}.customRate`)
                                                      );
                                                    }}
                                                  />
                                                </Grid>

                                                <Grid size={{ xs: 12, sm: 4 }}>
                                                  <FieldLabel>
                                                    Rate / sq.{form.watch(`items.${idx}.customUnit`) || "ft"} (₹)
                                                  </FieldLabel>
                                                  <TextField
                                                    size="small"
                                                    fullWidth
                                                    type="number"
                                                    disabled
                                                    placeholder="Rate"
                                                    slotProps={{ htmlInput: { tabIndex: -1 } }}
                                                    value={form.watch(`items.${idx}.customRate`) ?? ""}
                                                  />
                                                </Grid>
                                              </Grid>

                                              {(() => {
                                                const w =
                                                  Number(form.watch(`items.${idx}.customWidth`)) ||
                                                  0;
                                                const h =
                                                  Number(form.watch(`items.${idx}.customHeight`)) ||
                                                  0;
                                                const u =
                                                  form.watch(`items.${idx}.customUnit`) || "ft";
                                                const r =
                                                  Number(form.watch(`items.${idx}.customRate`)) ||
                                                  0;
                                                if (w > 0 && h > 0) {
                                                  const sqft =
                                                    u === "inch"
                                                      ? Math.round(((w * h) / 144) * 100) / 100
                                                      : Math.round(w * h * 100) / 100;
                                                  const calculatedPrice =
                                                    r > 0 ? (sqft * r).toFixed(2) : 0;
                                                  return (
                                                    <Paper variant="outlined" sx={{ p: 1.25 }}>
                                                      <Stack
                                                        direction="row"
                                                        sx={{
                                                          alignItems: "center",
                                                          justifyContent: "space-between",
                                                          flexWrap: "wrap",
                                                          gap: 1,
                                                        }}
                                                      >
                                                        <Typography variant="caption" color="primary">
                                                          Area: <strong>{sqft} sq.ft</strong> ({h}{" "}
                                                          × {w} {u})
                                                        </Typography>
                                                        <Typography variant="caption" color="primary">
                                                          {r > 0
                                                            ? `@ ₹${r}/sq.${u} = ₹${calculatedPrice}`
                                                            : `Base rate: ₹${r}`}
                                                        </Typography>
                                                      </Stack>
                                                    </Paper>
                                                  );
                                                }
                                                return (
                                                  <Typography
                                                    variant="caption"
                                                    color="text.secondary"
                                                    fontStyle="italic"
                                                  >
                                                    Enter length and width to calculate sq.ft area
                                                    and pricing.
                                                  </Typography>
                                                );
                                              })()}
                                            </Stack>
                                          </Paper>
                                        )}

                                        <Box sx={{ pt: 1, borderTop: 1, borderColor: "divider" }}>
                                          <Typography variant="caption" color="text.secondary">
                                            Configuration Subtotal:{" "}
                                            <Box
                                              component="strong"
                                              sx={{ color: "text.primary" }}
                                            >
                                              ₹
                                              {(
                                                (Number(form.watch(`items.${idx}.quantity`)) || 0) *
                                                (Number(form.watch(`items.${idx}.price`)) || 0)
                                              ).toFixed(2)}
                                            </Box>
                                          </Typography>
                                        </Box>
                                      </Stack>
                                    </Paper>
                                  );
                                })}

                                <Box>
                                  <Button
                                    type="button"
                                    variant="outlined"
                                    size="small"
                                    startIcon={<AddOutlined fontSize="small" />}
                                    onClick={() => handleAddServiceInstance(service.name, sId)}
                                  >
                                    Add {service.name}
                                  </Button>
                                </Box>
                              </Stack>
                            </Box>
                          )}
                        </Box>
                      );
                    })}
                  </Stack>
                </Paper>
              )}
            </Stack>

            <Divider />

            <Paper
              variant="outlined"
              sx={{
                p: 1.5,
                bgcolor: "action.hover",
                display: "flex",
                justifyContent: "flex-end",
              }}
            >
              <Typography variant="body2" fontWeight={700}>
                Estimated Items Total: ₹{totalCost.toFixed(2)}
              </Typography>
            </Paper>

            <FundingAllocationSection
              form={form}
              fundingMethod={watchedFundingMethod}
              totalCost={totalCost}
              description="Select whether this Event Order is funded through Department budget or Self Support. Whichever source is selected covers the full order amount."
              managementLabel="Management"
              departmentCardTitle="Management"
              selfSupportCardTitle="Self Support"
              selectId="event-funding-method"
              selectPlaceholder="Select funding source"
            />

            <Divider />

            <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", pt: 1 }}>
              <Button
                type="button"
                variant="outlined"
                onClick={
                  onCancel ||
                  (() =>
                    navigate(
                      user?.role === "department_admin"
                        ? "/department_admin/"
                        : `/${user?.role}/event-order`
                    ))
                }
              >
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? "Submitting Event Order..." : "Create Event Order"}
              </Button>
            </Stack>
          </Stack>
        </Box>
      </CardContent>

      <DraftOrderReviewDialog
        draftOrder={draftOrder}
        submitting={submitting}
        onClose={closeDraftDialog}
        onSubmitDraft={submitDraft}
        title="Draft Event Order"
        description="Your Event Order has been saved as a draft. Review it below, then submit it for approval."
        firstLabel="Event Name"
        firstValue={draftOrder?.eventName || "-"}
        secondLabel="Event Date"
        secondValue={formatdate(draftOrder?.eventStartDate || draftOrder?.eventDate)}
        deptName={deptName}
        branchName={branchName}
        itemsTitle="Services & Items"
        showItemSize
      />
    </Card>
  );
}

// ==========================================
// XEROX ORDER FORM COMPONENT
// ==========================================
function XeroxOrderForm({
  user,
  userBranchId,
  userDeptId,
  branches,
  departments,
  searchProducts,
  collegeEmail = "srmxerox@srmist.edu.in",
  onSubmitSuccess,
  onCancel,
  xeroxOrders,
}) {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [draftOrder, setDraftOrder] = useState(null);

  const form = useForm({
    resolver: zodResolver(xeroxOrderCreateSchema),
    defaultValues: {
      branch: userBranchId ? String(userBranchId) : "",
      department: userDeptId ? String(userDeptId) : "",
      purpose: "",
      attachmentEmail: "",
      fundingMethod: "department",
      managementAmount: 0,
      self_supports: [],
      items: [
        {
          type: "InventoryProduct",
          item: "",
          name: "",
          price: 0,
          quantity: 1,
        },
      ],
    },
  });

  useEffect(() => {
    const bId =
      user?.branch?._id ||
      user?.branch?.id ||
      (typeof user?.branch === "string" ? user.branch : "") ||
      userBranchId ||
      branches[0]?._id ||
      branches[0]?.id;
    if (bId && !form.getValues("branch")) {
      form.setValue("branch", String(bId));
    }
    const dId =
      user?.department?._id ||
      user?.department?.id ||
      (typeof user?.department === "string" ? user.department : "") ||
      userDeptId ||
      departments[0]?._id ||
      departments[0]?.id;
    if (dId && !form.getValues("department")) {
      form.setValue("department", String(dId));
    }
  }, [user, userBranchId, userDeptId, branches, departments, form]);

  const { branchName, deptName } = resolveBranchAndDeptNames(
    user,
    userBranchId,
    userDeptId,
    branches,
    departments
  );

  const { fields: itemFields, append: appendItem, remove: removeItem } = useFieldArray({
    control: form.control,
    name: "items",
  });

  const watchedItems = form.watch("items") || [];
  const watchedFundingMethod = form.watch("fundingMethod") || "department";

  const totalCost = watchedItems.reduce(
    (sum, i) => sum + (Number(i?.quantity) || 0) * (Number(i?.price) || 0),
    0
  );

  const handleAddAnotherXerox = (index) => {
    const row = form.getValues(`items.${index}`);
    if (!row || !row.name) return;

    const currentSize = row.size;
    const availableSizes = Array.isArray(row.sizes) ? row.sizes : [];
    const altSizeObj = availableSizes.find(
      (s) => (typeof s === "object" ? s.size : s) !== currentSize
    );

    let nextSize = "";
    let nextPrice = Number(row.price) || 0;

    if (altSizeObj) {
      nextSize = typeof altSizeObj === "object" ? altSizeObj.size : altSizeObj;
      if (
        typeof altSizeObj === "object" &&
        altSizeObj.price !== undefined &&
        altSizeObj.price !== null
      ) {
        nextPrice = Number(altSizeObj.price) || 0;
      }
    } else if (availableSizes.length > 0) {
      const first = availableSizes[0];
      nextSize = typeof first === "object" ? first.size : first;
      nextPrice =
        typeof first === "object" && first.price !== undefined
          ? Number(first.price) || 0
          : Number(row.price) || 0;
    }

    appendItem({
      type: row.type || "InventoryProduct",
      item: row.item,
      name: row.name,
      price: nextPrice,
      quantity: 1,
      size: nextSize,
      sizes: row.sizes || [],
    });
    toast.info(`Added new item row for "${row.name}". Select different size as needed.`);
  };

  const onSubmit = async (data) => {
    setSubmitting(true);
    try {
      const payload = { ...data };
      const isDept =
        payload.fundingMethod === "department" || payload.fundingMethod === "management";
      if (isDept) {
        payload.managementAmount = totalCost;
        payload.self_supports = [];
      } else {
        payload.managementAmount = 0;
        payload.self_supports = [{ name: "Self Support", amount: totalCost }];
      }
      delete payload.fundingMethod;
      delete payload.shop;
      delete payload.code;

      const formData = new FormData();
      Object.entries(payload).forEach(([key, val]) => {
        if (val !== undefined && val !== null) {
          formData.append(key, typeof val === "object" ? JSON.stringify(val) : String(val));
        }
      });

      const createdDraft = await xeroxOrders.crud.create(formData);
      if (createdDraft) {
        setDraftOrder(createdDraft);
      } else {
        toast.error(
          "The draft was created but its details could not be loaded. Check the Xerox orders list."
        );
        onSubmitSuccess();
      }
    } catch {
      // Error handled by CRUD layer
    } finally {
      setSubmitting(false);
    }
  };

  const closeDraftDialog = () => {
    setDraftOrder(null);
    onSubmitSuccess();
  };

  const submitDraft = async () => {
    const draftOrderId = draftOrder?._id || draftOrder?.id;
    if (!draftOrderId) {
      toast.error("The draft order could not be submitted because its ID is missing.");
      return;
    }

    setSubmitting(true);
    try {
      await xeroxOrders.submit(draftOrderId);
      closeDraftDialog();
    } catch {
      // Error handled by CRUD layer
    } finally {
      setSubmitting(false);
    }
  };

  const onInvalid = (errors) => {
    console.error("Xerox Order validation errors:", errors);
    const msgs = [];
    if (errors.purpose) msgs.push(errors.purpose.message || "Work Title / Purpose is required");
    if (errors.attachmentEmail)
      msgs.push(errors.attachmentEmail.message || "Valid email is required");
    if (errors.items) {
      if (typeof errors.items.message === "string") {
        msgs.push(errors.items.message);
      } else if (Array.isArray(errors.items)) {
        errors.items.forEach((itemErr, idx) => {
          if (itemErr?.item)
            msgs.push(`Item #${idx + 1}: Please select a product or service`);
        });
      }
    }
    toast.error(msgs[0] || "Please check required fields in the form");
  };

  return (
    <Card variant="outlined">
      <CardHeader
        title={
          <Stack direction="row" sx={{ alignItems: "center", gap: 1 }}>
            <PrintOutlined color="primary" fontSize="small" />
            <Typography variant="h6" fontWeight={700}>
              Xerox Order
            </Typography>
          </Stack>
        }
        subheader="For standard xerox, print services, lab manuals, notes, and department materials."
        action={
          <Chip
            label="Standard Xerox Requisition"
            size="small"
            variant="outlined"
            sx={{ mt: 0.5 }}
          />
        }
      />

      <CardContent>
        <Box component="form" onSubmit={form.handleSubmit(onSubmit, onInvalid)}>
          <Stack spacing={3}>
            <CollegeEmailNote collegeEmail={collegeEmail} />

            <BranchDeptEmailRow
              form={form}
              branchName={branchName}
              deptName={deptName}
              emailLabel="Enter your E-mail"
              emailPlaceholder="Enter your E-mail"
              emailFieldId="xerox-attachment-email"
            />

            <Divider />

            {/* 1. Purpose */}
            <Stack spacing={2}>
              <Typography variant="subtitle1" fontWeight={600} color="primary">
                1.Purpose
              </Typography>
              <Controller
                control={form.control}
                name="purpose"
                render={({ field, fieldState }) => (
                  <Box>
                    <FieldLabel htmlFor="xerox-purpose-input">
                      Purpose of the Order
                    </FieldLabel>
                    <TextField
                      id="xerox-purpose-input"
                      size="small"
                      fullWidth
                      placeholder="e.g. Exam Question Paper Printing"
                      {...field}
                      error={Boolean(fieldState.error)}
                      helperText={fieldState.error?.message}
                    />
                  </Box>
                )}
              />
            </Stack>

            <Divider />

            {/* 2. Select Service */}
            <Stack spacing={2}>
              <Box>
                <Typography variant="subtitle1" fontWeight={600} color="primary">
                  2. Select Service
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  Search and select services and specify quantities.
                </Typography>
              </Box>

              <Stack spacing={1.5}>
                {itemFields.map((field, idx) => {
                  const currentPrice = Number(form.watch(`items.${idx}.price`)) || 0;
                  const currentQty = Number(form.watch(`items.${idx}.quantity`)) || 0;
                  const itemSubtotal = currentPrice * currentQty;
                  const itemName = form.watch(`items.${idx}.name`);
                  const itemSizes = form.watch(`items.${idx}.sizes`) || [];
                  const hasSizes = itemSizes.length > 0;
                  const itemErr = form.formState.errors?.items?.[idx]?.item;

                  return (
                    <Paper key={field.id} variant="outlined" sx={{ p: 2, bgcolor: "action.hover" }}>
                      <Stack spacing={2}>
                        <Stack
                          direction="row"
                          sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 1 }}
                        >
                          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                            <Typography variant="caption" fontWeight={600} color="primary">
                              Item #{idx + 1}
                            </Typography>
                            {itemName && (
                              <Typography
                                variant="caption"
                                fontWeight={500}
                                noWrap
                                sx={{ maxWidth: 220 }}
                              >
                                — {itemName}
                              </Typography>
                            )}
                          </Stack>

                          <Stack direction="row" spacing={1} sx={{ alignItems: "center" }}>
                            {itemName && hasSizes && (
                              <Button
                                type="button"
                                variant="outlined"
                                size="small"
                                startIcon={<AddOutlined fontSize="small" />}
                                onClick={() => handleAddAnotherXerox(idx)}
                              >
                                Add another size as separate item
                              </Button>
                            )}
                            {itemFields.length > 1 && (
                              <IconButton
                                size="small"
                                color="error"
                                onClick={() => removeItem(idx)}
                              >
                                <DeleteOutlineOutlined fontSize="small" />
                              </IconButton>
                            )}
                          </Stack>
                        </Stack>

                        <Grid container spacing={1.5} sx={{ alignItems: "flex-start" }}>
                          <Grid size={{ xs: 12, md: hasSizes ? 4 : 6 }}>
                            <FieldLabel>Search Product / Service *</FieldLabel>
                            <BillingItemSearchCombobox
                              value={form.watch(`items.${idx}.item`)}
                              currentItemName={itemName}
                              searchProducts={searchProducts}
                              queryParams={{ isWorkOrder: false, orderType: "XEROX_ORDER" }}
                              onSelect={(selected) => {
                                const rawSizes = selected.sizes || selected.details?.sizes || [];
                                const resolvedSizes = Array.isArray(rawSizes) ? rawSizes : [];
                                let initialPrice = Number(selected.price) || 0;
                                let initialSize = "";
                                if (resolvedSizes.length > 0) {
                                  const first = resolvedSizes[0];
                                  initialSize =
                                    typeof first === "object" ? first.size : first;
                                  if (
                                    typeof first === "object" &&
                                    first.price !== undefined &&
                                    first.price !== null
                                  ) {
                                    initialPrice = Number(first.price) || 0;
                                  }
                                }

                                form.setValue(
                                  `items.${idx}.item`,
                                  selected._id || selected.id,
                                  { shouldValidate: true }
                                );
                                form.setValue(`items.${idx}.name`, selected.name, {
                                  shouldValidate: true,
                                });
                                form.setValue(
                                  `items.${idx}.type`,
                                  selected.type || "InventoryProduct",
                                  { shouldValidate: true }
                                );
                                form.setValue(`items.${idx}.price`, initialPrice, {
                                  shouldValidate: true,
                                });
                                form.setValue(`items.${idx}.size`, initialSize, {
                                  shouldValidate: true,
                                });
                                form.setValue(`items.${idx}.sizes`, resolvedSizes, {
                                  shouldValidate: true,
                                });
                              }}
                            />
                            {itemErr && (
                              <FormHelperText error>{itemErr.message}</FormHelperText>
                            )}
                          </Grid>

                          {hasSizes && (
                            <Grid size={{ xs: 12, md: 3 }}>
                              <FieldLabel htmlFor={`xerox-size-${idx}`}>
                                Size / Option
                              </FieldLabel>
                              <Select
                                id={`xerox-size-${idx}`}
                                size="small"
                                fullWidth
                                displayEmpty
                                value={form.watch(`items.${idx}.size`) || ""}
                                onChange={(e) => {
                                  const val = e.target.value;
                                  form.setValue(`items.${idx}.size`, val, {
                                    shouldValidate: true,
                                  });
                                  const matched = itemSizes.find((sz) =>
                                    typeof sz === "object" ? sz.size === val : sz === val
                                  );
                                  if (
                                    matched &&
                                    typeof matched === "object" &&
                                    matched.price !== undefined &&
                                    matched.price !== null
                                  ) {
                                    form.setValue(
                                      `items.${idx}.price`,
                                      Number(matched.price) || 0,
                                      { shouldValidate: true }
                                    );
                                  }
                                }}
                              >
                                {itemSizes.map((sz) => {
                                  const szVal = typeof sz === "object" ? sz.size : sz;
                                  const szPrice =
                                    typeof sz === "object" ? sz.price : undefined;
                                  return (
                                    <MenuItem key={szVal} value={szVal}>
                                      {szVal}{" "}
                                      {szPrice !== undefined && szPrice !== null
                                        ? `(₹${szPrice})`
                                        : ""}
                                    </MenuItem>
                                  );
                                })}
                              </Select>
                            </Grid>
                          )}

                          <Grid size={{ xs: 12, md: 2 }}>
                            <FieldLabel>Unit Price</FieldLabel>
                            <TextField
                              size="small"
                              fullWidth
                              disabled
                              value={`₹${currentPrice.toFixed(2)}`}
                            />
                          </Grid>

                          <Grid size={{ xs: 12, md: hasSizes ? 1 : 2 }}>
                            <FieldLabel htmlFor={`item-qty-${idx}`}>Quantity *</FieldLabel>
                            <TextField
                              id={`item-qty-${idx}`}
                              size="small"
                              fullWidth
                              type="number"
                              slotProps={{ htmlInput: { min: 1 } }}
                              {...form.register(`items.${idx}.quantity`, {
                                valueAsNumber: true,
                              })}
                            />
                          </Grid>

                          <Grid size={{ xs: 12, md: 2 }}>
                            <FieldLabel>Subtotal</FieldLabel>
                            <Paper
                              variant="outlined"
                              sx={{
                                px: 1.5,
                                height: 40,
                                display: "flex",
                                alignItems: "center",
                                bgcolor: "background.paper",
                              }}
                            >
                              <Typography variant="caption" fontWeight={700} color="primary">
                                ₹{itemSubtotal.toFixed(2)}
                              </Typography>
                            </Paper>
                          </Grid>
                        </Grid>
                      </Stack>
                    </Paper>
                  );
                })}
              </Stack>

              <Stack direction="row" sx={{ justifyContent: "flex-end" }}>
                <Button
                  type="button"
                  variant="outlined"
                  size="small"
                  startIcon={<AddOutlined fontSize="small" />}
                  onClick={() =>
                    appendItem({
                      type: "InventoryProduct",
                      item: "",
                      name: "",
                      price: 0,
                      quantity: 1,
                    })
                  }
                >
                  Add Item
                </Button>
              </Stack>

              <Paper
                variant="outlined"
                sx={{
                  p: 1.5,
                  bgcolor: "action.hover",
                  display: "flex",
                  justifyContent: "flex-end",
                }}
              >
                <Typography variant="body2" fontWeight={700}>
                  Total Order Amount: ₹{totalCost.toFixed(2)}
                </Typography>
              </Paper>
            </Stack>

            <Divider />

            <FundingAllocationSection
              form={form}
              fundingMethod={watchedFundingMethod}
              totalCost={totalCost}
              description="Select whether this Xerox order is funded through Management budget or Self Support. Whichever source is selected covers the full order amount."
              managementLabel="Management"
              departmentCardTitle="Department Allocation"
              selfSupportCardTitle="Self Support Allocation"
              selectId="xerox-funding-method"
              selectPlaceholder="Choose funding source"
              showBalanceBanner
            />

            <Divider />

            <Stack direction="row" spacing={1.5} sx={{ justifyContent: "flex-end", pt: 1 }}>
              <Button
                type="button"
                variant="outlined"
                onClick={
                  onCancel ||
                  (() =>
                    navigate(
                      user?.role === "department_admin"
                        ? "/department_admin/"
                        : `/${user?.role}/xerox-order`
                    ))
                }
              >
                Cancel
              </Button>
              <Button type="submit" variant="contained" disabled={submitting}>
                {submitting ? "Submitting Xerox Order..." : "Create Xerox Order"}
              </Button>
            </Stack>
          </Stack>
        </Box>
      </CardContent>

      <DraftOrderReviewDialog
        draftOrder={draftOrder}
        submitting={submitting}
        onClose={closeDraftDialog}
        onSubmitDraft={submitDraft}
        title="Draft Xerox Order"
        description="Your order has been saved as a draft. Review it below, then submit it for approval."
        firstLabel="Purpose"
        firstValue={draftOrder?.purpose || "-"}
        deptName={deptName}
        branchName={branchName}
        itemsTitle="Items"
      />
    </Card>
  );
}
