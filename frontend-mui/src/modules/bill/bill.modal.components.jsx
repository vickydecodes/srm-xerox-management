import { Button } from "@/components/ui/button";
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Receipt,
  CreditCard,
  Building2,
  GitBranch,
  Calendar,
  User,
  FileText,
} from "lucide-react";

const statusVariant = {
  UNPAID: 'outline',
  PAID: 'default',
  CANCELLED: 'destructive',
};

const formatMoney = (val) => `₹${Number(val || 0).toFixed(2)}`;

export const View = ({ bill } = {}) => {
  const isCredit = bill?.paymentMethod === 'CREDIT';
  const branchName = typeof bill?.branch === 'object' ? bill.branch?.name : null;
  const branchCode = typeof bill?.branch === 'object' ? bill.branch?.code : null;
  const deptName = typeof bill?.department === 'object' ? bill.department?.name : null;
  const deptCode = typeof bill?.department === 'object' ? bill.department?.code : null;
  const createdByName = typeof bill?.createdBy === 'object' ? bill.createdBy?.name : null;
  const linkedOrderCode =
    (typeof bill?.eventOrder === 'object' && bill.eventOrder?.code) ||
    (typeof bill?.xeroxOrder === 'object' && bill.xeroxOrder?.code) ||
    (typeof bill?.order === 'object' && bill.order?.code) ||
    null;

  return (
    <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-6 space-y-5">
      <DialogHeader className="space-y-2.5 pb-4 border-b">
        <div className="flex flex-wrap items-center justify-between gap-2 pr-6">
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Receipt className="size-5 text-primary" />
            <span>Bill {bill?.code || '-'}</span>
          </DialogTitle>
          <div className="flex items-center gap-2">
            {bill?.paymentMethod && (
              <Badge variant="secondary" className="font-mono uppercase">
                {bill.paymentMethod}
              </Badge>
            )}
            <Badge variant={statusVariant[bill?.status] || 'outline'}>
              {bill?.status || 'UNKNOWN'}
            </Badge>
          </div>
        </div>
        <DialogDescription className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
          <span className="inline-flex items-center gap-1">
            <Calendar className="size-3.5" />
            {bill?.createdAt ? new Date(bill.createdAt).toLocaleString() : '-'}
          </span>
          {createdByName && (
            <span className="inline-flex items-center gap-1">
              <User className="size-3.5" />
              Billed by {createdByName}
            </span>
          )}
          {linkedOrderCode && (
            <span className="inline-flex items-center gap-1 font-mono text-primary">
              <FileText className="size-3.5" />
              Order: {linkedOrderCode}
            </span>
          )}
        </DialogDescription>
      </DialogHeader>

      {/* Payment Details */}
      <div className="grid grid-cols-2 gap-4 rounded-lg border bg-muted/30 p-4 text-sm">
        <div>
          <p className="text-xs text-muted-foreground flex items-center gap-1">
            <CreditCard className="size-3.5" /> Payment Type
          </p>
          <p className="font-semibold mt-0.5">{bill?.paymentMethod || '-'}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Payment Status</p>
          <div className="mt-0.5">
            <Badge variant={statusVariant[bill?.status] || 'outline'}>
              {bill?.status || '-'}
            </Badge>
          </div>
        </div>
      </div>

      {(isCredit || branchName || deptName) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-lg border border-primary/20 bg-primary/5 p-4 text-sm">
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <GitBranch className="size-3.5 text-primary" /> Branch
            </p>
            <p className="font-medium mt-0.5">
              {branchName || 'N/A'}
              {branchCode && (
                <span className="ml-1.5 text-xs text-muted-foreground font-mono">
                  ({branchCode})
                </span>
              )}
            </p>
          </div>
          <div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <Building2 className="size-3.5 text-primary" /> Department
            </p>
            <p className="font-medium mt-0.5">
              {deptName || 'N/A'}
              {deptCode && (
                <span className="ml-1.5 text-xs text-muted-foreground font-mono">
                  ({deptCode})
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {bill?.remarks && (
        <div className="rounded-md border bg-muted/20 px-3 py-2 text-xs">
          <span className="font-semibold text-muted-foreground">Remarks: </span>
          <span>{bill.remarks}</span>
        </div>
      )}

      {/* Line Items Table */}
      <div className="rounded-lg border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted/50 text-xs text-muted-foreground">
            <tr>
              <th className="text-left font-medium px-4 py-3">Item</th>
              <th className="text-right font-medium px-4 py-3">Qty</th>
              <th className="text-right font-medium px-4 py-3">Rate</th>
              <th className="text-right font-medium px-4 py-3">Total</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {bill?.items?.length > 0 ? (
              bill.items.map((item, i) => (
                <tr key={item._id || item.id || i} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-medium">{item.name}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground">{item.quantity}</td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {formatMoney(item.price)}
                  </td>
                  <td className="px-4 py-3 text-right font-medium">
                    {formatMoney(item.total)}
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-muted-foreground text-xs">
                  No items found in this bill.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Totals Summary */}
      <div className="flex justify-end pt-1">
        <div className="w-full sm:w-72 rounded-lg border bg-muted/20 p-4 space-y-2 text-sm">
          <div className="flex justify-between">
            <span className="text-muted-foreground">Subtotal</span>
            <span>{formatMoney(bill?.subtotal)}</span>
          </div>
          <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
            <span>Discount</span>
            <span>- {formatMoney(bill?.discount)}</span>
          </div>
          <div className="flex justify-between text-amber-600 dark:text-amber-400">
            <span>Tax</span>
            <span>+ {formatMoney(bill?.tax)}</span>
          </div>
          <Separator className="my-1" />
          <div className="flex justify-between items-baseline font-bold text-base">
            <span>Total</span>
            <span className="text-primary">{formatMoney(bill?.total)}</span>
          </div>
        </div>
      </div>

      <DialogFooter className="pt-2">
        <DialogClose asChild>
          <Button variant="outline">Close</Button>
        </DialogClose>
      </DialogFooter>
    </DialogContent>
  );
};




export const Erase = ({ id, submitFn, closeModal }) => (
  <DialogContent className="sm:max-w-[425px] pe-10">
    <DialogHeader>
      <DialogTitle>Are you sure?</DialogTitle>
      <DialogDescription>
        <strong>Note:</strong> This operation is Permenent Delete. All the data related to this branch
        will be lost.
      </DialogDescription>
    </DialogHeader>

    <DialogFooter>
      <DialogClose asChild>
        <Button variant="outline">Cancel</Button>
      </DialogClose>
      <Button
        onClick={() => {
          submitFn(id);
          closeModal();
        }}
        variant="success"
      >
        Delete Permanently
      </Button>
    </DialogFooter>
  </DialogContent>
);
