import { useContext, createContext, useState, useCallback, useRef } from 'react';
import {
    Box,
    Button,
    Dialog as MuiDialog,
    DialogActions,
    DialogContent,
    DialogContentText,
    DialogTitle,
} from '@mui/material';
// Temporary Radix Dialog root for unmigrated modal components (removed in Phase 4/7)
import { Dialog } from '@/components/ui/dialog';
import { notify } from '@/core/contexts/toast.context';
import { uiRef } from '@/core/bridge/ui.ref';
import { adminRoutes } from '../router/admin.routes';
import { useAuth } from './auth.context';

const UIContext = createContext();

export const useUI = () => {
    const ctx = useContext(UIContext);
    if (!ctx) {
        if (import.meta.env.DEV) {
            console.warn('[useUI] context missing — HMR boundary, ignoring');
            return {
                setCommandOpen: () => {},
                sidebarOpen: false,
                setSidebarOpen: () => {},
                commandOpen: false,
                commands: [],
                setOpenLogout: () => {},
                openModal: () => {},
                closeModal: () => {},
            };
        }
        throw new Error('useUI must be used inside <UIProvider>');
    }
    return ctx;
};

export const UIProvider = ({ children }) => {
    const [commandOpen, setCommandOpen] = useState(false);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [openLogout, setOpenLogout] = useState(false);
    const [modalStack, setModalStack] = useState([]);

    const { user, logout } = useAuth();

    const roleCommands = {
        super_admin: adminRoutes.routes,
    };

    const commands = roleCommands[user?.role] || [];

    const idCounter = useRef(0);

    const openModal = useCallback((type, props = {}) => {
        let component;
        if (typeof type === 'function') {
            component = type;
        } else if (typeof type === 'object' && type?.component) {
            component = type.component;
        } else {
            notify.error('Invalid modal type: expected a component.');
            return;
        }
        const id = ++idCounter.current;
        setModalStack((prev) => [...prev, { id, component, props }]);
        return id;
    }, []);

    const closeModalById = useCallback((id) => {
        setModalStack((prev) => {
            const target = prev.find((m) => m.id === id);
            if (target?.props?.onClose) target.props.onClose();
            return prev.filter((m) => m.id !== id);
        });
    }, []);

    const closeModal = useCallback(() => {
        setModalStack((prev) => {
            if (!prev.length) return prev;
            const top = prev[prev.length - 1];
            if (top.props?.onClose) top.props.onClose();
            return prev.slice(0, -1);
        });
    }, []);

    const clearModals = useCallback(() => {
        setModalStack([]);
    }, []);

    uiRef.clearModals = clearModals;

    const ModalStackRenderer = () =>
        modalStack.map((modal) => {
            const ModalContent = modal.component;
            const safeProps = modal.props && typeof modal.props === 'object' ? modal.props : {};

            if (ModalContent.fullscreen) {
                return (
                    <ModalContent
                        key={modal.id}
                        {...safeProps}
                        closeModal={() => closeModalById(modal.id)}
                    />
                );
            }

            // Migrated MUI modals set `ModalContent.isMui = true`
            if (ModalContent.isMui) {
                return (
                    <MuiDialog
                        key={modal.id}
                        open
                        onClose={() => closeModalById(modal.id)}
                        maxWidth={safeProps.maxWidth || ModalContent.maxWidth || 'sm'}
                        fullWidth
                        scroll="paper"
                    >
                        <ModalContent {...safeProps} closeModal={() => closeModalById(modal.id)} />
                    </MuiDialog>
                );
            }

            return (
                <Dialog
                    key={modal.id}
                    open
                    onOpenChange={(open) => {
                        if (!open) closeModalById(modal.id);
                    }}
                >
                    <Box sx={{ overflow: 'auto', maxHeight: '85vh' }}>
                        <ModalContent {...safeProps} closeModal={() => closeModalById(modal.id)} />
                    </Box>
                </Dialog>
            );
        });

    const AlertRenderer = () => (
        <MuiDialog
            open={openLogout}
            onClose={() => setOpenLogout(false)}
            maxWidth="xs"
            fullWidth
        >
            <DialogTitle>Log out of your account?</DialogTitle>
            <DialogContent>
                <DialogContentText>
                    This will securely end your admin session.
                </DialogContentText>
            </DialogContent>
            <DialogActions sx={{ px: 3, pb: 2 }}>
                <Button variant="outlined" onClick={() => setOpenLogout(false)}>
                    Cancel
                </Button>
                <Button
                    variant="contained"
                    color="error"
                    onClick={async () => {
                        await logout();
                        setOpenLogout(false);
                    }}
                >
                    Logout
                </Button>
            </DialogActions>
        </MuiDialog>
    );

    const value = {
        setCommandOpen,
        sidebarOpen,
        setSidebarOpen,
        commandOpen,
        commands,
        openModal,
        closeModal,
        setOpenLogout,
        openLogout,
        role: user?.role,
    };

    return (
        <UIContext.Provider value={value}>
            {children}
            {ModalStackRenderer()}
            {AlertRenderer()}
        </UIContext.Provider>
    );
};
