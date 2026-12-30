import React from 'react';
import {
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from '@tanstack/react-table';
import {
  Box,
  Button,
  Checkbox,
  CircularProgress,
  InputAdornment,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from '@mui/material';
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import KeyboardArrowDownIcon from '@mui/icons-material/KeyboardArrowDown';
import RefreshIcon from '@mui/icons-material/Refresh';
import SearchIcon from '@mui/icons-material/Search';
import { camelToTitle } from '@/core/utils/helper.utils';
import { TableMenubar } from './tablemenubar';
import { EmptyDemo } from './emptycomp';
import { GridSkeleton } from '@/core/utils/loader.util';

export default function DataTable({
  columns,
  data,
  searchKey,
  filters = [],
  exports = [],
  customs = [],
  reset = () => {},
  create = {
    provision: false,
    permission: false,
    label: '',
    action: () => {},
  },

  fallback = {
    title: 'No data available',
    description: 'There’s nothing to show here right now.',
    buttons: [],
  },

  loading = false,

  manualPagination = false,
  page,
  pageCount = 1,
  totalRows = 0,

  onPaginationChange,
  onSortChange,
}) {
  const localPageIndex = React.useState(0)[0];

  const [pageSize, setPageSize] = React.useState(10);
  const [sorting, setSorting] = React.useState([]);
  const [columnsAnchorEl, setColumnsAnchorEl] = React.useState(null);
  const skipPaginationRef = React.useRef(false);
  const searchTimeoutRef = React.useRef(null);

  const isServer = manualPagination === true;
  const didMountRef = React.useRef(false);

  const currentPage =
    Number.isFinite(Number(page)) && Number(page) >= 1 ? Math.floor(Number(page)) : 1;
  const pageIndex = isServer ? Math.max(0, currentPage - 1) : localPageIndex;

  React.useEffect(() => {
    if (!isServer || !onPaginationChange) return;

    if (!didMountRef.current) {
      didMountRef.current = true;
      return;
    }

    if (skipPaginationRef.current) {
      skipPaginationRef.current = false;
      return;
    }

    const nextPage = pageIndex + 1;
    if (page === nextPage) return;

    onPaginationChange({
      page: pageIndex + 1,
      limit: pageSize,
    });
  }, [pageIndex, pageSize]);

  const table = useReactTable({
    data,
    columns,
    state: {
      pagination: { pageIndex, pageSize },
      sorting,
    },
    manualPagination: isServer,
    manualSorting: true,
    pageCount: isServer ? pageCount : undefined,
    onPaginationChange: () => {},
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  const menubarConfig = React.useMemo(() => {
    const config = [];

    if (filters?.length) {
      config.push({
        title: 'Filter',
        items: filters.map((f) => ({
          label: f.label,
          action: () =>
            f.action({
              page: pageIndex + 1,
              limit: pageSize,
            }),
        })),
      });
    }

    if (customs?.length) {
      customs.forEach((c) => {
        config.push({
          title: c.title,
          items: c.filters.map((f) => ({
            label: f.label,
            action: f.action,
          })),
        });
      });
    }

    if (exports?.length) {
      config.push({
        title: 'Export',
        items: exports.map((e) => ({
          label: e.label,
          action: () => e.action(),
        })),
      });
    }

    return config;
  }, [filters, exports, customs]);

  const visibleColCount = Math.max(1, table.getVisibleLeafColumns().length);

  return (
    <Box sx={{ width: '100%' }}>
      {searchKey && (
        <Stack
          direction={{ xs: 'column', md: 'row' }}
          flexWrap="wrap"
          alignItems={{ xs: 'stretch', md: 'center' }}
          justifyContent="space-between"
          spacing={1.5}
          useFlexGap
          sx={{ py: 2 }}
        >
          <TextField
            size="small"
            placeholder={`Search ${camelToTitle(searchKey)}...`}
            sx={{ minWidth: { xs: '100%', md: 320 }, maxWidth: 420 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" color="action" />
                  </InputAdornment>
                ),
              },
            }}
            onChange={(e) => {
              const value = e.target.value;
              clearTimeout(searchTimeoutRef.current);
              searchTimeoutRef.current = setTimeout(() => {
                skipPaginationRef.current = true;
                onPaginationChange?.({
                  page: 1,
                  limit: pageSize,
                  search: value || null,
                  __replace: true,
                });
              }, 400);
            }}
          />

          <Stack direction="row" flexWrap="wrap" alignItems="center" spacing={1} useFlexGap>
            {menubarConfig.length > 0 && (
              <TableMenubar
                config={menubarConfig}
                reset={() => {
                  skipPaginationRef.current = true;
                  setSorting([]);
                  reset();
                }}
              />
            )}

            <Button
              variant="outlined"
              size="small"
              endIcon={<KeyboardArrowDownIcon fontSize="small" />}
              onClick={(e) => setColumnsAnchorEl(e.currentTarget)}
            >
              Columns
            </Button>
            <Menu
              anchorEl={columnsAnchorEl}
              open={Boolean(columnsAnchorEl)}
              onClose={() => setColumnsAnchorEl(null)}
            >
              {table.getAllLeafColumns().map((column) => (
                <MenuItem
                  key={column.id}
                  onClick={() => column.toggleVisibility(!column.getIsVisible())}
                  dense
                >
                  <Checkbox checked={column.getIsVisible()} size="small" sx={{ p: 0.5, mr: 1 }} />
                  <ListItemText primary={camelToTitle(column.id) || column.id} />
                </MenuItem>
              ))}
            </Menu>

            {create && create.provision && create.permission && (
              <Button
                variant="contained"
                size="small"
                startIcon={<AddCircleOutlineIcon fontSize="small" />}
                onClick={create.action}
              >
                {create.label}
              </Button>
            )}

            <Button
              variant="contained"
              size="small"
              startIcon={
                loading ? <CircularProgress size={16} color="inherit" /> : <RefreshIcon fontSize="small" />
              }
              onClick={(e) => {
                e.preventDefault();
                reset();
              }}
              disabled={loading}
            >
              {loading ? 'Refreshing...' : 'Refresh'}
            </Button>
          </Stack>
        </Stack>
      )}

      {loading ? (
        <GridSkeleton />
      ) : (
        <TableContainer component={Paper} variant="outlined">
          <Table size="small">
            <TableHead>
              {table.getHeaderGroups().map((hg) => (
                <TableRow key={hg.id}>
                  {hg.headers.map((header) => {
                    const canSort =
                      !!onSortChange &&
                      header.column.columnDef.enableSorting !== false &&
                      !['actions', 'variants', 'menu'].includes(header.column.id);
                    const sorted = header.column.getIsSorted();

                    return (
                      <TableCell
                        key={header.id}
                        sx={{ fontWeight: 600, whiteSpace: 'nowrap', bgcolor: 'action.hover' }}
                      >
                        {canSort ? (
                          <TableSortLabel
                            active={Boolean(sorted)}
                            direction={sorted === 'desc' ? 'desc' : 'asc'}
                            onClick={() => {
                              skipPaginationRef.current = true;
                              const direction = sorted === 'asc' ? 'desc' : 'asc';
                              setSorting([{ id: header.column.id, desc: direction === 'desc' }]);
                              onSortChange({
                                sortBy: header.column.id,
                                order: direction,
                                limit: pageSize,
                                __replace: true,
                              });
                            }}
                          >
                            {flexRender(header.column.columnDef.header, header.getContext())}
                          </TableSortLabel>
                        ) : (
                          flexRender(header.column.columnDef.header, header.getContext())
                        )}
                      </TableCell>
                    );
                  })}
                </TableRow>
              ))}
            </TableHead>

            <TableBody>
              {table.getRowModel().rows.length ? (
                table.getRowModel().rows.map((row) => (
                  <TableRow key={row.id} hover>
                    {row.getVisibleCells().map((cell) => (
                      <TableCell key={cell.id}>
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={visibleColCount} align="center" sx={{ py: 4 }}>
                    <EmptyDemo {...fallback} />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </TableContainer>
      )}

      {!loading && (
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          alignItems="center"
          justifyContent="space-between"
          spacing={2}
          sx={{ py: 2 }}
        >
          <Typography variant="body2" color="text.secondary">
            {isServer
              ? `Page ${pageIndex + 1} of ${pageCount} • Total ${totalRows}`
              : `Page ${pageIndex + 1} • Showing ${table.getRowModel().rows.length} rows`}
          </Typography>

          <Stack direction="row" alignItems="center" spacing={1.5}>
            <Select
              size="small"
              value={String(pageSize)}
              onChange={(e) => {
                const nextLimit = Number(e.target.value);
                setPageSize(nextLimit);
                onPaginationChange?.({
                  page: 1,
                  limit: nextLimit,
                  __replace: true,
                });
              }}
              sx={{ minWidth: 130 }}
            >
              {[10, 20, 30, 50].map((size) => (
                <MenuItem key={size} value={String(size)}>
                  Show {size}
                </MenuItem>
              ))}
            </Select>

            <Button
              variant="outlined"
              size="small"
              disabled={currentPage <= 1}
              onClick={() =>
                onPaginationChange?.({
                  page: Math.max(1, currentPage - 1),
                  limit: pageSize,
                })
              }
            >
              Previous
            </Button>

            <Button
              variant="outlined"
              size="small"
              disabled={currentPage >= pageCount}
              onClick={() =>
                onPaginationChange?.({
                  page: currentPage + 1,
                  limit: pageSize,
                })
              }
            >
              Next
            </Button>
          </Stack>
        </Stack>
      )}
    </Box>
  );
}
