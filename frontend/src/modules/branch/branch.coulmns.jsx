import { Chip } from '@mui/material';
import { RowActionsMenu } from '@/components/common/RowActionsMenu';
import { Hint } from '@/core/utils/tooltip.util';

export const useBranchColumns = (branches) => {
  return [
    {
      accessorKey: 'code',
      header: () => Hint('Code', 'Branch code'),
      cell: ({ row }) => <span>{row.getValue('code')}</span>,
    },
    {
      accessorKey: 'name',
      header: () => Hint('Name', 'Branch name'),
      cell: ({ row }) => <span>{row.getValue('name')}</span>,
    },
    {
      accessorKey: 'active',
      header: () => Hint('Status', 'Whether the branch is active'),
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
      accessorKey: 'actions',
      header: () => Hint('Actions', 'More actions'),
      cell: ({ row }) => {
        const branch = row.original;
        const isErased = Boolean(branch.deletedAt);

        return (
          <RowActionsMenu
            items={[
              {
                label: 'Edit',
                onClick: () => branches.openEdit(branch),
              },
              {
                label: branch.active ? 'Deactivate' : 'Activate',
                onClick: () => branches.openActiveStatus(branch._id, branch.active),
              },
              isErased
                ? {
                    label: 'Retrieve',
                    dividerBefore: true,
                    onClick: () => branches.openRetrieve(branch._id),
                  }
                : {
                    label: 'Delete',
                    color: 'error',
                    dividerBefore: true,
                    onClick: () => branches.openDelete(branch._id, branch.name),
                  },
              {
                label: 'Erase Permanently',
                color: 'error',
                hidden: isErased,
                onClick: () => branches.openErase(branch._id),
              },
            ]}
          />
        );
      },
    },
  ];
};
