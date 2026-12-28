import * as React from 'react';
import MuiTable from '@mui/material/Table';
import MuiTableBody from '@mui/material/TableBody';
import MuiTableCell from '@mui/material/TableCell';
import MuiTableContainer from '@mui/material/TableContainer';
import MuiTableFooter from '@mui/material/TableFooter';
import MuiTableHead from '@mui/material/TableHead';
import MuiTableRow from '@mui/material/TableRow';
import { cn } from '@/lib/utils';

function Table({ className, ...props }) {
  return (
    <MuiTableContainer
      data-slot="table-container"
      className="relative w-full overflow-x-auto"
    >
      <MuiTable
        data-slot="table"
        size="small"
        className={cn('w-full caption-bottom text-sm', className)}
        {...props}
      />
    </MuiTableContainer>
  );
}

function TableHeader({ className, ...props }) {
  return (
    <MuiTableHead
      data-slot="table-header"
      className={cn(className)}
      {...props}
    />
  );
}

function TableBody({ className, ...props }) {
  return (
    <MuiTableBody
      data-slot="table-body"
      className={cn(className)}
      {...props}
    />
  );
}

function TableFooter({ className, ...props }) {
  return (
    <MuiTableFooter
      data-slot="table-footer"
      className={cn('bg-muted/50 font-medium', className)}
      {...props}
    />
  );
}

function TableRow({ className, ...props }) {
  return (
    <MuiTableRow
      data-slot="table-row"
      hover
      className={cn(className)}
      {...props}
    />
  );
}

function TableHead({ className, ...props }) {
  return (
    <MuiTableCell
      component="th"
      variant="head"
      data-slot="table-head"
      className={cn('text-left whitespace-nowrap font-semibold', className)}
      {...props}
    />
  );
}

function TableCell({ className, ...props }) {
  return (
    <MuiTableCell
      data-slot="table-cell"
      className={cn('align-middle whitespace-nowrap', className)}
      {...props}
    />
  );
}

function TableCaption({ className, ...props }) {
  return (
    <caption
      data-slot="table-caption"
      className={cn('text-muted-foreground mt-4 text-sm', className)}
      {...props}
    />
  );
}

export {
  Table,
  TableHeader,
  TableBody,
  TableFooter,
  TableHead,
  TableRow,
  TableCell,
  TableCaption,
};
