import { useEffect, useState } from 'react';
import {
    AppBar,
    Box,
    Divider,
    Drawer,
    IconButton,
    List,
    ListItemButton,
    ListItemIcon,
    ListItemText,
    Stack,
    Toolbar,
    Tooltip,
    Typography,
    useMediaQuery,
    useTheme,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { CommandMenu } from './globalcommand';
import { useUI } from '@/core/contexts/ui.context';
import { camelToTitle } from '@/core/utils/helper.utils';

const DRAWER_WIDTH = 280;
const DRAWER_COLLAPSED_WIDTH = 72;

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
        <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', textAlign: 'right', lineHeight: 1.2 }}>
            <Typography
                sx={{
                    fontSize: { xs: '1.125rem', md: '1.5rem' },
                    fontWeight: 600,
                    fontVariantNumeric: 'tabular-nums',
                    color: 'text.primary',
                }}
            >
                {timeFormatter.format(now).toUpperCase()}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {dateFormatter.format(now)}
            </Typography>
        </Box>
    );
}

function SidebarItem({ link, open, active, onClick, isDanger = false }) {
    const button = (
        <ListItemButton
            component={onClick ? 'button' : Link}
            to={onClick ? undefined : link.path}
            onClick={onClick}
            selected={active}
            sx={{
                minHeight: 44,
                justifyContent: open ? 'initial' : 'center',
                px: 2,
                borderRadius: 2,
                mx: 1,
                mb: 0.5,
                color: isDanger ? 'text.primary' : active ? 'primary.main' : 'text.primary',
                '&:hover': isDanger
                    ? { color: 'error.main', bgcolor: 'action.hover' }
                    : { bgcolor: 'action.hover' },
            }}
        >
            <ListItemIcon
                sx={{
                    minWidth: 0,
                    mr: open ? 2 : 'auto',
                    justifyContent: 'center',
                    color: 'inherit',
                }}
            >
                {link.icon}
            </ListItemIcon>
            {open && (
                <ListItemText
                    primary={link.label}
                    slotProps={{
                        primary: {
                            fontSize: '0.875rem',
                            fontWeight: active ? 600 : 500,
                            noWrap: true,
                        },
                    }}
                />
            )}
        </ListItemButton>
    );

    if (!open && link.label) {
        return (
            <Tooltip title={link.label} placement="right">
                {button}
            </Tooltip>
        );
    }

    return button;
}

export default function Layout({ routes, logoutComponent }) {
    const {
        setCommandOpen,
        role,
        sidebarOpen,
        setOpenLogout,
        setSidebarOpen,
        commandOpen,
        commands,
    } = useUI();

    const theme = useTheme();
    const isDesktop = useMediaQuery(theme.breakpoints.up('md'));
    const location = useLocation();

    const currentRoute = routes.find((r) => location.pathname === r.path) || null;

    useEffect(() => {
        setSidebarOpen(false);
    }, [location.pathname, setSidebarOpen]);

    const drawerContent = (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                height: '100%',
                overflow: 'hidden',
                pt: 2,
                pb: 1,
            }}
        >
            <Box
                sx={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: isDesktop && !sidebarOpen ? 'center' : 'space-between',
                    px: isDesktop && !sidebarOpen ? 1 : 2,
                    mb: 1.5,
                    flexShrink: 0,
                }}
            >
                {sidebarOpen ? <Logo role={role} /> : <LogoIcon />}
                {!isDesktop && (
                    <IconButton onClick={() => setSidebarOpen(false)} aria-label="Close menu">
                        <CloseIcon />
                    </IconButton>
                )}
            </Box>

            <List
                sx={{
                    flex: 1,
                    pt: 0.5,
                    pb: 2,
                    overflowX: 'hidden',
                    overflowY: 'auto',
                    scrollBehavior: 'smooth',
                    overscrollBehavior: 'contain',
                    scrollbarWidth: 'thin',
                    scrollbarColor: 'transparent transparent',
                    '&:hover': {
                        scrollbarColor: 'rgba(100, 116, 139, 0.35) transparent',
                    },
                    '&::-webkit-scrollbar': {
                        width: 5,
                    },
                    '&::-webkit-scrollbar-track': {
                        backgroundColor: 'transparent',
                    },
                    '&::-webkit-scrollbar-thumb': {
                        backgroundColor: 'transparent',
                        borderRadius: 999,
                        transition: 'background-color 0.25s ease',
                    },
                    '&:hover::-webkit-scrollbar-thumb': {
                        backgroundColor: 'rgba(100, 116, 139, 0.35)',
                    },
                    '&::-webkit-scrollbar-thumb:hover': {
                        backgroundColor: 'rgba(100, 116, 139, 0.6)',
                    },
                }}
            >
                {routes
                    .filter((route) => !route.hidden)
                    .map((route) => (
                        <SidebarItem
                            key={route.path}
                            link={route}
                            open={isDesktop ? sidebarOpen : true}
                            active={location.pathname === route.path}
                        />
                    ))}

                <SidebarItem
                    link={logoutComponent}
                    open={isDesktop ? sidebarOpen : true}
                    isDanger
                    onClick={(e) => {
                        e.preventDefault();
                        setSidebarOpen(false);
                        setOpenLogout(true);
                    }}
                />
            </List>
        </Box>
    );

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: { xs: 'column', md: 'row' },
                width: '100%',
                height: '100vh',
                overflow: 'hidden',
                bgcolor: 'background.default',
            }}
        >
            {/* Mobile Top Bar */}
            {!isDesktop && (
                <AppBar
                    position="static"
                    color="inherit"
                    elevation={0}
                    sx={{ borderBottom: 1, borderColor: 'divider' }}
                >
                    <Toolbar sx={{ justifyContent: 'space-between' }}>
                        <IconButton
                            edge="start"
                            onClick={() => setSidebarOpen(true)}
                            aria-label="Open menu"
                        >
                            <MenuIcon />
                        </IconButton>
                        <img
                            src="/final_logo.png"
                            alt="Logo"
                            style={{ height: 36, width: 'auto', objectFit: 'contain' }}
                        />
                        <IconButton
                            onClick={() => setCommandOpen((prev) => !prev)}
                            aria-label="Open command menu"
                        >
                            <SearchIcon />
                        </IconButton>
                    </Toolbar>
                </AppBar>
            )}

            {/* Desktop Collapsible Drawer */}
            {isDesktop ? (
                <Drawer
                    variant="permanent"
                    onMouseEnter={() => setSidebarOpen(true)}
                    onMouseLeave={() => setSidebarOpen(false)}
                    sx={{
                        width: sidebarOpen ? DRAWER_WIDTH : DRAWER_COLLAPSED_WIDTH,
                        flexShrink: 0,
                        transition: theme.transitions.create('width', {
                            easing: theme.transitions.easing.sharp,
                            duration: theme.transitions.duration.enteringScreen,
                        }),
                        '& .MuiDrawer-paper': {
                            width: sidebarOpen ? DRAWER_WIDTH : DRAWER_COLLAPSED_WIDTH,
                            boxSizing: 'border-box',
                            overflowX: 'hidden',
                            bgcolor: 'background.paper',
                            borderRight: 1,
                            borderColor: 'divider',
                            transition: theme.transitions.create('width', {
                                easing: theme.transitions.easing.sharp,
                                duration: theme.transitions.duration.enteringScreen,
                            }),
                        },
                    }}
                >
                    {drawerContent}
                </Drawer>
            ) : (
                <Drawer
                    variant="temporary"
                    open={sidebarOpen}
                    onClose={() => setSidebarOpen(false)}
                    ModalProps={{ keepMounted: true }}
                    sx={{
                        '& .MuiDrawer-paper': {
                            width: DRAWER_WIDTH,
                            boxSizing: 'border-box',
                            bgcolor: 'background.paper',
                        },
                    }}
                >
                    {drawerContent}
                </Drawer>
            )}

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
                    position: 'relative',
                    flex: 1,
                    width: '100%',
                    minHeight: 0,
                    overflow: 'auto',
                    bgcolor: 'background.default',
                    p: currentRoute?.title ? { xs: 2, md: 3 } : 0,
                }}
            >
                {currentRoute?.title && currentRoute?.description && (
                    <>
                        <Stack
                            direction={{ xs: 'column', sm: 'row' }}
                            spacing={3}
                            sx={{
                                alignItems: { xs: 'flex-start', sm: 'center' },
                                justifyContent: 'space-between',
                                px: { md: 1 },
                                mb: 4,
                                mt: 1,
                                pb: 3,
                            }}
                        >
                            <Stack
                                direction="row"
                                spacing={2.5}
                                sx={{ alignItems: 'center', flex: 1, minWidth: 0 }}
                            >
                                <Box
                                    component="img"
                                    src="/final_logo.svg"
                                    alt="Repro POS Billing & Inventory Portal"
                                    sx={{
                                        height: { xs: 64, md: 80 },
                                        width: 'auto',
                                        minWidth: 64,
                                        objectFit: 'contain',
                                        flexShrink: 0,
                                    }}
                                />
                                <Box sx={{ minWidth: 0, flex: 1 }}>
                                    <Stack
                                        direction="row"
                                        sx={{
                                            flexWrap: 'wrap',
                                            alignItems: 'center',
                                            columnGap: 1.5,
                                            rowGap: 0.5,
                                        }}
                                    >
                                        <Typography
                                            variant="h4"
                                            component="span"
                                            sx={{
                                                fontWeight: 700,
                                                color: 'text.secondary',
                                                fontSize: { xs: '1.25rem', md: '1.75rem' },
                                            }}
                                        >
                                            Repro POS Billing &amp; Inventory Portal
                                        </Typography>
                                        <Typography
                                            component="span"
                                            sx={{
                                                fontSize: { xs: '1.25rem', md: '1.75rem' },
                                                fontWeight: 700,
                                                color: 'divider',
                                            }}
                                        >
                                            /
                                        </Typography>
                                        <Typography
                                            variant="h1"
                                            sx={{
                                                fontSize: { xs: '1.25rem', md: '1.75rem' },
                                                fontWeight: 600,
                                                color: 'text.primary',
                                            }}
                                        >
                                            {currentRoute.title}
                                        </Typography>
                                    </Stack>
                                    <Typography
                                        variant="body1"
                                        color="text.secondary"
                                        sx={{ mt: 1, maxWidth: '56rem' }}
                                    >
                                        {currentRoute.description}
                                    </Typography>
                                </Box>
                            </Stack>

                            <Stack
                                direction="row"
                                spacing={2.5}
                                sx={{ alignItems: 'center', flexShrink: 0 }}
                            >
                                <LiveClock />
                                <Tooltip title="Search commands (Ctrl+K)">
                                    <IconButton
                                        onClick={() => setCommandOpen((prev) => !prev)}
                                        aria-label="Open command menu"
                                        sx={{
                                            display: { xs: 'none', lg: 'inline-flex' },
                                            border: 1,
                                            borderColor: 'divider',
                                            borderRadius: 2,
                                            width: 40,
                                            height: 40,
                                        }}
                                    >
                                        <SearchIcon fontSize="small" />
                                    </IconButton>
                                </Tooltip>
                            </Stack>
                        </Stack>
                        <Divider sx={{ mb: 3 }} />
                    </>
                )}

                <Box sx={{ m: { xs: 0.5, md: 3 }, overflow: 'auto' }}>
                    <Outlet />
                </Box>
            </Box>
        </Box>
    );
}

export const Logo = ({ role }) => (
    <Box
        component={Link}
        to="/"
        sx={{
            display: 'flex',
            alignItems: 'center',
            gap: 1.5,
            textDecoration: 'none',
            color: 'text.primary',
            minWidth: 0,
        }}
    >
        <Box
            component="img"
            src="/final_logo.png"
            alt="Logo"
            sx={{ height: 52, width: 52, flexShrink: 0, objectFit: 'contain' }}
        />
        <Typography variant="subtitle1" fontWeight={600} noWrap>
            {camelToTitle(role)} Menu
        </Typography>
    </Box>
);

export const LogoIcon = () => (
    <Box
        component={Link}
        to="#"
        sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            py: 0.5,
        }}
    >
        <Box
            component="img"
            src="/final_logo.png"
            alt="Logo"
            sx={{ height: 44, width: 44, flexShrink: 0, objectFit: 'contain' }}
        />
    </Box>
);
