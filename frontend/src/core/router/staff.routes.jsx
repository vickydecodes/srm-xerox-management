import { lazy } from 'react';
import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import VpnKeyOutlinedIcon from '@mui/icons-material/VpnKeyOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import WarehouseOutlinedIcon from '@mui/icons-material/WarehouseOutlined';
import Redirect from './redirect';

const Service = lazy(() => import('@/pages/service/service'));
const ChangePassword = lazy(() => import('@/pages/changepassword/changepassword'));
const Profile = lazy(() => import('@/pages/profile/profile'));
const Product = lazy(() => import('@/pages/product/product'));
const Dashboard = lazy(() => import('@/pages/dashboard/dashboard'));
const InventoryProduct = lazy(() => import('@/pages/inventory-product/inventory-product'));

export const staffRoutes = {
  role: 'staff',
  routes: [
    {
      path: '/staff/',
      label: 'Dashboard',
      title: 'Dashboard',
      description: 'Overview of your invoices and billing activity.',
      element: <Dashboard />,
      icon: <DashboardOutlinedIcon fontSize="small" />,
    },
    {
      path: '/staff/product',
      label: 'Products',
      title: 'Products',
      description: 'Manage your product inventory',
      icon: <Inventory2OutlinedIcon fontSize="small" />,
      element: <Product />,
    },
    {
      path: '/staff/services',
      label: 'Services',
      title: 'Services',
      description: 'Manage services offered',
      icon: <AssignmentOutlinedIcon fontSize="small" />,
      element: <Service />,
    },
    {
      path: '/staff/inventory',
      label: 'Inventory',
      title: 'Inventory Management',
      description:
        'Manage inventory items, stock levels, and product availability.',
      icon: <WarehouseOutlinedIcon fontSize="small" />,
      element: <InventoryProduct />,
    },
    {
      path: '/staff/event-order',
      label: 'Event Orders',
      title: 'Event Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/staff/order?tab=event" />,
      hidden: true,
    },
    {
      path: '/staff/xerox-order',
      label: 'Xerox Orders',
      title: 'Xerox Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/staff/order?tab=xerox" />,
      hidden: true,
    },
    {
      path: '/staff/changepassword',
      label: 'Change Password',
      title: 'Change Password',
      description: 'Update your administrator password',
      element: <ChangePassword />,
      icon: <VpnKeyOutlinedIcon fontSize="small" />,
    },
    {
      path: '/staff/profile',
      label: 'Profile',
      title: 'User Profile',
      description: 'View and manage your profile details',
      element: <Profile />,
      icon: <PersonOutlineOutlinedIcon fontSize="small" />,
    },
  ],
  logout: {
    label: 'Logout',
    title: 'Logout',
    description: 'Sign out of your administrator account.',
    icon: <LogoutOutlinedIcon fontSize="small" />,
    path: '/',
  },
};
