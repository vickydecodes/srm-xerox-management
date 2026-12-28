import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MoreHorizontal, Printer, Eye, FileDown } from "lucide-react";
import { Hint } from "@/core/utils/tooltip.util";
import { printPdf, downloadDocx } from "@/core/api/api.service";
import { useAuth } from "@/core/contexts/auth.context";
import { notify as toast } from '@/core/contexts/toast.context';

export const printBillPdf = async (billId) => {
  try {
    await printPdf(`/bills/${billId}/pdf`);
  } catch (err) {
    console.error("Failed to print bill PDF:", err);
    toast.error(err?.response?.data?.message || err?.message || "Failed to print bill PDF");
  }
};

export const downloadBillDocx = async (billId, code) => {
  try {
    await downloadDocx(`/bills/${billId}/docx`, `bill-${code || billId}.docx`);
  } catch (err) {
    console.error("Failed to download bill DOCX:", err);
    toast.error(err?.response?.data?.message || err?.message || "Failed to download bill DOCX");
  }
};

const statusVariant = {
  UNPAID: 'outline',
  PAID: 'default',
  CANCELLED: 'destructive',
};

export const useBillColumns = (bills) => {
  const { user } = useAuth();
  const isShopOrSuper = user?.role === 'shop_admin' || user?.role === 'staff' || user?.role === 'super_admin';

  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Auto-generated bill code'),
      cell: ({ row }) => <span>{row.getValue('code')}</span>,
    },
    {
      accessorKey: 'items',
      header: () => Hint('Items', 'Total quantity of items in this bill'),
      cell: ({ row }) => {
        const items = row.getValue('items') || [];
        const totalQty = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
        return (
          <span className="text-muted-foreground">
            {totalQty} qty ({items.length} {items.length === 1 ? 'item' : 'items'})
          </span>
        );
      },
    },
    {
      accessorKey: 'total',
      header: () => Hint('Total', 'Final billed amount'),
      cell: ({ row }) => <span>{Number(row.getValue('total') || 0).toFixed(2)}</span>,
    },
    {
      accessorKey: 'paymentMethod',
      header: () => Hint('Payment Method', 'How this bill was settled'),
      cell: ({ row }) => {
        const paymentMethod = row.getValue('paymentMethod');
        const bill = row.original;
        
        if (paymentMethod === 'CREDIT') {
          const branchName = typeof bill.branch === 'object' ? bill.branch?.name : 'N/A';
          const branchCode = typeof bill.branch === 'object' ? bill.branch?.code : 'N/A';
          const deptName = typeof bill.department === 'object' ? bill.department?.name : 'N/A';
          const deptCode = typeof bill.department === 'object' ? bill.department?.code : 'N/A';
          
          return (
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" size="sm" className="h-7 px-2 border-dashed border-primary/50 hover:border-primary">
                  CREDIT
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-80">
                <div className="grid gap-4">
                  <div className="space-y-1">
                    <h4 className="font-semibold leading-none text-primary">Credit Details</h4>
                    <p className="text-xs text-muted-foreground">
                      Associated branch and department information
                    </p>
                  </div>
                  <div className="grid gap-2 border-t pt-2">
                    <div className="grid grid-cols-3 items-center gap-4">
                      <span className="text-xs font-medium text-muted-foreground">Branch</span>
                      <span className="col-span-2 text-xs font-semibold">{branchName} ({branchCode})</span>
                    </div>
                    <div className="grid grid-cols-3 items-center gap-4">
                      <span className="text-xs font-medium text-muted-foreground">Department</span>
                      <span className="col-span-2 text-xs font-semibold">{deptName} ({deptCode})</span>
                    </div>
                  </div>
                </div>
              </PopoverContent>
            </Popover>
          );
        }
        
        return <Badge variant="secondary">{paymentMethod}</Badge>;
      },
    },
    {
      accessorKey: 'status',
      header: () => Hint('Status', 'Payment status'),
      cell: ({ row }) => {
        const status = row.getValue('status');
        return <Badge variant={statusVariant[status] || 'outline'}>{status}</Badge>;
      },
    },

    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'View or manage this bill'),
      cell: ({ row }) => {
        const bill = row.original;

        if (!isShopOrSuper) {
          return (
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-primary hover:text-primary hover:bg-primary/10"
                onClick={() => bills.openView(bill)}
                title="View Bill"
              >
                <Eye className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:text-indigo-200 dark:hover:bg-indigo-950/50"
                onClick={() => printBillPdf(bill._id)}
                title="Print Bill"
              >
                <Printer className="size-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-blue-600 hover:text-blue-900 hover:bg-blue-50 dark:text-blue-400 dark:hover:text-blue-200 dark:hover:bg-blue-950/50"
                onClick={() => downloadBillDocx(bill._id, bill.code)}
                title="Download DOCX (Word)"
              >
                <FileDown className="size-4" />
              </Button>
            </div>
          );
        }

        return (
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              className="size-8 text-indigo-600 hover:text-indigo-900 hover:bg-indigo-50 dark:text-indigo-400 dark:hover:text-indigo-200 dark:hover:bg-indigo-950/50"
              onClick={() => printBillPdf(bill._id)}
              title="Print Bill"
            >
              <Printer className="size-4" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreHorizontal className="size-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={() => bills.openView(bill)}>
                  View
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => bills.openEdit(bill)}>
                  Edit
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => printBillPdf(bill._id)}>
                  Print Bill
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => downloadBillDocx(bill._id, bill.code)}>
                  Download Word (DOCX)
                </DropdownMenuItem>

                <DropdownMenuItem onClick={() => bills.togglePaymentStatus(bill)}>
                  Mark as {bill.status === 'PAID' ? 'Unpaid' : 'Paid'}
                </DropdownMenuItem>

                <DropdownMenuSeparator />

                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => bills.openErase(bill._id)}
                >
                  Delete Permanently
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        );
      },
    },
  ];
};