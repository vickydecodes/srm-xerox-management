import Inventory2OutlinedIcon from '@mui/icons-material/Inventory2Outlined';
import ApartmentOutlinedIcon from '@mui/icons-material/ApartmentOutlined';
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined';
import ReceiptLongOutlinedIcon from '@mui/icons-material/ReceiptLongOutlined';
import AccountTreeOutlinedIcon from '@mui/icons-material/AccountTreeOutlined';
import LogoutOutlinedIcon from '@mui/icons-material/LogoutOutlined';
import CalculateOutlinedIcon from '@mui/icons-material/CalculateOutlined';

import Department from '@/pages/department/department';
import Service from '@/pages/service/service';
import Product from '@/pages/product/product';
import Bill from '@/pages/bill/bill';
import Branch from '@/pages/branch/branch';
import BillCreation from '@/pages/bill-creation/bill-creation';

export const appRoutes = [
  {
    path: '/bill-creation',
    label: 'Create bill',
    title: 'Create bill with existing products and services',
    description: 'Create bill with existing products and services',
    icon: <CalculateOutlinedIcon fontSize="small" />,
    element: <BillCreation />,
  },
  {
    path: '/product',
    label: 'Product page',
    title: 'Product page',
    description: 'Product page is the product page',
    icon: <Inventory2OutlinedIcon fontSize="small" />,
    element: <Product />,
  },
  {
    path: '/',
    label: 'Department',
    title: 'Department Page',
    description: 'Manage departments and their details',
    element: <Department />,
    icon: <ApartmentOutlinedIcon fontSize="small" />,
  },
  {
    path: '/services',
    label: 'Services',
    title: 'Services',
    description: 'Manage services offered',
    icon: <AssignmentOutlinedIcon fontSize="small" />,
    element: <Service />,
  },
  {
    path: '/bill',
    label: 'Bill Page',
    title: 'Bill Page',
    description: 'This is the bill page',
    icon: <ReceiptLongOutlinedIcon fontSize="small" />,
    element: <Bill />,
  },
  {
    path: '/branch',
    label: 'Branch Page',
    title: 'Branch Page',
    description: 'This is the branch page',
    icon: <AccountTreeOutlinedIcon fontSize="small" />,
    element: <Branch />,
  },
  {
    label: 'Logout',
    title: 'Logout',
    description: 'Sign out of your administrator account.',
    icon: <LogoutOutlinedIcon fontSize="small" />,
    path: '/',
  },
];
