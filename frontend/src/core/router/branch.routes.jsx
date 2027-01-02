import { lazy } from 'react';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import VpnKeyOutlinedIcon from '@mui/icons-material/VpnKeyOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import CreditCardOutlinedIcon from '@mui/icons-material/CreditCardOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import EventOutlinedIcon from '@mui/icons-material/EventOutlined';
import AddCircleOutlineOutlinedIcon from '@mui/icons-material/AddCircleOutlineOutlined';
import Redirect from './redirect';

const Department = lazy(() => import('@/pages/department/department'));
const DepartmentAdmin = lazy(() => import('@/pages/department-admin/department-admin'));
const ChangePassword = lazy(() => import('@/pages/changepassword/changepassword'));
const Profile = lazy(() => import('@/pages/profile/profile'));
const Dashboard = lazy(() => import('@/pages/dashboard/dashboard'));
const EventOrder = lazy(() => import('@/pages/event-order/event-order'));
const OrderCreation = lazy(() => import('@/pages/order-creation/order-creation'));
const Credits = lazy(() => import('@/pages/credits/credits'));
const Bill = lazy(() => import('@/pages/bill/bill'));

export const branchAdminRoutes = {
  role: 'branch_admin',
  routes: [
    {
      path: '/branch_admin/',
      label: 'Dashboard',
      title: 'Dashboard',
      description: 'Overview of branch billing and operations.',
      element: <Dashboard />,
      icon: <DashboardOutlinedIcon fontSize="small" />,
    },
    {
      path: '/branch_admin/department',
      label: 'Department',
      title: 'Department Page',
      description: 'Manage departments and their details',
      element: <Department />,
      icon: <ApartmentOutlinedIcon fontSize="small" />,
    },
    {
      path: '/branch_admin/department-admin',
      label: 'Department Admin',
      title: 'Department admin Page',
      description: 'Manage department admin and their details',
      element: <DepartmentAdmin />,
      icon: <PersonOutlineOutlinedIcon fontSize="small" />,
    },
    {
      path: '/branch_admin/event-order',
      label: 'Event Orders',
      title: 'Event Orders',
      description: 'Review and approve department event and work orders',
      element: <EventOrder />,
      icon: <EventOutlinedIcon fontSize="small" />,
    },
    {
      path: '/branch_admin/xerox-order',
      label: 'Xerox Orders',
      title: 'Xerox Orders',
      description: 'Redirect to Event Orders',
      element: <Redirect to="/branch_admin/event-order" />,
      hidden: true,
    },
    {
      path: '/branch_admin/order-creation',
      label: 'Create Order',
      title: 'Create Requisition Order',
      description: 'Create an Event Order or Xerox Order',
      element: <OrderCreation />,
      icon: <AddCircleOutlineOutlinedIcon fontSize="small" />,
      hidden: true,
    },
    {
      path: '/branch_admin/order',
      label: 'Orders',
      title: 'Orders',
      description: 'Redirect to Event Orders',
      element: <Redirect to="/branch_admin/event-order" />,
      hidden: true,
    },
    {
      path: '/branch_admin/credits',
      label: 'Credit Tracker',
      title: 'Credit Tracking & Balances',
      description:
        'Track credit allocations, department spending, user spending, and credit payments.',
      icon: <CreditCardOutlinedIcon fontSize="small" />,
      element: <Credits />,
    },
    {
      path: '/branch_admin/bill',
      label: 'Bills',
      title: 'Billing & Invoices',
      description: 'View, manage, and track all branch bills and invoices.',
      icon: <ReceiptLongOutlinedIcon fontSize="small" />,
      element: <Bill />,
    },
    {
      path: '/branch_admin/changepassword',
      label: 'Change Password',
      title: 'Change Password',
      description: 'Update your administrator password',
      element: <ChangePassword />,
      icon: <VpnKeyOutlinedIcon fontSize="small" />,
    },
    {
      path: '/branch_admin/profile',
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
