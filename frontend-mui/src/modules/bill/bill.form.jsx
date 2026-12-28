import { useEffect, useState } from "react";
import { notify as toast } from '@/core/contexts/toast.context';
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Check,
  ChevronsUpDown,
  Loader2,
  Plus,
  Trash2,
  Wallet,
  Banknote,
  CreditCard,
  ShoppingBag,
  Receipt,
  Percent,
} from "lucide-react";
import { Switch } from "@/components/ui/switch";

import {
  Form,
  FormField,
  FormItem,
  FormLabel,
  FormControl,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { useApi } from "@/core/contexts/api.context";
import { cn } from "@/lib/utils";
import { useSelectItems } from "@/core/hooks/useSelect";

import {
  createBillSchema,
  defaultBillValues,
  PAYMENT_METHODS,
} from "./bill.schema";

const formatVariant = (variant) => {
  if (!variant) return "";
  const entries =
    typeof variant.entries === "function"
      ? [...variant.entries()]
      : Object.entries(variant);
  if (entries.length === 0) return "";
  return `${entries.map(([k, v]) => `${k}: ${v}`).join(", ")}`;
};

export function BillForm({
  inventoryProducts = [],
  services = [],
  onSubmit,
  loading = false,
  defaultValues,
  isEdit = false,
  orderContext = null,
}) {
  const { search } = useApi();
  const { BillingItemSearchCombobox, searchProducts } = search;
  const form = useForm({
    resolver: zodResolver(createBillSchema),
    defaultValues: defaultValues || defaultBillValues,
  });

  const { control, handleSubmit, watch, setValue, reset } = form;

  useEffect(() => {
    if (defaultValues) {
      reset(defaultValues);
    }
  }, [defaultValues, reset]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: "items",
  });

  // Selected items will be fetched dynamically via ItemSearchCombobox

  const items = watch("items") || [];
  const discount = watch("discount") || 0;
  const tax = watch("tax") || 0;
  const filteredPaymentMethods = defaultValues?.order
    ? PAYMENT_METHODS.filter((m) => m.value === "credit")
    : PAYMENT_METHODS.filter((m) => m.value !== "credit");
  const paymentMethod = watch("paymentMethod");
  const isCredit = paymentMethod === "credit";

  const subtotal = items.reduce(
    (sum, row) => sum + (Number(row.quantity) || 0) * (Number(row.price) || 0),
    0,
  );
  const total = Math.max(subtotal - discount + tax, 0);

  const handlePaymentMethodChange = (value) => {
    setValue("paymentMethod", value, { shouldValidate: true });
    if (value === "credit") {
      setValue("status", "unpaid", { shouldValidate: true });
    } else {
      setValue("status", "paid", { shouldValidate: true });
      setValue("branch", "", { shouldValidate: true });
      setValue("department", "", { shouldValidate: true });
    }
  };

  const getItemMaxQty = (row) => {
    if (!row) return undefined;
    if (row.type === "InventoryProduct") {
      const ip = inventoryProducts.find((p) => String(p._id) === String(row.item));
      if (ip) return ip.quantity;
    } else if (row.type === "Service") {
      const svc = services.find((s) => String(s._id) === String(row.item));
      if (Array.isArray(svc?.materials) && svc.materials.length > 0) {
        const limits = svc.materials
          .map((m) => {
            const mId =
              typeof m.product === "object"
                ? m.product?._id || m.product?.id
                : m.product;
            const ip = inventoryProducts.find(
              (p) =>
                String(p._id) === String(mId) ||
                String(p.product?._id || p.product) === String(mId),
            );
            if (!ip) return undefined;
            const perUnit = Number(m.quantity) || 1;
            return Math.floor(ip.quantity / perUnit);
          })
          .filter((v) => v !== undefined);
        if (limits.length > 0) return Math.min(...limits);
      }
    }
    return row.maxStock !== undefined && row.maxStock !== null ? Number(row.maxStock) : undefined;
  };

  const submit = (data) => {
    const watchedItems = watch("items") || [];
    for (let idx = 0; idx < (data.items || []).length; idx++) {
      const item = data.items[idx];
      const limit = getItemMaxQty({
        ...item,
        maxStock: item.maxStock ?? watchedItems[idx]?.maxStock,
      });
      if (limit !== undefined && Number(item.quantity) > limit) {
        toast.error(
          `Insufficient stock for ${item.name || "item"}. Available: ${limit}, Requested: ${item.quantity}`
        );
        return;
      }
    }
    console.log("Submit called with data:", data);
    onSubmit?.(data);
    reset(defaultBillValues);
  };

  useEffect(() => {
    if (Object.keys(form.formState.errors).length > 0) {
      console.log("Form Validation Errors:", form.formState.errors);
    }
  }, [form.formState.errors]);

  const getPaymentIcon = (method) => {
    switch (method) {
      case "upi":
        return <Wallet className="size-4 text-violet-500 animate-pulse" />;
      case "cash":
        return <Banknote className="size-4 text-emerald-500 animate-bounce" />;
      case "credit":
        return <CreditCard className="size-4 text-blue-500" />;
      default:
        return null;
    }
  };

  return (
    <Form {...form}>
      <form
        onSubmit={handleSubmit(submit)}
        className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start w-full"
      >
        {}
        <div className="lg:col-span-2 space-y-6">
          {}
          <Card className="shadow-sm border-border/85 bg-card">
            <CardHeader className="border-b pb-4">
              <CardTitle className="flex items-center gap-2 text-lg font-bold">
                <ShoppingBag className="size-5 text-primary" />
                Billing Items
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* POS Item Search and Add Combobox */}
              {isCredit && orderContext && (
                <div className="bg-muted/40 border rounded-lg p-4 space-y-2 mt-4 text-sm animate-in fade-in-50 slide-in-from-top-2 duration-200">
                  <div className="font-semibold text-xs text-muted-foreground uppercase tracking-wider">
                    Associated Entity Information
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold">Branch</span>
                      <span className="font-medium text-foreground">
                        {orderContext.branchName || "-"}
                      </span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block text-[10px] uppercase font-bold">Department</span>
                      <span className="font-medium text-foreground">
                        {orderContext.departmentName || "-"}
                      </span>
                    </div>
                  </div>
                </div>
              )}
              {!isCredit && !orderContext && (<div className="space-y-2 mb-6">
                <Label className="text-sm font-semibold">
                  Search and Add Products / Services
                </Label>
                <BillingItemSearchCombobox
                  value=""
                  currentItemName=""
                  onSelect={(selectedItem) => {
                    const existingIndex = fields.findIndex(
                      (f) => String(f.item) === String(selectedItem._id),
                    );
                    if (existingIndex > -1) {
                      const currentQty =
                        watch(`items.${existingIndex}.quantity`) || 1;
                      setValue(
                        `items.${existingIndex}.quantity`,
                        currentQty + 1,
                        {
                          shouldValidate: true,
                        },
                      );
                    } else {
                      append({
                        type: selectedItem.type,
                        item: selectedItem._id,
                        name: selectedItem.name,
                        quantity: 1,
                        price: selectedItem.price,
                        variant: selectedItem.variant,
                        maxStock: selectedItem.quantity ?? undefined,
                      });
                    }
                  }}
                  placeholder="Search by product or service name..."
                  searchProducts={searchProducts} // ← ADD THIS LINE
                />
              </div>)}
              {form.formState.errors.items?.root?.message && (
                <div className="text-sm font-medium text-destructive">
                  {form.formState.errors.items.root.message}
                </div>
              )}
              {form.formState.errors.items?.message && (
                <div className="text-sm font-medium text-destructive">
                  {form.formState.errors.items.message}
                </div>
              )}

              {fields.length > 0 && (
                <>
                  <Separator className="my-4" />
                  <div className="hidden sm:grid sm:grid-cols-[3.5fr_1.2fr_1.5fr_auto] gap-3 text-xs font-semibold text-muted-foreground mb-2 px-1">
                    <div>Item Description</div>
                    <div>Quantity</div>
                    <div>Unit Price</div>
                    <div></div>
                  </div>
                </>
              )}

              {fields.map((field, index) => {
                const currentType =
                  watch(`items.${index}.type`) || "InventoryProduct";
                const currentItem = watch(`items.${index}.item`);
                const currentVariant = watch(`items.${index}.variant`);
                const maxQty = getItemMaxQty({
                  type: currentType,
                  item: currentItem,
                  maxStock: watch(`items.${index}.maxStock`),
                });

                return (
                  <div key={field.id} className="space-y-4">
                    {index > 0 && <Separator className="my-2" />}
                    <div className="grid grid-cols-1 sm:grid-cols-[3.5fr_1.2fr_1.5fr_auto] gap-3 items-start">
                      <div className="flex flex-col gap-0.5 min-w-0 sm:pt-2">
                        <span className="font-medium text-sm text-foreground truncate">
                          {watch(`items.${index}.name`)}
                        </span>
                        <span className="text-[10px] text-muted-foreground uppercase font-semibold">
                          {currentType === "InventoryProduct" ? (
                            <>
                              Product{" "}
                              {currentVariant &&
                                `• ${formatVariant(currentVariant)}`}
                            </>
                          ) : (
                            <>
                              Service
                              {watch(`items.${index}.size`) &&
                                ` • ${watch(`items.${index}.size`) === "Custom" && watch(`items.${index}.customSize`) ? watch(`items.${index}.customSize`) : watch(`items.${index}.size`)}`}
                            </>
                          )}
                        </span>
                      </div>

                      <FormField
                        control={control}
                        name={`items.${index}.quantity`}
                        render={({ field: qtyField }) => (
                          <FormItem>
                            <FormLabel className="sm:hidden">
                              Quantity
                            </FormLabel>
                            <FormControl>
                              <Input
                                type="number"
                                min={1}
                                max={maxQty}
                                {...qtyField}
                                onChange={(e) =>
                                  qtyField.onChange(Number(e.target.value))
                                }
                                className="bg-background h-9"
                              />
                            </FormControl>
                            {maxQty !== undefined && (
                              <div className="text-[10px] text-muted-foreground mt-1 font-medium bg-secondary/40 py-0.5 px-1.5 rounded w-max">
                                Stock: {maxQty}
                              </div>
                            )}
                            {maxQty !== undefined && Number(qtyField.value) > maxQty && (
                              <p className="text-[11px] text-destructive font-medium mt-1">
                                Exceeds available stock ({maxQty})
                              </p>
                            )}
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={control}
                        name={`items.${index}.price`}
                        render={({ field: priceField }) => (
                          <FormItem>
                            <FormLabel className="sm:hidden">Price</FormLabel>
                            <FormControl>
                              <div className="relative">
                                <span className="absolute left-2.5 top-2 text-xs text-muted-foreground">
                                  ₹
                                </span>
                                <Input
                                  type="number"
                                  min={0}
                                  step="0.01"
                                  {...priceField}
                                  disabled={!!orderContext}
                                  onChange={(e) =>
                                    priceField.onChange(Number(e.target.value))
                                  }
                                  className="pl-6 bg-background h-9"
                                />
                              </div>
                            </FormControl>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => remove(index)}
                        className="text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {}
          <Card className="shadow-sm border-border/80 bg-card">
            <CardHeader className="border-b pb-4">
              <CardTitle className="text-lg font-bold flex items-center gap-2">
                <Wallet className="size-5 text-primary" />
                Payment Method
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <FormField
                control={control}
                name="paymentMethod"
                render={({ field }) => (
                  <FormItem>
                    <RadioGroup
                      value={field.value}
                      onValueChange={handlePaymentMethodChange}
                      className="grid grid-cols-3 gap-4"
                    >
                      {filteredPaymentMethods.map((method) => (
                        <FormControl key={method.value}>
                          <Label
                            htmlFor={`payment-${method.value}`}
                            className="flex flex-col items-center justify-center gap-3 rounded-lg border-2 border-muted bg-background p-4 hover:bg-accent/50 hover:text-accent-foreground cursor-pointer transition-all duration-200 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
                          >
                            <RadioGroupItem
                              id={`payment-${method.value}`}
                              value={method.value}
                              disabled={!!orderContext}
                              className="sr-only"
                            />
                            {getPaymentIcon(method.value)}
                            <span className="font-semibold text-sm">
                              {method.label}
                            </span>
                          </Label>
                        </FormControl>
                      ))}
                    </RadioGroup>
                    <FormMessage />
                  </FormItem>
                )}
              />

           {!isCredit && !orderContext &&  ( <FormField
                control={control}
                name="status"
                render={({ field }) => (
                  <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4 bg-background/50">
                    <div className="space-y-0.5">
                      <FormLabel className="text-sm font-semibold">
                        Payment Status
                      </FormLabel>
                      <div className="text-xs text-muted-foreground">
                        Toggle between Paid and Unpaid status
                      </div>
                    </div>
                    <FormControl>
                      <div className="flex items-center gap-2">
                        <span
                          className={`text-xs font-semibold uppercase px-2 py-0.5 rounded ${field.value === "paid" ? "bg-emerald-500/10 text-emerald-500" : "bg-amber-500/10 text-amber-500"}`}
                        >
                          {field.value}
                        </span>
                        <Switch
                          checked={field.value === "paid"}
                          onCheckedChange={(checked) =>
                            field.onChange(checked ? "paid" : "unpaid")
                          }
                        />
                      </div>
                    </FormControl>
                  </FormItem>
                )}
              />)}

              
            </CardContent>
          </Card>
        </div>

        {}
        <div className="lg:col-span-1 space-y-6 lg:sticky lg:top-6">
          <Card className="shadow-md border-primary/20 bg-card/60 backdrop-blur-sm overflow-hidden">
            <CardHeader className="bg-primary/5 border-b border-primary/10 py-4">
              <CardTitle className="text-md flex items-center gap-2 font-bold text-primary">
                <Receipt className="size-5" />
                Invoice Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6 space-y-6">
              <div className="space-y-4">
                <FormField
                  control={control}
                  name="discount"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold flex items-center gap-1.5">
                        <Percent className="size-3.5 text-muted-foreground" />
                        Discount Amount
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                            ₹
                          </span>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            {...field}
                            onChange={(e) =>
                              field.onChange(Number(e.target.value))
                            }
                            className="pl-6 bg-background/50 focus:bg-background"
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={control}
                  name="tax"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel className="text-xs font-semibold flex items-center gap-1.5">
                        <Percent className="size-3.5 text-muted-foreground" />
                        Tax Amount
                      </FormLabel>
                      <FormControl>
                        <div className="relative">
                          <span className="absolute left-2.5 top-2.5 text-xs text-muted-foreground">
                            ₹
                          </span>
                          <Input
                            type="number"
                            min={0}
                            step="0.01"
                            {...field}
                            onChange={(e) =>
                              field.onChange(Number(e.target.value))
                            }
                            className="pl-6 bg-background/50 focus:bg-background"
                          />
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>

              <Separator />

              <div className="space-y-3 pt-2">
                <div className="flex justify-between text-sm text-muted-foreground font-medium">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toFixed(2)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-sm text-emerald-600 font-medium">
                    <span>Discount</span>
                    <span>- ₹{discount.toFixed(2)}</span>
                  </div>
                )}
                {tax > 0 && (
                  <div className="flex justify-between text-sm text-amber-600 font-medium">
                    <span>Tax</span>
                    <span>+ ₹{tax.toFixed(2)}</span>
                  </div>
                )}
                <Separator className="my-2" />
                <div className="flex justify-between items-baseline">
                  <span className="text-sm font-bold">Total Amount</span>
                  <span className="text-2xl font-extrabold text-primary">
                    ₹{total.toFixed(2)}
                  </span>
                </div>
              </div>
            </CardContent>
            <CardFooter className="bg-primary/[0.02] border-t border-primary/5 p-6">
              <Button
                type="submit"
                className="w-full h-11 text-sm font-semibold tracking-wide shadow-sm hover:shadow transition-all duration-200"
              >
                {loading
                  ? isEdit
                    ? "Updating Invoice..."
                    : "Creating Invoice..."
                  : isEdit
                    ? "Update Invoice"
                    : "Generate Invoice"}
              </Button>
            </CardFooter>
          </Card>
        </div>
      </form>
    </Form>
  );
}
