import { useEffect, useState } from 'react';
import { useAuth } from '@/core/contexts/auth.context';
import { useApi } from '@/core/contexts/api.context';
import { Box, Button, ButtonGroup, CircularProgress, Divider, Stack, Typography } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { MuiDateRangePicker } from '@/components/common/MuiDateRangePicker';

import SaDashboard from './sa.dashboard';
import BaDashboard from './ba.dashboard';
import DaDashboard from './da.dashboard';
import ShopDashboard from './shop.dashboard';
import StaffDashboard from './staff.dashboard';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { dashboard } = useApi();
  const [variant, setVariant] = useState(null);
  const [dateRange, setDateRange] = useState({
    from: undefined,
    to: undefined,
  });

  const fetchDashboard = () => {
    if (dashboard && user?.role) {
      const payload = variant ? { ...dateRange, variant } : dateRange;
      dashboard.fetch(user.role, payload);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [user?.role, variant, dateRange]);

  const handleVariantChange = (selectedVariant) => {
    if (variant === selectedVariant) {
      setVariant(null);
    } else {
      setVariant(selectedVariant);
      setDateRange({ from: undefined, to: undefined });
    }
  };

  const handleDateRangeChange = (range) => {
    setDateRange(range);
    if (range?.from || range?.to) {
      setVariant(null);
    }
  };

  const data = dashboard?.data;
  const loading = dashboard?.loading;

  const getRoleLabel = (role) => {
    switch (role) {
      case 'super_admin':
        return 'Super Admin';
      case 'branch_admin':
        return 'Branch Admin';
      case 'manager':
        return 'Manager';
      case 'department_admin':
        return 'Department Admin';
      case 'shop_admin':
        return 'Shop Admin';
      case 'staff':
        return 'Staff Member';
      default:
        return role;
    }
  };

  const renderRoleDashboard = () => {
    const props = { data, refreshData: fetchDashboard };
    switch (user.role) {
      case 'super_admin':
        return <SaDashboard {...props} />;
      case 'branch_admin':
      case 'manager':
        return <BaDashboard {...props} />;
      case 'department_admin':
        return <DaDashboard {...props} />;
      case 'shop_admin':
        return <ShopDashboard {...props} />;
      case 'staff':
        return <StaffDashboard {...props} />;
      default:
        return (
          <Typography variant="body2" color="text.secondary">
            No dashboard view defined for this role.
          </Typography>
        );
    }
  };

  if (loading) {
    return (
      <Stack spacing={2} sx={{ alignItems: 'center', justifyContent: 'center', height: 384 }}>
        <CircularProgress size={44} />
        <Typography variant="body2" color="text.secondary" fontWeight={600}>
          Assembling dashboard data...
        </Typography>
      </Stack>
    );
  }

  return (
    <Stack spacing={3}>
      <Box>
        <Stack
          direction={{ xs: 'column', xl: 'row' }}
          spacing={2}
          sx={{
            alignItems: { xs: 'flex-start', xl: 'center' },
            justifyContent: 'space-between',
            pb: 2,
          }}
        >
          <Box>
            <Typography variant="h6" fontWeight={600}>
              Hello, {user.role === 'super_admin' ? 'Chairman' : user.name}
            </Typography>
            <Typography variant="body2" color="text.secondary">
              {getRoleLabel(user.role)} Dashboard
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.5} useFlexGap sx={{ flexWrap: 'wrap', alignItems: 'center' }}>
            <ButtonGroup size="small" variant="outlined">
              <Button
                variant={variant === 'daily' ? 'contained' : 'outlined'}
                onClick={() => handleVariantChange('daily')}
              >
                Daily
              </Button>
              <Button
                variant={variant === 'weekly' ? 'contained' : 'outlined'}
                onClick={() => handleVariantChange('weekly')}
              >
                Weekly
              </Button>
              <Button
                variant={variant === 'monthly' ? 'contained' : 'outlined'}
                onClick={() => handleVariantChange('monthly')}
              >
                Monthly
              </Button>
            </ButtonGroup>

            <MuiDateRangePicker date={dateRange} setDate={handleDateRangeChange} />

            {user.role === 'shop_admin' && (
              <Button
                variant="contained"
                size="small"
                onClick={() => navigate(`/${user.role}/bill-creation`)}
              >
                New Invoice
              </Button>
            )}
          </Stack>
        </Stack>
        <Divider />
      </Box>

      {renderRoleDashboard()}
    </Stack>
  );
}
