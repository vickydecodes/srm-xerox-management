import { Box, Button, Card, CardContent, Chip, Divider, Stack, Typography } from '@mui/material';
import GppMaybeIcon from '@mui/icons-material/GppMaybe';
import { Link } from 'react-router-dom';
import unserviceableImg from '/final_logo.svg';
import { useAuth } from '@/core/contexts/auth.context';

const roleConfig = {
  super_admin: {
    label: 'Page Not Found',
    message: 'This page doesn’t exist in the super admin workspace.',
    redirect: '/super_admin/',
    cta: 'Go to Admin Dashboard',
  },
  department_admin: {
    label: 'Page Not Found',
    message: 'This page isn’t part of your admin workspace.',
    redirect: '/junior_admin/',
    cta: 'Go to Dashboard',
  },
  branch_admin: {
    label: 'Page Not Found',
    message: 'This page isn’t available within the teaching panel.',
    redirect: '/teacher/',
    cta: 'Go to Teaching Panel',
  },
  manager: {
    label: 'Page Not Found',
    message: 'This page isn’t available within the manager panel.',
    redirect: '/manager/',
    cta: 'Go to Dashboard',
  },
  shop_admin: {
    label: 'Page Not Found',
    message: 'This page doesn’t exist in your student area.',
    redirect: '/student/',
    cta: 'Go to My Classes',
  },
  staff: {
    label: 'Page Not Found',
    message: 'This page doesn’t exist in your student area.',
    redirect: '/student/',
    cta: 'Go to My Classes',
  },
};

export default function InsiderNotFound() {
  const { user } = useAuth();
  const role = user?.role || 'student';
  const config = roleConfig[role] || {
    label: 'Page Not Found',
    message: 'This page doesn’t exist in your workspace.',
    redirect: '/',
    cta: 'Go Home',
  };

  return (
    <Box
      sx={{
        display: 'flex',
        minHeight: '100vh',
        width: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
      }}
    >
      <Card elevation={3} sx={{ width: '100%', maxWidth: 960, textAlign: 'center' }}>
        <CardContent sx={{ py: 6, px: { xs: 3, sm: 6 } }}>
          <Stack spacing={3} alignItems="center">
            <Chip
              icon={<GppMaybeIcon fontSize="small" />}
              label={config.label}
              color="error"
              variant="outlined"
              size="small"
            />

            <Box
              component="img"
              src={unserviceableImg}
              alt="Restricted access"
              sx={{ width: 240, maxWidth: '100%', height: 'auto' }}
            />

            <Typography variant="h1" sx={{ fontSize: '3rem', fontWeight: 700 }}>
              404
            </Typography>

            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 520 }}>
              {config.message}
            </Typography>

            <Divider sx={{ width: 96 }} />

            <Typography variant="caption" color="text.secondary">
              Nothing is broken. You can continue safely from your dashboard.
            </Typography>

            <Button
              component={Link}
              to={config.redirect}
              variant="contained"
              size="large"
              sx={{ width: '100%', maxWidth: 420, mt: 1 }}
            >
              {config.cta}
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
