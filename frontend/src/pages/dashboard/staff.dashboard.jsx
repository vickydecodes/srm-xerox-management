import {
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  Grid,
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
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import { useNavigate } from 'react-router-dom';
import LowStockAlert from './low-stock-alert';
import { chartColors } from '@/theme/theme';

const statusColorMap = {
  PAID: 'success',
  UNPAID: 'warning',
  CANCELLED: 'error',
};

export default function StaffDashboard({ data }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const stats = data?.stats || {};
  const recentBills = data?.recentBills || [];
  const monthlyRevenue = data?.monthlyRevenue || [];
  const paymentMethods = data?.paymentMethods || [];
  const topItems = data?.topItems || [];

  const currencyFormatter = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const kpisMain = [
    {
      title: 'My Total Revenue',
      value: currencyFormatter(stats.totalRevenue || 0),
      description: 'Revenue from paid transactions',
      icon: <MonetizationOnOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Total Bills Billed',
      value: stats.totalBills || 0,
      description: 'Invoices processed by you in the selected range',
      icon: <ReceiptLongOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Paid Invoices',
      value: stats.totalPaidBills || 0,
      description: 'Invoices marked as paid in the selected range',
      icon: <AssignmentOutlinedIcon fontSize="small" color="success" />,
    },
  ];

  const quickActions = [
    {
      title: 'Products',
      icon: <Inventory2OutlinedIcon fontSize="small" />,
      path: '/staff/product',
    },
    {
      title: 'Services',
      icon: <AssignmentOutlinedIcon fontSize="small" />,
      path: '/staff/services',
    },
    {
      title: 'View Bills',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      path: '/staff/bill',
    },
    {
      title: 'View Orders',
      icon: <AssignmentOutlinedIcon fontSize="small" />,
      path: '/staff/order',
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

  const paymentPieData =
    paymentMethods.length > 0
      ? paymentMethods.map((m, idx) => ({
          id: m.method || idx,
          value: Number(m.amount) || 0,
          label: m.method || 'Unknown',
          color: chartColors.light[idx % chartColors.light.length],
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

      <Grid container spacing={3}>
        <Grid size={{ xs: 12, lg: 6 }}>
          <LowStockAlert inventoryPath="/staff/inventory" />
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardHeader
              title={
                <Typography variant="subtitle2" fontWeight={600}>
                  Recent Invoices I Generated
                </Typography>
              }
              subheader={
                <Typography variant="caption" color="text.secondary">
                  Latest checkout logs by me.
                </Typography>
              }
              sx={{ borderBottom: 1, borderColor: 'divider' }}
            />
            <TableContainer>
              <Table size="small">
                <TableHead>
                  <TableRow>
                    <TableCell>Invoice</TableCell>
                    <TableCell>Method</TableCell>
                    <TableCell>Total</TableCell>
                    <TableCell align="right">Status</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {recentBills.slice(0, 5).map((b) => (
                    <TableRow key={b._id} hover>
                      <TableCell sx={{ fontWeight: 500 }}>{b.code}</TableCell>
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
              {recentBills.length === 0 && (
                <Box sx={{ py: 4, textAlign: 'center' }}>
                  <Typography variant="body2" color="text.secondary">
                    No recent invoices logged.
                  </Typography>
                </Box>
              )}
            </TableContainer>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardHeader
              title={
                <Typography variant="subtitle2" fontWeight={600}>
                  My Collection Trajectory
                </Typography>
              }
              subheader={
                <Typography variant="caption" color="text.secondary">
                  My individual sales performance.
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
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardHeader
              title={<Typography variant="subtitle2" fontWeight={600}>Top Items</Typography>}
              subheader={
                <Typography variant="caption" color="text.secondary">
                  Your best-selling items by quantity.
                </Typography>
              }
            />
            <CardContent sx={{ pt: 0 }}>
              {topItemsData.length === 0 ? (
                <Box sx={{ height: 240, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
                      label: 'Quantity sold',
                      color: theme.palette.primary.main,
                    },
                  ]}
                  height={Math.max(240, topItemsData.length * 48 + 16)}
                  margin={{ left: 95, right: 20, top: 10, bottom: 25 }}
                />
              )}
            </CardContent>
          </Card>
        </Grid>

        <Grid size={{ xs: 12, lg: 6 }}>
          <Card>
            <CardHeader
              title={
                <Typography variant="subtitle2" fontWeight={600}>
                  My Payment Methods
                </Typography>
              }
              subheader={
                <Typography variant="caption" color="text.secondary">
                  Paid invoice value by payment method.
                </Typography>
              }
            />
            <CardContent sx={{ pt: 0 }}>
              <PieChart
                series={[
                  {
                    data: paymentPieData,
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
        </Grid>
      </Grid>
    </Stack>
  );
}
