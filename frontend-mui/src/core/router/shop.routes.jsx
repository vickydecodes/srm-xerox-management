import { lazy } from 'react';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';
import VpnKeyOutlinedIcon from '@mui/icons-material/VpnKeyOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import Redirect from './redirect';

const Bill = lazy(() => import('@/pages/bill/bill'));
const BillCreation = lazy(() => import('@/pages/bill-creation/bill-creation'));
const ChangePassword = lazy(() => import('@/pages/changepassword/changepassword'));
const Profile = lazy(() => import('@/pages/profile/profile'));
const Dashboard = lazy(() => import('@/pages/dashboard/dashboard'));
const OrdersPage = lazy(() => import('@/pages/order/orders'));
const Settings = lazy(() => import('@/pages/settings/settings'));
const Credits = lazy(() => import('@/pages/credits/credits'));

export const shopAdminRoutes = {
  role: 'shop_admin',
  routes: [
    {
      path: '/shop_admin/',
      label: 'Dashboard',
      title: 'Dashboard',
      description: 'Overview of shop billing and inventory.',
      element: <Dashboard />,
      icon: <DashboardOutlinedIcon fontSize="small" />,
    },
    {
      path: '/shop_admin/bill-creation',
      label: 'Create bill',
      title: 'Create bill with existing products and services',
      description: 'Create bill with existing products and services',
      icon: <CalculateOutlinedIcon fontSize="small" />,
      element: <BillCreation />,
    },
    {
      path: '/shop_admin/bill',
      label: 'Bill Page',
      title: 'Bill Page',
      description: 'This is the bill page',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      element: <Bill />,
    },
    {
      path: '/shop_admin/order',
      label: 'Orders',
      title: 'Shop Orders',
      description: 'View and fulfill approved department Event and Xerox printing orders',
      element: (
        <OrdersPage
          title="Orders"
          description="View and fulfill approved department Event and Xerox printing orders"
        />
      ),
      icon: <AssignmentOutlinedIcon fontSize="small" />,
    },
    {
      path: '/shop_admin/credits',
      label: 'Credit Tracker',
      title: 'Credit Tracking & Balances',
      description: 'Review department credit bills and record settlements.',
      icon: <CreditCardOutlinedIcon fontSize="small" />,
      element: <Credits />,
    },
    {
      path: '/shop_admin/event-order',
      label: 'Event Orders',
      title: 'Event Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/shop_admin/order?tab=event" />,
      hidden: true,
    },
    {
      path: '/shop_admin/xerox-order',
      label: 'Xerox Orders',
      title: 'Xerox Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/shop_admin/order?tab=xerox" />,
      hidden: true,
    },
    {
      path: '/shop_admin/changepassword',
      label: 'Change Password',
      title: 'Change Password',
      description: 'Update your administrator password',
      element: <ChangePassword />,
      icon: <VpnKeyOutlinedIcon fontSize="small" />,
    },
    {
      path: '/shop_admin/profile',
      label: 'Profile',
      title: 'User Profile',
      description: 'View and manage your profile details',
      element: <Profile />,
      icon: <PersonOutlineOutlinedIcon fontSize="small" />,
    },
    {
      path: '/shop_admin/settings',
      label: 'Settings',
      title: 'System Settings',
      description: 'Manage global SRM college system configuration.',
      icon: <SettingsOutlinedIcon fontSize="small" />,
      element: <Settings />,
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
