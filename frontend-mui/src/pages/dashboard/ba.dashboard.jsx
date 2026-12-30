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
  useTheme,
} from '@mui/material';
import { LineChart, BarChart, PieChart } from '@mui/x-charts';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/core/contexts/auth.context';

const statusColorMap = {
  PAID: 'success',
  UNPAID: 'warning',
  CANCELLED: 'error',
};

export default function BaDashboard({ data }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const theme = useTheme();
  const stats = data?.stats || {};
  const bills = data?.recentBills || [];
  const monthlyRevenue = data?.monthlyRevenue || [];
  const topItems = data?.topItems || [];
  const billsByStatus = data?.billsByStatus || [];

  const currencyFormatter = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const kpisMain = [
    {
      title: 'Branch Revenue',
      value: currencyFormatter(stats.totalRevenue),
      description: 'Revenue from paid invoices in the selected range',
      icon: <MonetizationOnOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Invoices Generated',
      value: stats.totalBills ?? 0,
      description: 'Invoices in the selected range',
      icon: <ReceiptLongOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Pending Approvals',
      value: data?.pendingOrders || 0,
      description: 'Waiting for branch approvals',
      icon: <AssignmentOutlinedIcon fontSize="small" color="action" />,
    },
  ];

  const kpisMinor = [
    {
      title: 'Active Departments',
      value: stats.departments ?? 0,
      icon: <ApartmentOutlinedIcon fontSize="small" />,
    },
    {
      title: 'Branch Users',
      value: stats.users ?? 0,
      icon: <GroupOutlinedIcon fontSize="small" />,
    },
    {
      title: 'Inventory Products',
      value: stats.inventoryProducts || 0,
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
    },
  ];

  const basePath = `/${user?.role || 'branch_admin'}`;

  const quickActions = [
    {
      title: 'Manage Departments',
      icon: <ApartmentOutlinedIcon fontSize="small" />,
      path: `${basePath}/department`,
    },
    {
      title: 'Department Admins',
      icon: <GroupOutlinedIcon fontSize="small" />,
      path: `${basePath}/department-admin`,
    },
    {
      title: 'View Orders',
      icon: <AssignmentOutlinedIcon fontSize="small" />,
      path: `${basePath}/order`,
    },
    {
      title: 'Credit Tracker',
      icon: <CreditCardOutlinedIcon fontSize="small" />,
      path: `${basePath}/credits`,
    },
  ];

  const monthNames = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  const trendData =
    monthlyRevenue.length > 0
      ? monthlyRevenue.map((m) => ({
          name: `${monthNames[m.month - 1]} ${m.year}`,
          revenue: Number(m.revenue) || 0,
        }))
      : [{ name: 'No Data', revenue: 0 }];

  const statusColorHex = {
    PAID: '#10b981',
    UNPAID: '#f59e0b',
    CANCELLED: '#ef4444',
  };

  const statusPieData =
    billsByStatus.length > 0
      ? billsByStatus.map((m, i) => ({
          id: m._id || i,
          value: Number(m.amount) || 0,
          label: m._id || 'Unknown',
          color: statusColorHex[m._id] || theme.palette.primary.main,
        }))
      : [{ id: 'none', value: 1, label: 'No Data', color: theme.palette.divider }];

  const topItemsData = topItems.map((item) => ({
    name: String(item._id || ''),
    count: Number(item.count) || 0,
  }));

  return (
    <Stack spacing={3}>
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

      <Grid container spacing={2.5}>
        {kpisMain.map((kpi) => (
          <Grid key={kpi.title} size={{ xs: 12, sm: 6, lg: 4 }}>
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
          <Stack spacing={2.5}>
            <Card>
              <CardHeader
                title={<Typography variant="subtitle2" fontWeight={600}>Revenue Trajectory</Typography>}
                subheader={
                  <Typography variant="caption" color="text.secondary">
                    Sales performance over the last 6 months.
                  </Typography>
                }
              />
              <CardContent sx={{ pt: 0 }}>
                <LineChart
                  xAxis={[{ scaleType: 'point', data: trendData.map((d) => d.name) }]}
                  series={[
                    {
                      data: trendData.map((d) => d.revenue),
                      label: 'Revenue',
                      area: true,
                      color: theme.palette.primary.main,
                      valueFormatter: (v) => currencyFormatter(v),
                    },
                  ]}
                  height={250}
                  margin={{ left: 60, right: 20, top: 15, bottom: 30 }}
                />
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title={<Typography variant="subtitle2" fontWeight={600}>Recent Activity</Typography>}
                subheader={
                  <Typography variant="caption" color="text.secondary">
                    Latest checkout logs.
                  </Typography>
                }
                action={
                  <Button size="small" onClick={() => navigate(`${basePath}/bill`)}>
                    View All
                  </Button>
                }
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              />
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Invoice</TableCell>
                      <TableCell>Created By</TableCell>
                      <TableCell>Method</TableCell>
                      <TableCell>Total</TableCell>
                      <TableCell align="right">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {bills.slice(0, 5).map((b) => (
                      <TableRow key={b._id} hover>
                        <TableCell sx={{ fontWeight: 500 }}>{b.code}</TableCell>
                        <TableCell sx={{ color: 'text.secondary' }}>
                          {b.createdBy?.name || 'System'}
                        </TableCell>
                        <TableCell sx={{ fontSize: '0.75rem', color: 'text.secondary' }}>
                          {b.paymentMethod || 'N/A'}
                        </TableCell>
                        <TableCell sx={{ fontWeight: 500 }}>
                          {currencyFormatter(b.total)}
                        </TableCell>
                        <TableCell align="right">
                          <Chip
                            size="small"
                            variant="outlined"
                            color={statusColorMap[b.status] || 'default'}
                            label={b.status}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                {bills.length === 0 && (
                  <Box sx={{ py: 4, textAlign: 'center' }}>
                    <Typography variant="body2" color="text.secondary">
                      No recent invoices logged.
                    </Typography>
                  </Box>
                )}
              </TableContainer>
            </Card>
          </Stack>
        </Grid>

        <Grid size={{ xs: 12, lg: 4 }}>
          <Stack spacing={2.5}>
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

            <Card>
              <CardHeader
                title={<Typography variant="subtitle2" fontWeight={600}>Top Items</Typography>}
                subheader={
                  <Typography variant="caption" color="text.secondary">
                    By quantity sold.
                  </Typography>
                }
              />
              <CardContent sx={{ pt: 0 }}>
                {topItemsData.length === 0 ? (
                  <Box sx={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <Typography variant="caption" color="text.secondary">
                      No items sold.
                    </Typography>
                  </Box>
                ) : (
                  <BarChart
                    layout="horizontal"
                    yAxis={[{ scaleType: 'band', data: topItemsData.map((d) => d.name) }]}
                    series={[
                      {
                        data: topItemsData.map((d) => d.count),
                        label: 'Count',
                        color: theme.palette.primary.main,
                      },
                    ]}
                    height={Math.max(220, topItemsData.length * 48 + 16)}
                    margin={{ left: 90, right: 20, top: 10, bottom: 25 }}
                  />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader
                title={<Typography variant="subtitle2" fontWeight={600}>Invoice Status</Typography>}
                subheader={
                  <Typography variant="caption" color="text.secondary">
                    Collection overview.
                  </Typography>
                }
              />
              <CardContent sx={{ pt: 0 }}>
                <PieChart
                  series={[
                    {
                      data: statusPieData,
                      innerRadius: 45,
                      outerRadius: 70,
                      paddingAngle: 2,
                      valueFormatter: (item) => currencyFormatter(item.value),
                    },
                  ]}
                  height={200}
                />
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  );
}
