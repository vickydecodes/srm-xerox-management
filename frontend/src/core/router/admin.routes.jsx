import { lazy } from 'react';
import {
  IconBoxSeam,
  IconBuildingCommunity,
  IconClipboardList,
  IconReceipt,
  IconBuilding,
  IconLogout2,
  IconFileInvoice,
  IconPackages,
  IconKey,
  IconUser,
  IconLayoutDashboard,
  IconCreditCard,
  IconSettings,
  IconBuildingStore,
  IconUserCog,
  IconUserCheck,
  IconUsers,
  IconShoppingCart,
  IconTools,
  IconMapPin,
  IconCalendarEvent,
  IconPrinter,
  IconPlus,
} from "@tabler/icons-react";

const Department = lazy(() => import("@/pages/department/department"));
const Service = lazy(() => import("@/pages/service/service"));
const Product = lazy(() => import("@/pages/product/product"));
const Bill = lazy(() => import("@/pages/bill/bill"));
const Branch = lazy(() => import("@/pages/branch/branch"));
const BranchAdmin = lazy(() => import("@/pages/branch-admin/branch-admin"));
const Manager = lazy(() => import("@/pages/manager/manager"));
const BillCreation = lazy(() => import("@/pages/bill-creation/bill-creation"));
const InventoryProduct = lazy(() => import("@/pages/inventory-product/inventory-product"));
const ShopAdmin = lazy(() => import("@/pages/shop-admin/shop-admin"));
const StaffAdmin = lazy(() => import("@/pages/staff-admin/staff-admin"));
const DepartmentAdmin = lazy(() => import("@/pages/department-admin/department-admin"));
const ChangePassword = lazy(() => import("@/pages/changepassword/changepassword"));
const Profile = lazy(() => import("@/pages/profile/profile"));
const Dashboard = lazy(() => import("@/pages/dashboard/dashboard"));
import Redirect from "./redirect";
const EventOrder = lazy(() => import("@/pages/event-order/event-order"));
const XeroxOrder = lazy(() => import("@/pages/xerox-order/xerox-order"));
const OrdersPage = lazy(() => import("@/pages/order/orders"));
const OrderCreation = lazy(() => import("@/pages/order-creation/order-creation"));
const Credits = lazy(() => import("@/pages/credits/credits"));
const Settings = lazy(() => import("@/pages/settings/settings"));
const Shop = lazy(() => import("@/pages/shop/shop"));

export const adminRoutes = {
  role: "super_admin",
  routes: [
    {
      path: "/super_admin/",
      label: "Dashboard",
      title: "Dashboard",
      description: "Overview of Xerox billing metrics and system operations.",
      icon: <IconLayoutDashboard className="h-5 w-5 shrink-0" />,
      element: <Dashboard />,
    },
    {
      path: "/super_admin/branch",
      label: "Branches",
      title: "Branch Management",
      description:
        "Manage business branches, locations, and branch information.",
      icon: <IconBuilding className="h-5 w-5 shrink-0" />,
      element: <Branch />,
    },
    {
      path: "/super_admin/branch-admin",
      label: "Branch Admin",
      title: "Branch Administrator",
      description: "Branch administrator controls and management.",
      icon: <IconUserCog className="h-5 w-5 shrink-0" />,
      element: <BranchAdmin />,
    },
    {
      path: "/super_admin/manager",
      label: "Manager",
      title: "Manager Management",
      description: "Manage branch managers and their details.",
      icon: <IconUserCheck className="h-5 w-5 shrink-0" />,
      element: <Manager />,
    },
    {
      path: "/super_admin/department",
      label: "Departments",
      title: "Department Management",
      description:
        "Manage departments, their details, and organizational structure.",
      icon: <IconBuildingCommunity className="h-5 w-5 shrink-0" />,
      element: <Department />,
    },
    {
      path: "/super_admin/department-admin",
      label: "Department Admin",
      title: "Department Admin",
      description: "Manage department administrators and their details.",
      icon: <IconUserCog className="h-5 w-5 shrink-0" />,
      element: <DepartmentAdmin />,
    },
    {
      path: "/super_admin/shop",
      label: "Shops",
      title: "Shop Management",
      description: "Shop controls and management.",
      icon: <IconBuildingStore className="h-5 w-5 shrink-0" />,
      element: <Shop />,
    },
    {
      path: "/super_admin/shop-admin",
      label: "Shop Admin",
      title: "Shop Administrator",
      description: "Shop administrator controls and management.",
      icon: <IconUserCog className="h-5 w-5 shrink-0" />,
      element: <ShopAdmin />,
    },
    {
      path: "/super_admin/staff-admin",
      label: "Staff Admin",
      title: "Staff Administrator",
      description: "Staff administrator controls and management.",
      icon: <IconUsers className="h-5 w-5 shrink-0" />,
      element: <StaffAdmin />,
    },
    // {
    //   path: "/super_admin/product",
    //   label: "Products",
    //   title: "Product Management",
    //   description:
    //     "Create, update, and organize products available in the system.",
    //   icon: <IconBoxSeam className="h-5 w-5 shrink-0" />,
    //   element: <Product />,
    // },
    // {
    //   path: "/super_admin/services",
    //   label: "Services",
    //   title: "Service Management",
    //   description:
    //     "Manage the services offered, including pricing and availability.",
    //   icon: <IconTools className="h-5 w-5 shrink-0" />,
    //   element: <Service />,
    // },
    // {
    //   path: "/super_admin/inventory",
    //   label: "Inventory",
    //   title: "Inventory Management",
    //   description:
    //     "Manage inventory items, stock levels, and product availability.",
    //   icon: <IconPackages className="h-5 w-5 shrink-0" />,
    //   element: <InventoryProduct />,
    // },
    // {
    //   path: "/super_admin/bill-creation",
    //   label: "Create Bill",
    //   title: "Bill Creation",
    //   description:
    //     "Generate invoices by selecting existing products and services.",
    //   icon: <IconFileInvoice className="h-5 w-5 shrink-0" />,
    //   element: <BillCreation />,
    // },
    // {
    //   path: "/super_admin/bill",
    //   label: "Bills",
    //   title: "Billing & Invoices",
    //   description: "View, manage, and track all generated bills and invoices.",
    //   icon: <IconReceipt className="h-5 w-5 shrink-0" />,
    //   element: <Bill />,
    // },

    // {
    //   path: "/super_admin/order-creation",
    //   label: "Create Order",
    //   title: "Create Requisition Order",
    //   description: "Create a Xerox Order or Work Order",
    //   icon: <IconPlus className="h-5 w-5 shrink-0" />,
    //   element: <OrderCreation />,
    // },
    // {
    //   path: "/super_admin/order",
    //   label: "Orders",
    //   title: "Orders",
    //   description: "View and manage all department Event and Xerox printing orders",
    //   icon: <IconClipboardList className="h-5 w-5 shrink-0" />,
    //   element: (
    //     <OrdersPage
    //       title="Orders"
    //       description="View and manage all department Event and Xerox printing orders"
    //     />
    //   ),
    // },
    {
      path: "/super_admin/event-order",
      label: "Event Orders",
      title: "Event Orders",
      description: "Redirect to Orders",
      element: <Redirect to="/super_admin/order?tab=event" />,
      hidden: true,
    },
    {
      path: "/super_admin/xerox-order",
      label: "Xerox Orders",
      title: "Xerox Orders",
      description: "Redirect to Orders",
      element: <Redirect to="/super_admin/order?tab=xerox" />,
      hidden: true,
    },
    // {
    //   path: "/super_admin/credits",
    //   label: "Credit Tracker",
    //   title: "Credit Tracking & Balances",
    //   description:
    //     "Track credit allocations, department spending, user spending, and credit payments.",
    //   icon: <IconCreditCard className="h-5 w-5 shrink-0" />,
    //   element: <Credits />,
    // },
    {
      path: "/super_admin/changepassword",
      label: "Change Password",
      title: "Change Password",
      description: "Update your administrator password.",
      icon: <IconKey className="h-5 w-5 shrink-0" />,
      element: <ChangePassword />,
    },
    {
      path: "/super_admin/profile",
      label: "Profile",
      title: "User Profile",
      description: "View and manage your profile details.",
      icon: <IconUser className="h-5 w-5 shrink-0" />,
      element: <Profile />,
    },
    {
      path: "/super_admin/settings",
      label: "Settings",
      title: "System Settings",
      description: "Manage global SRM college system configuration.",
      icon: <IconSettings className="h-5 w-5 shrink-0" />,
      element: <Settings />,
    },
  ],
  logout: {
    label: "Logout",
    title: "Sign Out",
    description: "Securely sign out of your administrator account.",
    icon: <IconLogout2 className="h-5 w-5 shrink-0" />,
    path: "/",
  },
};