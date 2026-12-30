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
import { LineChart, BarChart } from '@mui/x-charts';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import MonetizationOnOutlinedIcon from '@mui/icons-material/MonetizationOnOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import { useNavigate } from 'react-router-dom';
import LowStockAlert from './low-stock-alert';

const statusColorMap = {
  PAID: 'success',
  UNPAID: 'warning',
  CANCELLED: 'error',
};

export default function ShopAdminDashboard({ data }) {
  const navigate = useNavigate();
  const theme = useTheme();
  const stats = data?.stats || {};
  const recentBills = data?.recentBills || [];
  const topItems = data?.topItems || [];
  const monthlyRevenue = data?.monthlyRevenue || [];

  const currencyFormatter = (val) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val || 0);

  const kpisMain = [
    {
      title: 'Shop Revenue',
      value: currencyFormatter(stats.totalRevenue || 0),
      description: 'Revenue from paid invoices in the selected range',
      icon: <MonetizationOnOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Invoices Logged',
      value: stats.totalBills || 0,
      description: 'Invoices in the selected range',
      icon: <ReceiptLongOutlinedIcon fontSize="small" color="action" />,
    },
    {
      title: 'Print Queue',
      value: stats.pendingOrders || 0,
      description: 'Active print requisitions',
      icon: <AssignmentOutlinedIcon fontSize="small" color="info" />,
    },
  ];

  const kpisMinor = [
    {
      title: 'Active Staff',
      value: stats.staff || 0,
      icon: <GroupOutlinedIcon fontSize="small" />,
    },
  ];

  const quickActions = [
    {
      title: 'New Invoice',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      path: '/shop_admin/bill-creation',
    },
    {
      title: 'View Bills',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      path: '/shop_admin/bill',
    },
    {
      title: 'View Orders',
      icon: <AssignmentOutlinedIcon fontSize="small" />,
      path: '/shop_admin/order',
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
        <Grid size={{ xs: 12, lg: 8 }}>
          <Stack spacing={3}>
            <Card>
              <CardHeader
                title={<Typography variant="subtitle2" fontWeight={600}>Shop Revenue Trajectory</Typography>}
                subheader={
                  <Typography variant="caption" color="text.secondary">
                    Local sales performance over the last 6 months.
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

            <LowStockAlert inventoryPath="/shop_admin/inventory" />

            <Card>
              <CardHeader
                title={<Typography variant="subtitle2" fontWeight={600}>Shop Activity</Typography>}
                subheader={
                  <Typography variant="caption" color="text.secondary">
                    Latest invoices generated by your staff.
                  </Typography>
                }
                sx={{ borderBottom: 1, borderColor: 'divider' }}
              />
              <TableContainer>
                <Table size="small">
                  <TableHead>
                    <TableRow>
                      <TableCell>Invoice</TableCell>
                      <TableCell>Cashier</TableCell>
                      <TableCell>Method</TableCell>
                      <TableCell>Total</TableCell>
                      <TableCell align="right">Status</TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {recentBills.slice(0, 5).map((b) => (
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
                {recentBills.length === 0 && (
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
          <Stack spacing={3}>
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
                    By quantity sold at this shop.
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
                        label: 'Count',
                        color: theme.palette.primary.main,
                      },
                    ]}
                    height={Math.max(240, topItemsData.length * 48 + 16)}
                    margin={{ left: 90, right: 20, top: 10, bottom: 25 }}
                  />
                )}
              </CardContent>
            </Card>
          </Stack>
        </Grid>
      </Grid>
    </Stack>
  );
}
