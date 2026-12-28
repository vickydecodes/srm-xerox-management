import { Chip, Typography } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';
import formatDate from '@/core/utils/formatdate.util';
import { useAuth } from '@/core/contexts/auth.context';

export const useDepartmentColumns = (departments) => {
  const { user } = useAuth();
  const canClearCredit = user?.role === 'shop_admin';

  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Department code'),
      cell: ({ row }) => <span>{row.getValue('code')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Department name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'branch',
      header: () => Hint('Branch', 'Associated branch'),
      cell: ({ row }) => {
        const branch = row.getValue('branch');
        return <span>{branch?.name || branch || '-'}</span>;
      },
    },
    {
      accessorKey: 'active',
      header: () => Hint('Status', 'Whether the department is active'),
      cell: ({ row }) => {
        const isActive = Boolean(row.getValue('active'));
        return (
          <Chip
            size="small"
            label={isActive ? 'Active' : 'Inactive'}
            color={isActive ? 'primary' : 'default'}
            variant={isActive ? 'filled' : 'outlined'}
          />
        );
      },
    },
    {
      accessorKey: 'createdAt',
      header: () => Hint('Created', 'Department creation date'),
      cell: ({ row }) => (
        <Typography variant="body2" color="text.secondary">
          {formatDate(row.getValue('createdAt'))}
        </Typography>
      ),
    },
    {
      accessorKey: 'outstandingCredit',
      header: () => Hint('Outstanding Credit', 'Accumulated credit total'),
      cell: ({ row }) => {
        const amt = row.original.outstandingCredit || 0;
        return (
          <Typography variant="body2" fontWeight={600} sx={{ color: 'warning.dark' }}>
            {amt.toLocaleString()} INR
          </Typography>
        );
      },
    },
    {
      accessorKey: 'creditBalance',
      header: () => Hint('Credit Balance', 'Prepaid credit / advance balance'),
      cell: ({ row }) => {
        const amt = row.original.creditBalance || 0;
        return <span>{amt.toLocaleString()} INR</span>;
      },
    },
    {
      accessorKey: 'actions',
      header: () => Hint('Actions', 'Edit or manage this department'),
      cell: ({ row }) => {
        const dept = row.original;
        const isDeleted =
          dept.deleted === true || dept.isDeleted === true || !!dept.deletedAt;

        return (
          <RowActionsMenu
            items={[
              {
                label: 'View',
                onClick: () => departments.openView(dept),
              },
              {
                label: 'Edit',
                onClick: () => departments.openEdit(dept),
              },
              {
                label: 'Manage Credit',
                hidden: !canClearCredit,
                onClick: () => departments.openManageCredit(dept),
              },
              {
                label: 'Clear Credit (by Bill)',
                hidden: !canClearCredit,
                onClick: () => departments.openClearCreditByBill(dept),
              },
              {
                label: 'Generate Report',
                onClick: () => departments.openReport(dept),
              },
              {
                label: dept.active ? 'Deactivate' : 'Activate',
                onClick: () => departments.openActiveStatus(dept._id, dept.active),
              },
              {
                label: 'Delete',
                color: 'error',
                dividerBefore: true,
                onClick: () => departments.openDelete(dept),
              },
              {
                label: 'Erase Permanently',
                color: 'error',
                onClick: () => departments.openErase(dept._id),
              },
              {
                label: 'Retrieve',
                hidden: !isDeleted,
                onClick: () => departments.openRetrieve(dept._id),
              },
            ]}
          />
        );
      },
    },
  ];
};
