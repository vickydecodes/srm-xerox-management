import React, { useState, useEffect, useMemo } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/table";
import { useLoader } from "@/core/hooks/useLoader";
import { notify as toast } from '@/core/contexts/toast.context';
import { IconCreditCard, IconBuildingCommunity, IconEye } from "@tabler/icons-react";
import { useUI } from "@/core/contexts/ui.context";
import { modals as billModals } from "../bill/bill.modals";
import { Check, ChevronsUpDown } from "lucide-react";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Command, CommandInput, CommandList, CommandEmpty, CommandGroup, CommandItem } from "@/components/ui/command";
import { cn } from "@/lib/utils";
import { useDepartmentStore } from "@/modules/department/department.store";

export const Create = ({ closeModal, exported }) => {
  const { openModal } = useUI();
  const { user } = exported || {};
  const [departments, setDepartments] = useState([]);
  const [selectedBranchId, setSelectedBranchId] = useState("");
  const [openBranchPopover, setOpenBranchPopover] = useState(false);
  const [selectedDeptId, setSelectedDeptId] = useState("");
  const [openDeptPopover, setOpenDeptPopover] = useState(false);

  const [unpaidBills, setUnpaidBills] = useState([]);
  const [loadingBills, setLoadingBills] = useState(false);
  const [selectedBillIds, setSelectedBillIds] = useState([]);
  const [amount, setAmount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [otherPaymentMethod, setOtherPaymentMethod] = useState("");
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isDeptAdmin = user?.role === "department_admin";
  const isShopOrSuper = user?.role === "shop_admin" || user?.role === "super_admin";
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
      const bId = typeof b === "object" ? (b?._id || b?.id) : b;
      if (!bId) continue;
      if (!map.has(String(bId))) {
        map.set(String(bId), {
          _id: String(bId),
          name: typeof b === "object" ? (b.name || String(bId)) : String(bId),
          code: typeof b === "object" ? (b.code || "") : "",
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [allDepts]);

  const selectedBranchDetails = useMemo(
    () => branches.find((b) => String(b._id) === String(selectedBranchId)),
    [branches, selectedBranchId]
  );

  // Filter departments depending on role (and selected branch for shop_admin / super_admin)
  useEffect(() => {
    if (allDepts.length > 0) {
      const filtered = allDepts.filter((d) => {
        if (isShopOrSuper) {
          if (!selectedBranchId) return false;
          const dBranch = d.branch?._id || d.branch;
          return String(dBranch) === String(selectedBranchId);
        }
        if (user?.role === "branch_admin" || user?.role === "manager") {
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

  // Load unpaid bills when department changes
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
        const data = await exported.bills.crud.getAll({
          department: selectedDeptId,
          paymentMethod: "CREDIT",
          status: "UNPAID",
          full: true,
        }, { __options: { skipStore: true } });
        setUnpaidBills(data || []);
        setSelectedBillIds([]);
        setAmount(0);
      } catch (err) {
        console.error("Error loading bills in modal:", err);
      } finally {
        setLoadingBills(false);
      }
    };
    if (exported?.bills) loadUnpaidBills();
  }, [selectedDeptId, exported]);

  const handleToggleBill = (billId) => {
    setSelectedBillIds((prev) => {
      let next;
      if (prev.includes(billId)) {
        next = prev.filter((id) => id !== billId);
      } else {
        next = [...prev, billId];
      }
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
      toast.error("Please select a department");
      return;
    }
    if (selectedBillIds.length === 0) {
      toast.error("Please select at least one bill to clear");
      return;
    }

    const billsTotal = unpaidBills
      .filter((b) => selectedBillIds.includes(b._id))
      .reduce((sum, b) => sum + (b.total || 0), 0);

    if (amount < billsTotal) {
      toast.error(`Amount must be at least ${billsTotal.toLocaleString()} INR`);
      return;
    }

    if (paymentMethod === "OTHER" && !otherPaymentMethod.trim()) {
      toast.error("Please specify the other payment method");
      return;
    }

    try {
      setSubmitting(true);
      await exported.departments.clearCredit(selectedDeptId, {
        billIds: selectedBillIds,
        amount,
        paymentMethod,
        otherPaymentMethod: paymentMethod === "OTHER" ? otherPaymentMethod.trim() : undefined,
        remarks,
      });
      toast.success("Payment recorded successfully!");
      closeModal();
      if (exported?.fetch) {
        exported.fetch();
      }
    } catch (err) {
      toast.error(err.message || "Failed to settle credit");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedDeptDetails = useMemo(() => {
    return departments.find((d) => String(d._id) === String(selectedDeptId));
  }, [departments, selectedDeptId]);

  const selectedBillsSum = useMemo(() => {
    return unpaidBills
      .filter((b) => selectedBillIds.includes(b._id))
      .reduce((s, b) => s + (b.total || 0), 0);
  }, [unpaidBills, selectedBillIds]);

  const excess = Math.max(0, amount - selectedBillsSum);

  const formatCurrency = (amt) => `${(amt || 0).toLocaleString()} INR`;
  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <DialogContent
      className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6"
      onPointerDownOutside={(e) => e.preventDefault()}
      onInteractOutside={(e) => e.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle className="text-xl font-extrabold flex items-center gap-2">
          <IconCreditCard className="w-6 h-6 text-primary" />
          Create New Credit Payment
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          Clear outstanding bills for a department. Excess payments increase the credit balance.
        </DialogDescription>
      </DialogHeader>

      <form onSubmit={handleSubmit} className="my-4 space-y-4">
        {/* Branch Selection (for shop_admin / super_admin) */}
        {isShopOrSuper && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Branch
            </label>
            {loadingDepts ? (
              <div className="h-10 flex items-center px-3 border rounded-md text-xs animate-pulse text-muted-foreground">
                Loading branches...
              </div>
            ) : (
              <Popover open={openBranchPopover} onOpenChange={setOpenBranchPopover}>
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    role="combobox"
                    aria-expanded={openBranchPopover}
                    className="w-full justify-between bg-background text-left font-normal h-10 px-3 border rounded-md text-sm text-muted-foreground"
                  >
                    <span className="truncate text-foreground">
                      {selectedBranchId && selectedBranchDetails
                        ? `${selectedBranchDetails.name}${selectedBranchDetails.code ? ` (${selectedBranchDetails.code})` : ""}`
                        : "Select branch..."}
                    </span>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search branch by name or code..." />
                    <CommandList className="max-h-[300px]">
                      <CommandEmpty>No branches found.</CommandEmpty>
                      <CommandGroup>
                        {branches.map((b) => (
                          <CommandItem
                            key={b._id}
                            value={`${b.name} ${b.code} ${b._id}`.toLowerCase()}
                            onSelect={() => {
                              setSelectedBranchId(b._id);
                              setSelectedDeptId("");
                              setOpenBranchPopover(false);
                            }}
                          >
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4 shrink-0",
                                String(selectedBranchId) === String(b._id) ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <div className="flex flex-col flex-1 min-w-0">
                              <span className="font-semibold text-xs truncate">{b.name}</span>
                              {b.code && (
                                <span className="text-2xs text-muted-foreground truncate">
                                  Code: {b.code}
                                </span>
                              )}
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            )}
          </div>
        )}

        {/* Department Selection */}
        <div className="space-y-1.5">
          <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Department
          </label>
          {loadingDepts ? (
            <div className="h-10 flex items-center px-3 border rounded-md text-xs animate-pulse text-muted-foreground">
              Loading departments...
            </div>
          ) : !isDeptAdmin ? (
            <Popover open={openDeptPopover} onOpenChange={setOpenDeptPopover}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="outline"
                  role="combobox"
                  aria-expanded={openDeptPopover}
                  className="w-full justify-between bg-background text-left font-normal h-10 px-3 border rounded-md text-sm text-muted-foreground"
                >
                  <span className="truncate text-foreground">
                    {selectedDeptId && selectedDeptDetails
                      ? `${selectedDeptDetails.name} (${selectedDeptDetails.code})`
                      : "Select department..."}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-[var(--radix-popover-trigger-width)] p-0" align="start">
                <Command>
                  <CommandInput
                    placeholder="Search department by name or code..."
                  />
                  <CommandList className="max-h-[300px]">
                    <CommandEmpty>No departments found.</CommandEmpty>
                    <CommandGroup>
                      {departments.map((d) => (
                        <CommandItem
                          key={d._id}
                          value={`${d.name} ${d.code} ${d._id}`.toLowerCase()}
                          onSelect={() => {
                            setSelectedDeptId(d._id);
                            setOpenDeptPopover(false);
                          }}
                          className="cursor-pointer flex items-center justify-between"
                        >
                          <div className="flex items-center min-w-0">
                            <Check
                              className={cn(
                                "mr-2 h-4 w-4 shrink-0",
                                selectedDeptId === d._id ? "opacity-100" : "opacity-0"
                              )}
                            />
                            <div className="flex flex-col truncate">
                              <span className="font-semibold text-sm truncate">
                                {d.name} ({d.code})
                              </span>
                            </div>
                          </div>
                          <span className="text-2xs text-muted-foreground text-right ml-4 shrink-0">
                            Balance: {formatCurrency(d.outstandingCredit)}
                          </span>
                        </CommandItem>
                      ))}
                    </CommandGroup>
                  </CommandList>
                </Command>
              </PopoverContent>
            </Popover>
          ) : (
            <div className="h-10 flex items-center px-3 bg-muted/40 border rounded-md text-sm font-semibold">
              {selectedDeptDetails?.name} (Code: {selectedDeptDetails?.code})
            </div>
          )}
        </div>

        {/* Selected Department Overview */}
        {selectedDeptDetails && (
          <div className="grid grid-cols-2 gap-4 bg-muted/20 p-3 rounded-lg border text-xs">
            <div>
              <span className="text-muted-foreground block mb-0.5">Outstanding Balance:</span>
              <span className="font-extrabold text-amber-700 dark:text-amber-400 text-sm">
                {formatCurrency(selectedDeptDetails.outstandingCredit)}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block mb-0.5">Credit Balance:</span>
              <span className="font-bold text-foreground text-sm">
                {formatCurrency(selectedDeptDetails.creditBalance)}
              </span>
            </div>
          </div>
        )}

        {/* Unpaid Bills List */}
        {selectedDeptId && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Select Bills to Settle
              </label>
              {unpaidBills.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={handleToggleAll}
                  className="h-6 text-2xs cursor-pointer font-bold text-primary hover:bg-primary/5"
                >
                  {selectedBillIds.length === unpaidBills.length ? "Deselect All" : "Select All"}
                </Button>
              )}
            </div>

            {loadingBills ? (
              <div className="flex items-center justify-center py-6 text-xs text-muted-foreground font-semibold animate-pulse">
                Loading unpaid credit invoices...
              </div>
            ) : unpaidBills.length === 0 ? (
              <div className="text-center py-6 border border-dashed rounded-lg text-xs text-muted-foreground">
                No unpaid credit bills found for this department.
              </div>
            ) : (
              <div className="max-h-48 overflow-y-auto border rounded-md">
                <Table>
                  <TableHeader className="bg-muted/30 sticky top-0 z-10">
                    <TableRow className="hover:bg-transparent h-8">
                      <TableHead className="w-12 text-center h-8"></TableHead>
                      <TableHead className="font-bold h-8 text-xs py-1">Code</TableHead>
                      <TableHead className="font-bold h-8 text-xs py-1">Date</TableHead>
                      <TableHead className="font-bold text-right h-8 text-xs py-1">Amount</TableHead>
                      <TableHead className="font-bold text-center h-8 text-xs py-1 w-12">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {unpaidBills.map((bill) => (
                      <TableRow
                        key={bill._id}
                        className="hover:bg-muted/10 h-9 cursor-pointer"
                        onClick={() => handleToggleBill(bill._id)}
                      >
                        <TableCell
                          className="text-center py-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Checkbox
                            checked={selectedBillIds.includes(bill._id)}
                            onCheckedChange={() => handleToggleBill(bill._id)}
                          />
                        </TableCell>
                        <TableCell className="font-mono font-bold text-xs py-1.5">{bill.code}</TableCell>
                        <TableCell className="text-2xs text-muted-foreground py-1.5">
                          {formatDate(bill.createdAt)}
                        </TableCell>
                        <TableCell className="text-right font-semibold py-1.5">
                          {formatCurrency(bill.total)}
                        </TableCell>
                        <TableCell
                          className="text-center py-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal(billModals.view, { bill });
                            }}
                            size="icon"
                            variant="ghost"
                            className="h-6 w-6 cursor-pointer"
                            title="View Bill Details"
                          >
                            <IconEye className="w-3.5 h-3.5 text-primary" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </div>
        )}

        {/* Payment Fields */}
        {selectedBillIds.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t pt-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Payment Amount Given
              </label>
              <Input
                type="number"
                min={selectedBillsSum}
                value={amount}
                onChange={(e) => setAmount(Number(e.target.value))}
                className="h-10 font-bold"
              />
              <div className="text-2xs text-muted-foreground font-semibold flex flex-col gap-0.5">
                <span>Sum of selected bills: {formatCurrency(selectedBillsSum)}</span>
                {excess > 0 && (
                  <span className="text-amber-600 font-extrabold">
                    + Excess payment: {formatCurrency(excess)} will increase the credit balance.
                  </span>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
                Payment Method
              </label>
              <Select value={paymentMethod} onValueChange={setPaymentMethod}>
                <SelectTrigger className="h-10">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CASH">CASH</SelectItem>
                  <SelectItem value="UPI">UPI</SelectItem>
                  <SelectItem value="OTHER">OTHER</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        )}

        {selectedBillIds.length > 0 && paymentMethod === "OTHER" && (
          <div className="space-y-1.5 pt-2">
            <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Specify Other Payment Method
            </label>
            <Input
              type="text"
              value={otherPaymentMethod}
              onChange={(e) => setOtherPaymentMethod(e.target.value)}
              placeholder="e.g. Cheque, Bank Transfer, Card"
              className="h-10"
            />
          </div>
        )}

        {/* Remarks */}
        {selectedBillIds.length > 0 && (
          <div className="space-y-1.5">
            <label className="text-xs font-bold uppercase tracking-wide text-muted-foreground">
              Remarks
            </label>
            <Textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Payment confirmation details (optional)"
              rows={2}
              className="resize-none text-sm p-3"
            />
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex items-center justify-end gap-2 border-t pt-4 mt-6">
          <Button
            type="button"
            variant="secondary"
            onClick={closeModal}
            className="cursor-pointer h-10 px-4"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={submitting || selectedBillIds.length === 0}
            className="cursor-pointer font-bold h-10 px-6"
          >
            {submitting ? "Processing..." : "Record Clearance"}
          </Button>
        </div>
      </form>
    </DialogContent>
  );
};

export const ViewBills = ({ closeModal, payment }) => {
  const { openModal } = useUI();
  const formatCurrency = (amt) => `${(amt || 0).toLocaleString()} INR`;
  const formatDate = (dateStr) => {
    if (!dateStr) return "-";
    return new Date(dateStr).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const billsTotal = payment?.bills?.reduce((s, b) => s + (b.total || 0), 0) || 0;
  const excess = Math.max(0, (payment?.amount || 0) - billsTotal);

  return (
    <DialogContent
      className="sm:max-w-2xl max-h-[90vh] overflow-y-auto p-6"
      onPointerDownOutside={(e) => e.preventDefault()}
      onInteractOutside={(e) => e.preventDefault()}
    >
      <DialogHeader>
        <DialogTitle className="text-xl font-extrabold flex items-center gap-2">
          <IconBuildingCommunity className="w-6 h-6 text-primary" />
          Settlement Details: {payment?.department?.name}
        </DialogTitle>
        <DialogDescription className="text-sm text-muted-foreground">
          Cleared on {formatDate(payment?.date || payment?.createdAt)} by{" "}
          <span className="font-semibold text-foreground">{payment?.paidBy?.name}</span>.
        </DialogDescription>
      </DialogHeader>

      <div className="my-4 space-y-4">
        {/* Payment Summary */}
        <div className="grid grid-cols-3 gap-4 bg-muted/40 p-4 rounded-lg border text-sm">
          <div>
            <span className="text-muted-foreground block text-xs font-semibold uppercase tracking-wider mb-0.5">
              Amount Paid (Gave)
            </span>
            <span className="text-lg font-black text-emerald-600">
              {formatCurrency(payment?.amount)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs font-semibold uppercase tracking-wider mb-0.5">
              Bills Cleared (Received)
            </span>
            <span className="text-lg font-bold text-foreground">
              {formatCurrency(billsTotal)}
            </span>
          </div>
          <div>
            <span className="text-muted-foreground block text-xs font-semibold uppercase tracking-wider mb-0.5">
              Credit Balance Addition (Excess)
            </span>
            <span className="text-lg font-bold text-amber-600">
              {formatCurrency(excess)}
            </span>
          </div>
        </div>

        {/* Bills list */}
        <div className="rounded-md border overflow-hidden">
          <Table>
            <TableHeader className="bg-muted/20">
              <TableRow className="hover:bg-transparent h-9">
                <TableHead className="font-bold h-9 py-1 text-xs">Bill Code</TableHead>
                <TableHead className="font-bold h-9 py-1 text-xs">Created Date</TableHead>
                <TableHead className="font-bold h-9 py-1 text-xs">Created By</TableHead>
                <TableHead className="font-bold h-9 py-1 text-xs">Payment Status</TableHead>
                <TableHead className="font-bold text-right h-9 py-1 text-xs">Amount</TableHead>
                <TableHead className="font-bold text-center h-9 py-1 text-xs w-16">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {payment?.bills && payment.bills.length > 0 ? (
                payment.bills.map((bill) => (
                  <TableRow key={bill._id} className="h-9">
                    <TableCell className="font-mono font-bold text-xs py-1.5">{bill.code}</TableCell>
                    <TableCell className="text-2xs text-muted-foreground py-1.5">
                      {formatDate(bill.createdAt)}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground py-1.5">
                      {bill.createdBy?.name || "Staff"}
                    </TableCell>
                    <TableCell className="py-1.5">
                      <Badge className="bg-emerald-50 text-emerald-700 hover:bg-emerald-50 text-3xs font-extrabold uppercase border border-emerald-25">
                        {bill.status}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold text-foreground py-1.5">
                      {formatCurrency(bill.total)}
                    </TableCell>
                    <TableCell className="text-center py-1.5">
                      <Button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          openModal(billModals.view, { bill });
                        }}
                        size="icon"
                        variant="ghost"
                        className="h-6 w-6 cursor-pointer"
                        title="View Bill Details"
                      >
                        <IconEye className="w-3.5 h-3.5 text-primary" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-4 text-muted-foreground text-xs">
                    No bills linked to this transaction.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>

        {/* Remarks */}
        {payment?.remarks && (
          <div className="text-sm bg-muted/10 p-3 rounded-lg border">
            <span className="font-bold block text-xs text-muted-foreground mb-1">Remarks</span>
            <p className="text-foreground text-xs">{payment.remarks}</p>
          </div>
        )}
      </div>

      <div className="flex justify-end mt-4">
        <Button onClick={closeModal} variant="secondary" className="cursor-pointer">
          Close
        </Button>
      </div>
    </DialogContent>
  );
};
