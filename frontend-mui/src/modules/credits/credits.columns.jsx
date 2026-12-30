import { Chip, Stack, Typography } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';
import formatDate from '@/core/utils/formatdate.util';

export const useCreditColumns = (credits) => {
  return [
    {
      accessorKey: 'date',
      header: () => Hint('Date', 'Transaction date'),
      cell: ({ row }) => (
        <Typography variant="body2" color="text.secondary">
          {formatDate(row.original.date || row.original.createdAt)}
        </Typography>
      ),
    },
    {
      accessorKey: 'department',
      header: () => Hint('Department', 'Department name & code'),
      cell: ({ row }) => {
        const dept = row.original.department;
        return (
          <Stack>
            <span>{dept?.name || 'Unknown Department'}</span>
            {dept?.code && (
              <Typography variant="caption" color="text.secondary">
                {dept.code}
              </Typography>
            )}
          </Stack>
        );
      },
    },
    {
      accessorKey: 'amount',
      header: () => Hint('Amount Paid', 'Total amount paid (given)'),
      cell: ({ row }) => (
        <Typography variant="body2" fontWeight={600}>
          {(row.original.amount || 0).toLocaleString()} INR
        </Typography>
      ),
    },
    {
      id: 'billsTotal',
      header: () => Hint('Bills Value', 'Total amount of cleared bills (received)'),
      cell: ({ row }) => {
        const bills = row.original.bills || [];
        const total = bills.reduce((sum, b) => sum + (b.total || 0), 0);
        return <span>{total.toLocaleString()} INR</span>;
      },
    },
    {
      id: 'excess',
      header: () => Hint('Credit Balance Addition', 'Excess payment that increased the credit balance'),
      cell: ({ row }) => {
        const amt = row.original.amount || 0;
        const bills = row.original.bills || [];
        const billsTotal = bills.reduce((sum, b) => sum + (b.total || 0), 0);
        const excess = Math.max(0, amt - billsTotal);
        return excess > 0 ? (
          <Chip size="small" variant="outlined" label={`+${excess.toLocaleString()} INR`} />
        ) : (
          <Typography variant="body2" color="text.secondary">
            -
          </Typography>
        );
      },
    },
    {
      accessorKey: 'paymentMethod',
      header: () => Hint('Method', 'Payment method'),
      cell: ({ row }) => {
        const method = row.original.paymentMethod;
        const other = row.original.otherPaymentMethod;
        return (
          <Chip
            size="small"
            label={method === 'OTHER' && other ? other.toUpperCase() : method}
          />
        );
      },
    },
    {
      accessorKey: 'paidBy',
      header: () => Hint('Cleared By', 'User who processed the settlement'),
      cell: ({ row }) => {
        const user = row.original.paidBy;
        return (
          <Stack>
            <span>{user?.name || '-'}</span>
            {user?.login_id && (
              <Typography variant="caption" color="text.secondary">
                {user.login_id}
              </Typography>
            )}
          </Stack>
        );
      },
    },
    {
      accessorKey: 'remarks',
      header: () => Hint('Remarks', 'Transaction remarks'),
      cell: ({ row }) => (
        <Typography variant="body2" color="text.secondary" noWrap sx={{ maxWidth: 150 }}>
          {row.getValue('remarks') || '-'}
        </Typography>
      ),
    },
    {
      id: 'actions',
      header: () => Hint('Actions', 'More actions'),
      cell: ({ row }) => (
        <RowActionsMenu
          items={[
            {
              label: 'View Bills',
              onClick: () => credits.openViewBills(row.original),
            },
          ]}
        />
      ),
    },
  ];
};
