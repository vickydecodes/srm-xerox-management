import { useState } from 'react';
import {
  Avatar,
  Box,
  Button,
  Card,
  CardContent,
  CardHeader,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  IconButton,
  Link,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import MailOutlineOutlinedIcon from '@mui/icons-material/MailOutlineOutlined';
import PhoneOutlinedIcon from '@mui/icons-material/PhoneOutlined';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import TagIcon from '@mui/icons-material/Tag';
import ShieldOutlinedIcon from '@mui/icons-material/ShieldOutlined';
import CalendarTodayOutlinedIcon from '@mui/icons-material/CalendarTodayOutlined';
import ContentCopyOutlinedIcon from '@mui/icons-material/ContentCopyOutlined';
import CheckIcon from '@mui/icons-material/Check';
import VpnKeyOutlinedIcon from '@mui/icons-material/VpnKeyOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import ShoppingCartOutlinedIcon from '@mui/icons-material/ShoppingCartOutlined';
import { useAuth } from '@/core/contexts/auth.context';
import { useNavigate } from 'react-router-dom';
import { notify as toast } from '@/core/contexts/toast.context';

export default function Profile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [copied, setCopied] = useState(false);

  if (!user) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: 256 }}>
        <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
          <CircularProgress />
          <Typography variant="body2" color="text.secondary" fontWeight={500}>
            Loading profile...
          </Typography>
        </Stack>
      </Box>
    );
  }

  const handleCopyLoginId = () => {
    if (!user?.login_id) return;
    navigator.clipboard.writeText(user.login_id);
    setCopied(true);
    toast.success('Login ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const getRoleLabel = (role) => {
    const map = {
      super_admin: 'Super Admin',
      branch_admin: 'Branch Admin',
      manager: 'Manager',
      department_admin: 'Department Admin',
      shop_admin: 'Shop Admin',
      staff: 'Staff Member',
    };
    return map[role] || role;
  };

  const getAvatarInitials = () => {
    if (!user.name) return 'U';
    const parts = user.name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return user.name.charAt(0).toUpperCase();
  };

  const formattedDate = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'N/A';

  const isDeptAdmin = user.role === 'department_admin';
  const isBranchAdminOrManager = user.role === 'branch_admin' || user.role === 'manager';

  const showBranch = isBranchAdminOrManager || isDeptAdmin;
  const showDepartment = isDeptAdmin;
  const showShop = user.role === 'shop_admin';

  const branchName =
    user.branch?.name ||
    (typeof user.branch === 'string' ? user.branch : null) ||
    user.department?.branch?.name ||
    user.department?.branchObj?.name ||
    'Main Headquarters (Global)';

  const departmentName =
    user.department?.name ||
    (typeof user.department === 'string' ? user.department : null) ||
    'Not assigned';

  const shopName =
    user.shop?.name ||
    (typeof user.shop === 'string' ? user.shop : null) ||
    'Not assigned';

  return (
    <Box sx={{ maxWidth: 1024, mx: 'auto', px: 2, py: 4 }}>
      <Stack spacing={3}>
        <Card>
          <CardContent sx={{ py: 4, textAlign: 'center' }}>
            <Stack spacing={1.5} sx={{ alignItems: 'center' }}>
              <Avatar
                sx={{
                  width: 96,
                  height: 96,
                  bgcolor: 'primary.main',
                  fontSize: '2rem',
                  fontWeight: 700,
                }}
              >
                {getAvatarInitials()}
              </Avatar>

              <Stack
                direction="row"
                spacing={1}
                sx={{ alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center' }}
              >
                <Typography variant="h5" fontWeight={700}>
                  {user.name}
                </Typography>
                <Chip size="small" label={getRoleLabel(user.role)} />
              </Stack>

              <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center', color: 'text.secondary' }}>
                <MailOutlineOutlinedIcon fontSize="small" />
                <Tooltip title={user.email || ''}>
                  <Typography variant="body2" noWrap sx={{ maxWidth: 260 }}>
                    {user.email}
                  </Typography>
                </Tooltip>
              </Stack>
            </Stack>
          </CardContent>
        </Card>

        <Grid container spacing={3}>
          <Grid size={{ xs: 12, lg: 8 }}>
            <Card>
              <CardHeader
                title={
                  <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                    <PersonOutlineOutlinedIcon color="primary" fontSize="small" />
                    <Typography variant="h6">Profile details</Typography>
                  </Stack>
                }
                subheader="Your account information"
              />

              <CardContent>
                <Stack spacing={2}>
                  <Grid container spacing={2}>
                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoRow
                        icon={<TagIcon fontSize="small" />}
                        label="Login ID"
                        value={
                          <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
                            <Tooltip title={user.login_id || ''}>
                              <Typography variant="body2" fontWeight={600} noWrap>
                                {user.login_id || '—'}
                              </Typography>
                            </Tooltip>
                            {user.login_id && (
                              <IconButton size="small" title="Copy login ID" onClick={handleCopyLoginId}>
                                {copied ? (
                                  <CheckIcon fontSize="small" color="primary" />
                                ) : (
                                  <ContentCopyOutlinedIcon fontSize="small" />
                                )}
                              </IconButton>
                            )}
                          </Stack>
                        }
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoRow
                        icon={<ShieldOutlinedIcon fontSize="small" />}
                        label="Role"
                        value={getRoleLabel(user.role)}
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoRow
                        icon={<PhoneOutlinedIcon fontSize="small" />}
                        label="Phone"
                        value={
                          user.phone ? (
                            <Link href={`tel:${user.phone}`} underline="hover" fontWeight={600}>
                              {user.phone}
                            </Link>
                          ) : (
                            '—'
                          )
                        }
                      />
                    </Grid>

                    <Grid size={{ xs: 12, sm: 6 }}>
                      <InfoRow
                        icon={<MailOutlineOutlinedIcon fontSize="small" />}
                        label="Email"
                        value={user.email || '—'}
                      />
                    </Grid>

                    {showBranch && (
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <InfoRow
                          icon={<ApartmentOutlinedIcon fontSize="small" />}
                          label="Branch"
                          value={branchName}
                        />
                      </Grid>
                    )}

                    {showDepartment && (
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <InfoRow
                          icon={<AccountTreeOutlinedIcon fontSize="small" />}
                          label="Department"
                          value={departmentName}
                        />
                      </Grid>
                    )}

                    {showShop && (
                      <Grid size={{ xs: 12, sm: 6 }}>
                        <InfoRow
                          icon={<ShoppingCartOutlinedIcon fontSize="small" />}
                          label="Shop"
                          value={shopName}
                        />
                      </Grid>
                    )}
                  </Grid>

                  <Paper variant="outlined" sx={{ p: 2, bgcolor: 'action.hover', borderRadius: 2.5 }}>
                    <Stack direction="row" spacing={2} sx={{ alignItems: 'flex-start' }}>
                      <Box
                        sx={{
                          p: 1,
                          borderRadius: 2,
                          bgcolor: 'primary.main',
                          color: 'primary.contrastText',
                          display: 'flex',
                        }}
                      >
                        <LocationOnOutlinedIcon fontSize="small" />
                      </Box>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant="caption"
                          color="text.secondary"
                          fontWeight={700}
                          sx={{ letterSpacing: 1, textTransform: 'uppercase' }}
                        >
                          Address
                        </Typography>
                        <Tooltip title={user.address || ''}>
                          <Typography variant="body2" fontWeight={500} sx={{ mt: 0.5 }}>
                            {user.address || 'No address provided'}
                          </Typography>
                        </Tooltip>
                      </Box>
                    </Stack>
                  </Paper>
                </Stack>
              </CardContent>
            </Card>
          </Grid>

          <Grid size={{ xs: 12, lg: 4 }}>
            <Stack spacing={3}>
              <Card>
                <CardHeader
                  title={
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <CalendarTodayOutlinedIcon color="primary" fontSize="small" />
                      <Typography variant="subtitle1" fontWeight={600}>
                        Account
                      </Typography>
                    </Stack>
                  }
                />
                <CardContent>
                  <Stack spacing={2}>
                    <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center' }}>
                      <Typography variant="body2" color="text.secondary">
                        Status
                      </Typography>
                      <Chip
                        size="small"
                        color={user.active !== false ? 'success' : 'default'}
                        label={user.active !== false ? 'Active' : 'Inactive'}
                        variant="outlined"
                      />
                    </Stack>

                    <Divider />

                    <Box>
                      <Typography
                        variant="caption"
                        color="text.secondary"
                        fontWeight={600}
                        sx={{ textTransform: 'uppercase', letterSpacing: 0.8 }}
                      >
                        Member since
                      </Typography>
                      <Typography variant="body2" fontWeight={600} sx={{ mt: 0.5 }}>
                        {formattedDate}
                      </Typography>
                    </Box>
                  </Stack>
                </CardContent>
              </Card>

              <Card>
                <CardHeader
                  title={
                    <Stack direction="row" spacing={1} sx={{ alignItems: 'center' }}>
                      <VpnKeyOutlinedIcon color="primary" fontSize="small" />
                      <Typography variant="subtitle1" fontWeight={600}>
                        Security
                      </Typography>
                    </Stack>
                  }
                />
                <CardContent>
                  <Button
                    variant="outlined"
                    fullWidth
                    startIcon={<VpnKeyOutlinedIcon fontSize="small" />}
                    onClick={() => navigate(`/${user.role}/changepassword`)}
                  >
                    Change password
                  </Button>
                </CardContent>
              </Card>
            </Stack>
          </Grid>
        </Grid>
      </Stack>
    </Box>
  );
}

function InfoRow({ icon, label, value }) {
  const text =
    typeof value === 'string' || typeof value === 'number' ? String(value) : null;

  return (
    <Paper variant="outlined" sx={{ p: 1.75, bgcolor: 'action.hover', borderRadius: 2.5 }}>
      <Stack direction="row" spacing={1.5} sx={{ alignItems: 'center' }}>
        <Box
          sx={{
            p: 1,
            borderRadius: 2,
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            display: 'flex',
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography
            variant="caption"
            color="text.secondary"
            fontWeight={700}
            sx={{ letterSpacing: 1, textTransform: 'uppercase', display: 'block' }}
          >
            {label}
          </Typography>
          {text ? (
            <Tooltip title={text}>
              <Typography variant="body2" fontWeight={600} noWrap sx={{ mt: 0.25 }}>
                {text}
              </Typography>
            </Tooltip>
          ) : (
            <Box sx={{ mt: 0.25 }}>{value}</Box>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}
