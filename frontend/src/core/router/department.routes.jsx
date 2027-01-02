import { lazy } from 'react';
import VpnKeyOutlinedIcon from '@mui/icons-material/VpnKeyOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import Redirect from './redirect';

const ChangePassword = lazy(() => import('@/pages/changepassword/changepassword'));
const Profile = lazy(() => import('@/pages/profile/profile'));
const Dashboard = lazy(() => import('@/pages/dashboard/dashboard'));
const DepartmentOrdersPage = lazy(() => import('@/pages/order/department-orders'));
const OrderCreation = lazy(() => import('@/pages/order-creation/order-creation'));
const Credits = lazy(() => import('@/pages/credits/credits'));
const Bill = lazy(() => import('@/pages/bill/bill'));

export const departmentAdminRoutes = {
  role: 'department_admin',
  routes: [
    {
      path: '/department_admin/',
      label: 'Dashboard',
      title: 'Dashboard',
      description: 'Overview of department billing and operations.',
      element: <Dashboard />,
      icon: <DashboardOutlinedIcon fontSize="small" />,
    },
    {
      path: '/department_admin/order-creation',
      label: 'Create Order',
      title: 'Create Requisition Order',
      description: 'Create an Event Order or Xerox Order',
      element: <OrderCreation />,
      icon: <AddCircleOutlineOutlinedIcon fontSize="small" />,
    },
    {
      path: '/department_admin/order',
      label: 'Orders',
      title: 'Department Orders',
      description: 'View and track department Event and Xerox printing orders',
      element: <DepartmentOrdersPage />,
      icon: <AssignmentOutlinedIcon fontSize="small" />,
    },
    {
      path: '/department_admin/event-order',
      label: 'Event Orders',
      title: 'Event Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/department_admin/order?tab=event" />,
      hidden: true,
    },
    {
      path: '/department_admin/xerox-order',
      label: 'Xerox Orders',
      title: 'Xerox Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/department_admin/order?tab=xerox" />,
      hidden: true,
    },
    {
      path: '/department_admin/credits',
      label: 'Credit Tracker',
      title: 'Credit Tracking & Balances',
      description:
        'Track credit allocations, department spending, user spending, and credit payments.',
      icon: <CreditCardOutlinedIcon fontSize="small" />,
      element: <Credits />,
    },
    {
      path: '/department_admin/bill',
      label: 'Bills',
      title: 'Billing & Invoices',
      description: 'View, manage, and track all generated bills and invoices.',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      element: <Bill />,
    },
    {
      path: '/department_admin/profile',
      label: 'Profile',
      title: 'User Profile',
      description: 'View and manage your profile details',
      element: <Profile />,
      icon: <PersonOutlineOutlinedIcon fontSize="small" />,
    },
    {
      path: '/department_admin/changepassword',
      label: 'Change Password',
      title: 'Change Password',
      description: 'Update your administrator password',
      element: <ChangePassword />,
      icon: <VpnKeyOutlinedIcon fontSize="small" />,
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
