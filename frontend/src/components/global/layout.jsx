'use client';

import { useEffect, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import AppBar from '@mui/material/AppBar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import { CommandMenu } from './globalcommand';
import { useUI } from '@/core/contexts/ui.context';
import { camelToTitle } from '@/core/utils/helper.utils';

const DRAWER_WIDTH = 260;
const DRAWER_COLLAPSED = 72;

/* ---------- Live date & time ---------- */
const timeFormatter = new Intl.DateTimeFormat('en-IN', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: true,
});

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

function LiveClock() {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <Box sx={{ textAlign: 'right', lineHeight: 1.2 }}>
      <Typography
        variant="h6"
        component="div"
        sx={{ fontWeight: 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
      >
        {timeFormatter.format(now).toUpperCase()}
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
        {dateFormatter.format(now)}
      </Typography>
    </Box>
  );
}

export default function Layout({ routes = [], logoutComponent }) {
  const {
    setCommandOpen,
    role,
    sidebarOpen,
    setOpenLogout,
    setSidebarOpen,
    commandOpen,
    commands,
  } = useUI();

  const location = useLocation();
  const [desktopHovered, setDesktopHovered] = useState(false);

  const currentRoute = routes.find((r) => location.pathname === r.path) || null;
  const visibleRoutes = routes.filter((route) => !route.hidden);
  const desktopExpanded = desktopHovered;
  const desktopWidth = desktopExpanded ? DRAWER_WIDTH : DRAWER_COLLAPSED;

  useEffect(() => {
    setSidebarOpen(false);
  }, [location.pathname, setSidebarOpen]);

  const renderNavItems = (expanded, onItemClick) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      {/* Logo */}
      <Box
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: expanded ? 'flex-start' : 'center',
          gap: 1.5,
          px: expanded ? 2 : 1,
          py: 2,
          minHeight: 72,
        }}
      >
        <Box
          component="img"
          src="/final_logo.png"
          alt="Logo"
          sx={{ width: 40, height: 40, objectFit: 'contain', flexShrink: 0 }}
        />
        {expanded && (
          <Typography
            variant="subtitle1"
            sx={{ fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {role ? `${camelToTitle(role)} Menu` : 'Portal Menu'}
          </Typography>
        )}
      </Box>

      <Divider />

      {/* Nav Links */}
      <List sx={{ flex: 1, px: 1, py: 1.5, overflowY: 'auto', overflowX: 'hidden' }}>
        {visibleRoutes.map((route) => {
          const isActive =
            location.pathname === route.path ||
            (route.path !== '/' && location.pathname.startsWith(`${route.path}/`));

          const button = (
            <ListItemButton
              component={Link}
              to={route.path}
              selected={isActive}
              onClick={onItemClick}
              sx={{
                minHeight: 44,
                borderRadius: 1.5,
                justifyContent: expanded ? 'flex-start' : 'center',
                px: expanded ? 1.5 : 0,
                mb: 0.5,
                textDecoration: 'none',
                color: isActive ? 'primary.main' : 'text.primary',
                '&:hover': { textDecoration: 'none' },
                '&.Mui-selected': {
                  bgcolor: 'action.selected',
                  color: 'primary.main',
                  '& .MuiListItemIcon-root': { color: 'primary.main' },
                },
              }}
            >
              <ListItemIcon
                sx={{
                  minWidth: 0,
                  mr: expanded ? 1.5 : 0,
                  justifyContent: 'center',
                  color: isActive ? 'primary.main' : 'text.secondary',
                }}
              >
                {route.icon}
              </ListItemIcon>
              {expanded && (
                <ListItemText
                  primary={route.label}
                  slotProps={{
                    primary: {
                      sx: {
                        fontSize: '0.875rem',
                        fontWeight: isActive ? 600 : 500,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      },
                    },
                  }}
                />
              )}
            </ListItemButton>
          );

          return (
            <ListItem key={route.path} disablePadding sx={{ display: 'block' }}>
              {expanded ? (
                button
              ) : (
                <Tooltip title={route.label} placement="right" arrow>
                  {button}
                </Tooltip>
              )}
            </ListItem>
          );
        })}
      </List>

      {/* Logout */}
      {logoutComponent && (
        <>
          <Divider />
          <List sx={{ px: 1, py: 1 }}>
            <ListItem disablePadding sx={{ display: 'block' }}>
              {(() => {
                const logoutBtn = (
                  <ListItemButton
                    onClick={(e) => {
                      e.preventDefault();
                      setSidebarOpen(false);
                      setOpenLogout(true);
                    }}
                    sx={{
                      minHeight: 44,
                      borderRadius: 1.5,
                      justifyContent: expanded ? 'flex-start' : 'center',
                      px: expanded ? 1.5 : 0,
                      color: 'text.secondary',
                      '&:hover': {
                        color: 'error.main',
                        '& .MuiListItemIcon-root': { color: 'error.main' },
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: 0,
                        mr: expanded ? 1.5 : 0,
                        justifyContent: 'center',
                        color: 'inherit',
                      }}
                    >
                      {logoutComponent.icon}
                    </ListItemIcon>
                    {expanded && (
                      <ListItemText
                        primary={logoutComponent.label || 'Logout'}
                        slotProps={{
                          primary: { sx: { fontSize: '0.875rem', fontWeight: 500 } },
                        }}
                      />
                    )}
                  </ListItemButton>
                );

                return expanded ? (
                  logoutBtn
                ) : (
                  <Tooltip title={logoutComponent.label || 'Logout'} placement="right" arrow>
                    {logoutBtn}
                  </Tooltip>
                );
              })()}
            </ListItem>
          </List>
        </>
      )}
    </Box>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        height: '100vh',
        width: '100%',
        overflow: 'hidden',
        bgcolor: 'background.default',
      }}
    >
      {/* Mobile Top Bar */}
      <AppBar
        position="static"
        color="default"
        elevation={0}
        sx={{
          display: { xs: 'block', md: 'none' },
          borderBottom: '1px solid',
          borderColor: 'divider',
          bgcolor: 'background.paper',
        }}
      >
        <Toolbar sx={{ justifyContent: 'space-between', minHeight: 56 }}>
          <Typography variant="subtitle1" color="primary" sx={{ fontWeight: 600 }}>
            {role ? `SRM ${camelToTitle(role)} Portal` : 'SRM Xerox Portal'}
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <IconButton
              aria-label="Open command menu"
              onClick={() => setCommandOpen((prev) => !prev)}
            >
              <SearchIcon />
            </IconButton>
            <IconButton
              aria-label="Toggle navigation menu"
              onClick={() => setSidebarOpen((prev) => !prev)}
            >
              <MenuIcon />
            </IconButton>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Mobile Temporary Drawer */}
      <Drawer
        variant="temporary"
        anchor="left"
        open={Boolean(sidebarOpen)}
        onClose={() => setSidebarOpen(false)}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': { width: DRAWER_WIDTH, boxSizing: 'border-box' },
        }}
      >
        <Box sx={{ display: 'flex', justifyContent: 'flex-end', p: 1, pb: 0 }}>
          <IconButton aria-label="Close navigation menu" onClick={() => setSidebarOpen(false)}>
            <CloseIcon />
          </IconButton>
        </Box>
        {renderNavItems(true, () => setSidebarOpen(false))}
      </Drawer>

      {/* Desktop Permanent Collapsible Drawer */}
      <Drawer
        variant="permanent"
        onMouseEnter={() => setDesktopHovered(true)}
        onMouseLeave={() => setDesktopHovered(false)}
        sx={(theme) => ({
          display: { xs: 'none', md: 'block' },
          width: desktopWidth,
          flexShrink: 0,
          whiteSpace: 'nowrap',
          transition: theme.transitions.create('width', {
            easing: theme.transitions.easing.sharp,
            duration: desktopExpanded
              ? theme.transitions.duration.enteringScreen
              : theme.transitions.duration.leavingScreen,
          }),
          '& .MuiDrawer-paper': {
            position: 'relative',
            height: '100vh',
            width: desktopWidth,
            overflowX: 'hidden',
            boxSizing: 'border-box',
            borderRight: '1px solid',
            borderColor: 'divider',
            transition: theme.transitions.create('width', {
              easing: theme.transitions.easing.sharp,
              duration: desktopExpanded
                ? theme.transitions.duration.enteringScreen
                : theme.transitions.duration.leavingScreen,
            }),
          },
        })}
      >
        {renderNavItems(desktopExpanded)}
      </Drawer>

      {/* Command Palette */}
      <CommandMenu
        open={commandOpen}
        setOpen={setCommandOpen}
        commands={commands && commands.length > 0 ? commands : routes}
        role={role}
      />

      {/* Main Content */}
      <Box
        component="main"
        sx={{
          flex: 1,
          minWidth: 0,
          height: { xs: 'calc(100vh - 56px)', md: '100vh' },
          overflowY: 'auto',
          overflowX: 'hidden',
          p: currentRoute?.title ? { xs: 2, md: 3 } : 0,
          bgcolor: 'background.default',
        }}
      >
        {currentRoute?.title && currentRoute?.description && (
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 3,
              mb: 3,
              pb: 2.5,
              borderBottom: '1px solid',
              borderColor: 'divider',
            }}
          >
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flex: 1, minWidth: 0 }}>
              <Box
                component="img"
                src="/final_logo.svg"
                alt="Repro POS Billing & Inventory Portal"
                sx={{ height: { xs: 48, md: 56 }, width: 'auto', objectFit: 'contain', flexShrink: 0 }}
              />
              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 1 }}>
                  <Typography
                    variant="h5"
                    component="span"
                    color="text.secondary"
                    sx={{ fontWeight: 700, letterSpacing: '-0.02em' }}
                  >
                    Repro POS Billing &amp; Inventory Portal
                  </Typography>
                  <Typography variant="h5" component="span" color="text.disabled">
                    /
                  </Typography>
                  <Typography
                    variant="h5"
                    component="h1"
                    sx={{ fontWeight: 600, letterSpacing: '-0.02em' }}
                  >
                    {currentRoute.title}
                  </Typography>
                </Box>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {currentRoute.description}
                </Typography>
              </Box>
            </Box>

            <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexShrink: 0 }}>
              <LiveClock />
              <Tooltip title="Search commands (Ctrl+K)">
                <IconButton
                  onClick={() => setCommandOpen((prev) => !prev)}
                  aria-label="Open command menu"
                  sx={{
                    display: { xs: 'none', lg: 'inline-flex' },
                    border: '1px solid',
                    borderColor: 'divider',
                    bgcolor: 'background.paper',
                    borderRadius: 1.5,
                  }}
                >
                  <SearchIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Box>
          </Box>
        )}

        <Box sx={{ minWidth: 0 }}>
          <Outlet />
        </Box>
      </Box>
    </Box>
  );
}

export const Logo = ({ role }) => (
  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
    <Box
      component="img"
      src="/final_logo.png"
      alt="Logo"
      sx={{ width: 40, height: 40, objectFit: 'contain', flexShrink: 0 }}
    />
    <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
      {camelToTitle(role)} Menu
    </Typography>
  </Box>
);

export const LogoIcon = () => (
  <Box
    component={Link}
    to="#"
    sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', py: 0.5 }}
  >
    <Box
      component="img"
      src="/final_logo.png"
      alt="Logo"
      sx={{ width: 40, height: 40, objectFit: 'contain', flexShrink: 0 }}
    />
  </Box>
);
