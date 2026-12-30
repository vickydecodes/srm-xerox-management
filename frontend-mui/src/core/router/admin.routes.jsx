import { lazy } from 'react';
import DashboardOutlinedIcon from '@mui/icons-material/DashboardOutlined';
import DomainOutlinedIcon from '@mui/icons-material/DomainOutlined';
import ManageAccountsOutlinedIcon from '@mui/icons-material/ManageAccountsOutlined';
import SupervisorAccountOutlinedIcon from '@mui/icons-material/SupervisorAccountOutlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import StorefrontOutlinedIcon from '@mui/icons-material/StorefrontOutlined';
import GroupOutlinedIcon from '@mui/icons-material/GroupOutlined';
import VpnKeyOutlinedIcon from '@mui/icons-material/VpnKeyOutlined';
import PersonOutlineOutlinedIcon from '@mui/icons-material/PersonOutlineOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';

const Department = lazy(() => import('@/pages/department/department'));
const Service = lazy(() => import('@/pages/service/service'));
const Product = lazy(() => import('@/pages/product/product'));
const Bill = lazy(() => import('@/pages/bill/bill'));
const Branch = lazy(() => import('@/pages/branch/branch'));
const BranchAdmin = lazy(() => import('@/pages/branch-admin/branch-admin'));
const Manager = lazy(() => import('@/pages/manager/manager'));
const BillCreation = lazy(() => import('@/pages/bill-creation/bill-creation'));
const InventoryProduct = lazy(() => import('@/pages/inventory-product/inventory-product'));
const ShopAdmin = lazy(() => import('@/pages/shop-admin/shop-admin'));
const StaffAdmin = lazy(() => import('@/pages/staff-admin/staff-admin'));
const DepartmentAdmin = lazy(() => import('@/pages/department-admin/department-admin'));
const ChangePassword = lazy(() => import('@/pages/changepassword/changepassword'));
const Profile = lazy(() => import('@/pages/profile/profile'));
const Dashboard = lazy(() => import('@/pages/dashboard/dashboard'));
import Redirect from './redirect';
const EventOrder = lazy(() => import('@/pages/event-order/event-order'));
const XeroxOrder = lazy(() => import('@/pages/xerox-order/xerox-order'));
const OrdersPage = lazy(() => import('@/pages/order/orders'));
const OrderCreation = lazy(() => import('@/pages/order-creation/order-creation'));
const Credits = lazy(() => import('@/pages/credits/credits'));
const Settings = lazy(() => import('@/pages/settings/settings'));
const Shop = lazy(() => import('@/pages/shop/shop'));

export const adminRoutes = {
  role: 'super_admin',
  routes: [
    {
      path: '/super_admin/',
      label: 'Dashboard',
      title: 'Dashboard',
      description: 'Overview of Xerox billing metrics and system operations.',
      icon: <DashboardOutlinedIcon fontSize="small" />,
      element: <Dashboard />,
    },
    {
      path: '/super_admin/branch',
      label: 'Branches',
      title: 'Branch Management',
      description:
        'Manage business branches, locations, and branch information.',
      icon: <DomainOutlinedIcon fontSize="small" />,
      element: <Branch />,
    },
    {
      path: '/super_admin/branch-admin',
      label: 'Branch Admin',
      title: 'Branch Administrator',
      description: 'Branch administrator controls and management.',
      icon: <ManageAccountsOutlinedIcon fontSize="small" />,
      element: <BranchAdmin />,
    },
    {
      path: '/super_admin/manager',
      label: 'Manager',
      title: 'Manager Management',
      description: 'Manage branch managers and their details.',
      icon: <SupervisorAccountOutlinedIcon fontSize="small" />,
      element: <Manager />,
    },
    {
      path: '/super_admin/department',
      label: 'Departments',
      title: 'Department Management',
      description:
        'Manage departments, their details, and organizational structure.',
      icon: <ApartmentOutlinedIcon fontSize="small" />,
      element: <Department />,
    },
    {
      path: '/super_admin/department-admin',
      label: 'Department Admin',
      title: 'Department Admin',
      description: 'Manage department administrators and their details.',
      icon: <ManageAccountsOutlinedIcon fontSize="small" />,
      element: <DepartmentAdmin />,
    },
    {
      path: '/super_admin/shop',
      label: 'Shops',
      title: 'Shop Management',
      description: 'Shop controls and management.',
      icon: <StorefrontOutlinedIcon fontSize="small" />,
      element: <Shop />,
    },
    {
      path: '/super_admin/shop-admin',
      label: 'Shop Admin',
      title: 'Shop Administrator',
      description: 'Shop administrator controls and management.',
      icon: <ManageAccountsOutlinedIcon fontSize="small" />,
      element: <ShopAdmin />,
    },
    {
      path: '/super_admin/staff-admin',
      label: 'Staff Admin',
      title: 'Staff Administrator',
      description: 'Staff administrator controls and management.',
      icon: <GroupOutlinedIcon fontSize="small" />,
      element: <StaffAdmin />,
    },
    {
      path: '/super_admin/event-order',
      label: 'Event Orders',
      title: 'Event Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/super_admin/order?tab=event" />,
      hidden: true,
    },
    {
      path: '/super_admin/xerox-order',
      label: 'Xerox Orders',
      title: 'Xerox Orders',
      description: 'Redirect to Orders',
      element: <Redirect to="/super_admin/order?tab=xerox" />,
      hidden: true,
    },
    {
      path: '/super_admin/changepassword',
      label: 'Change Password',
      title: 'Change Password',
      description: 'Update your administrator password.',
      icon: <VpnKeyOutlinedIcon fontSize="small" />,
      element: <ChangePassword />,
    },
    {
      path: '/super_admin/profile',
      label: 'Profile',
      title: 'User Profile',
      description: 'View and manage your profile details.',
      icon: <PersonOutlineOutlinedIcon fontSize="small" />,
      element: <Profile />,
    },
    {
      path: '/super_admin/settings',
      label: 'Settings',
      title: 'System Settings',
      description: 'Manage global SRM college system configuration.',
      icon: <SettingsOutlinedIcon fontSize="small" />,
      element: <Settings />,
    },
  ],
  logout: {
    label: 'Logout',
    title: 'Sign Out',
    description: 'Securely sign out of your administrator account.',
    icon: <LogoutOutlinedIcon fontSize="small" />,
    path: '/',
  },
};
