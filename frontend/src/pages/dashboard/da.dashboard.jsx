import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import DescriptionOutlinedIcon from '@mui/icons-material/DescriptionOutlined';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/contexts/auth.context';
import { useUI } from '@/core/contexts/ui.context';
import { DepartmentReportModal } from '@/modules/department/department-report.modal';
import { notify as toast } from '@/core/contexts/toast.context';

const orderStatusColor = {
  delivered: 'success',
  pending: 'warning',
  rejected: 'error',
};

export default function DaDashboard({ data }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { openModal } = useUI();

  const stats = data?.stats || {};
  const recentOrders = data?.recentOrders || [];

  const handleOpenReport = () => {
    const deptId =
      typeof user?.department === 'object'
        ? user.department?._id || user.department?.id
        : user?.department;
    if (deptId) {
      openModal(DepartmentReportModal, { departmentId: deptId, department: user?.department });
    } else {
      toast.error('No department linked to your account');
    }
  };

  const currencyFormatter = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const kpisMain = [
    {
      title: 'Total Spent',
      value: currencyFormatter(stats.totalSpend || 0),
      description: 'Paid department spending in the selected range',
      icon: <MonetizationOnOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Invoices Logged',
      value: stats.totalBills || 0,
      description: 'Invoices in the selected range',
      icon: <ReceiptLongOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Available Credit',
      value: currencyFormatter(stats.creditBalance || 0),
      description: 'Remaining credit allocation',
      icon: <MonetizationOnOutlinedIcon fontSize="small" color="success" />,
    },
    {
      title: 'Credit Dues',
      value: currencyFormatter(stats.outstandingCredit || 0),
      description: 'Unpaid department credit bills',
      icon: <AssignmentOutlinedIcon fontSize="small" color="warning" />,
    },
  ];

  const kpisMinor = [
    {
      title: 'Department Members',
      value: stats.users || 0,
      icon: <GroupOutlinedIcon fontSize="small" />,
    },
    {
      title: 'Active Requisitions',
      value: stats.pendingOrders || 0,
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
    },
  ];

  const quickActions = [
    {
      title: 'View Requisitions',
      icon: <AssignmentOutlinedIcon fontSize="small" />,
      path: '/department_admin/order',
    },
    {
      title: 'View Credits',
      icon: <CreditCardOutlinedIcon fontSize="small" />,
      path: '/department_admin/credits',
    },
    {
      title: 'View Bills',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      path: '/department_admin/bill',
    },
  ];

  return (
    <Stack spacing={3}>
      <Stack
        direction="row"
        spacing={1}
        useFlexGap
        sx={{ flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
          {quickActions.map((act) => (
            <Button
              key={act.path}
              variant="outlined"
              size="small"
              color="inherit"
              startIcon={act.icon}
              onClick={() => navigate(act.path)}
            >
              {act.title}
            </Button>
          ))}
        </Stack>

        <Button
          variant="contained"
          size="small"
          startIcon={<DescriptionOutlinedIcon fontSize="small" />}
          onClick={handleOpenReport}
        >
          Generate Report
        </Button>
      </Stack>

      <Grid container spacing={2.5}>
        {kpisMain.map((kpi) => (
          <Grid key={kpi.title} size={{ xs: 12, sm: 6, lg: 3 }}>
            <Card>
              <CardContent>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', mb: 1 }}>
                  <Typography variant="body2" color="text.secondary" fontWeight={500}>
                    {kpi.title}
                  </Typography>
                  {kpi.icon}
                </Stack>
                <Typography variant="h5" fontWeight={700}>
                  {kpi.value}
                </Typography>
                <Typography variant="caption" color="text.secondary">
                  {kpi.description}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      <Grid container spacing={2.5}>
        <Grid size={{ xs: 12, lg: 8 }}>
          <Card>
            <CardHeader
              title={<Typography variant="subtitle2" fontWeight={600}>Recent Requisitions</Typography>}
              subheader={
                <Typography variant="caption" color="text.secondary">
                  Latest internal department orders.
                </Typography>
              }
              sx={{ borderBottom: 1, borderColor: 'divider' }}
            />
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Order ID</TableCell>
                    <TableCell>Type</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentOrders.slice(0, 5).map((order) => (
                    <TableRow key={order._id} hover>
                      <TableCell sx={{ fontWeight: 500 }}>
                        {order.code || order._id.slice(-6)}
                      </TableCell>
                      <TableCell sx={{ color: 'text.secondary' }}>
                        {order.orderType?.replace(/_/g, ' ') || 'N/A'}
                      </TableCell>
                      <TableCell align="right">
                        <Chip
                          size="small"
                          variant="outlined"
                          color={orderStatusColor[order.status] || 'info'}
                          label={order.status?.replace(/_/g, ' ') || 'Unknown'}
                        />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {recentOrders.length === 0 && (
                <Box sx={{ py: 4, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No recent requisitions logged.
                  </Typography>
                </Box>
              )}
            </TableContainer>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2}>
            {kpisMinor.map((kpi) => (
              <Paper key={kpi.title} variant="outlined" sx={{ p: 2 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                  <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
                    <Paper variant="outlined" sx={{ p: 1, display: 'flex', color: 'text.secondary' }}>
                      {kpi.icon}
                    </Paper>
                    <Typography variant="body2" fontWeight={500}>
                      {kpi.title}
                    </Typography>
                  </Stack>
                  <Typography variant="h6" fontWeight={700}>
                    {kpi.value}
                  </Typography>
                </Stack>
              </Paper>
            ))}
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  );
}
