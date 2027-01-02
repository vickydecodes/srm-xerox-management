import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useApi } from "@/core/contexts/api.context";
import { useLoader } from "@/core/hooks/useLoader";
import { useAuth } from "@/core/contexts/auth.context";
import { useAction } from "@/core/hooks/useAction";
import { Box, Button, Stack, Typography } from "@mui/material";
import { BillForm } from "@/modules/bill/bill.form";
import { defaultBillValues } from "@/modules/bill/bill.schema";
import { useBillStore } from "@/modules/bill/bill.store";
import { printBillPdf } from "@/modules/bill/bill.coulmns";

const getFormDefaultValues = (bill) => {
  if (!bill) return defaultBillValues;
  return {
    paymentMethod: bill.paymentMethod?.toLowerCase() || 'cash',
    status: bill.status === 'PAID' ? 'paid' : 'unpaid',
    branch: typeof bill.branch === 'object' ? bill.branch?._id : bill.branch || '',
    department: typeof bill.department === 'object' ? bill.department?._id : bill.department || '',
    discount: bill.discount || 0,
    tax: bill.tax || 0,
    items: bill.items.map((item) => ({
      type: item.type,
      item: typeof item.item === 'object' ? item.item?._id : item.item,
      name: item.name,
      quantity: item.quantity,
      price: item.price,
    })),
  };
};

export default function BillCreation() {
  const navigate = useNavigate();
  const { search } = useLocation();
  const { user } = useAuth();
  const { usePageAction } = useAction();
  const { inventoryProducts, services, bills, orders } = useApi();
  const { createPreset } = useLoader();

  const [editingBill, setEditingBill] = useState(null);
  const [prefilledValues, setPrefilledValues] = useState(null);
  const [orderContext, setOrderContext] = useState(null);
  const currentEntity = useBillStore((state) => state.current);

  const queryParams = new URLSearchParams(search);
  const orderId = queryParams.get("orderId");
  const eventOrderId = queryParams.get("eventOrderId");
  const xeroxOrderId = queryParams.get("xeroxOrderId");

  usePageAction({
    edit: (bill) => {
      setEditingBill(bill);
      setOrderContext({
        code: bill.order?.code || bill.eventOrder?.code || bill.xeroxOrder?.code || "",
        purpose: bill.order?.purpose || bill.eventOrder?.eventName || bill.xeroxOrder?.purpose || "",
        branchName: typeof bill.branch === "object" ? bill.branch?.name : "",
        departmentName: typeof bill.department === "object" ? bill.department?.name : "",
      });
    },
  });

  const loadPageModules = createPreset(inventoryProducts, services);

  useEffect(() => {
    loadPageModules();
  }, []);

  useEffect(() => {
    if (currentEntity && !currentEntity.paymentMethod && !editingBill) {
      setPrefilledValues({
        paymentMethod: "credit",
        status: "unpaid",
        branch: typeof currentEntity.branch === "object" ? currentEntity.branch?._id : currentEntity.branch || "",
        department: typeof currentEntity.department === "object" ? currentEntity.department?._id : currentEntity.department || "",
        discount: 0,
        tax: 0,
        order: currentEntity.order || (!currentEntity.eventOrder && !currentEntity.xeroxOrder ? currentEntity._id : undefined),
        eventOrder: currentEntity.eventOrder || (eventOrderId ? eventOrderId : undefined),
        xeroxOrder: currentEntity.xeroxOrder || (xeroxOrderId ? xeroxOrderId : undefined),
        items: (currentEntity.items || []).map((item) => ({
          type: item.type || "Service",
          item: typeof item.item === "object" ? item.item?._id : item.item || item._id,
          name: item.name,
          quantity: item.quantity || 1,
          price: item.price || 0,
        })),
      });
      setOrderContext({
        code: currentEntity.code || "",
        purpose: currentEntity.purpose || currentEntity.eventName || "",
        branchName: typeof currentEntity.branch === "object" ? currentEntity.branch?.name : "",
        departmentName: typeof currentEntity.department === "object" ? currentEntity.department?.name : "",
      });
      useBillStore.getState().clearCurrent();
    } else if (orderId) {
      const fetchOrder = async () => {
        try {
          const order = await orders.crud.getOne(orderId);
          setPrefilledValues({
            paymentMethod: "credit",
            status: "unpaid",
            branch: typeof order.branch === "object" ? order.branch?._id : order.branch || "",
            department: typeof order.department === "object" ? order.department?._id : order.department || "",
            discount: 0,
            tax: 0,
            order: order._id,
            items: order.items.map((item) => {
              const mapped = {
                type: item.type,
                item: typeof item.item === "object" ? item.item?._id : item.item,
                name: item.name,
                quantity: item.quantity,
                price: item.price,
              };
              if (item.size) mapped.size = item.size;
              if (item.customSize) mapped.customSize = item.customSize;
              return mapped;
            }),
          });
          setOrderContext({
            code: order.code || "",
            purpose: order.purpose || "",
            branchName: typeof order.branch === "object" ? order.branch?.name : "",
            departmentName: typeof order.department === "object" ? order.department?.name : "",
          });
        } catch (err) {
          console.error("Failed to fetch order for billing prefill", err);
        }
      };
      fetchOrder();
    }
  }, [currentEntity, orderId, eventOrderId, xeroxOrderId, editingBill]);

  const handleSubmit = async (data) => {
    try {
      const payload = {
        ...data,
        paymentMethod: data.paymentMethod.toUpperCase(),
        status: data.status.toUpperCase(),
      };

      const targetOrderId = prefilledValues?.order || orderId;
      if (targetOrderId) {
        payload.order = targetOrderId;
      }
      const targetEventOrderId = prefilledValues?.eventOrder || eventOrderId;
      if (targetEventOrderId) {
        payload.eventOrder = targetEventOrderId;
      }
      const targetXeroxOrderId = prefilledValues?.xeroxOrder || xeroxOrderId;
      if (targetXeroxOrderId) {
        payload.xeroxOrder = targetXeroxOrderId;
      }

      if (editingBill) {
        await bills.crud.edit(editingBill._id, payload);
        navigate(`/${user.role}/bill`);
      } else {
        const newBill = await bills.create(payload);
        if (newBill && newBill._id) {
          printBillPdf(newBill._id, newBill.code);
        }
        navigate(`/${user.role}/bill`);
      }
    } catch {
      // errors handled by CRUD layer
    }
  };

  const formValues = editingBill
    ? getFormDefaultValues(editingBill)
    : prefilledValues
      ? prefilledValues
      : defaultBillValues;

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        sx={{ alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 2 }}
      >
        <Typography variant="h4" component="h2" fontWeight={700}>
          {editingBill ? `Edit Bill - ${editingBill.code}` : "Create Bill"}
        </Typography>
        {editingBill && (
          <Button
            variant="outlined"
            onClick={() => navigate(`/${user.role}/bills`)}
          >
            Cancel Edit
          </Button>
        )}
      </Stack>
      <BillForm
        inventoryProducts={inventoryProducts.state}
        services={services.state}
        defaultValues={formValues}
        onSubmit={handleSubmit}
        isEdit={!!editingBill}
        orderContext={orderContext}
        loading={bills.loading?.create || bills.loading?.edit || false}
      />
    </Stack>
  );
}
