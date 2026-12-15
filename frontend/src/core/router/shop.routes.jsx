import { lazy } from 'react';
import {
  IconReceipt,
  IconLogout2,
  IconCalculator,
  IconKey,
  IconUser,
  IconLayoutDashboard,
  IconClipboardList,
  IconSettings,
  IconCalendarEvent,
  IconPrinter,
  IconPackages,
  IconCreditCard,
} from "@tabler/icons-react";

const Bill = lazy(() => import("@/pages/bill/bill"));
const BillCreation = lazy(() => import("@/pages/bill-creation/bill-creation"));
const ChangePassword = lazy(() => import("@/pages/changepassword/changepassword"));
const Profile = lazy(() => import("@/pages/profile/profile"));
const Dashboard = lazy(() => import("@/pages/dashboard/dashboard"));
import Redirect from "./redirect";
const EventOrder = lazy(() => import("@/pages/event-order/event-order"));
const XeroxOrder = lazy(() => import("@/pages/xerox-order/xerox-order"));
const OrdersPage = lazy(() => import("@/pages/order/orders"));
const InventoryProduct = lazy(() => import("@/pages/inventory-product/inventory-product"));
const Settings = lazy(() => import("@/pages/settings/settings")); 
const Credits = lazy(() => import("@/pages/credits/credits"));


export const shopAdminRoutes = {
  role: "shop_admin",
  routes: [
    
    {
      path: "/shop_admin/",
      label: "Dashboard",
      title: "Dashboard",
      description: "Overview of shop billing and inventory.",
      element: <Dashboard />,
      icon: <IconLayoutDashboard className="h-5 w-5 shrink-0" />,
    },
    {
      path: "/shop_admin/bill-creation",
      label: "Create bill",
      title: "Create bill with existing products and services",
      description: "Create bill with existing products and services",
      icon: <IconCalculator className="h-5 w-5 shrink-0" />,
      element: <BillCreation />,
    },
    {
      path: "/shop_admin/bill",
      label: "Bill Page",
      title: "Bill Page",
      description: "This is the bill page",
      icon: <IconReceipt className="h-5 w-5 shrink-0" />,
      element: <Bill />,
    },
    {
      path: "/shop_admin/inventory",
      label: "Inventory",
      title: "Inventory Management",
      description: "Manage inventory items, stock levels, and product availability.",
      icon: <IconPackages className="h-5 w-5 shrink-0" />,
      element: <InventoryProduct />,
    },
    {
      path: "/shop_admin/order",
      label: "Orders",
      title: "Shop Orders",
      description: "View and fulfill approved department Event and Xerox printing orders",
      element: (
        <OrdersPage
          title="Orders"
          description="View and fulfill approved department Event and Xerox printing orders"
        />
      ),
      icon: <IconClipboardList className="h-5 w-5 shrink-0" />,
    },
    {
      path: "/shop_admin/credits",
      label: "Credit Tracker",
      title: "Credit Tracking & Balances",
      description: "Review department credit bills and record settlements.",
      icon: <IconCreditCard className="h-5 w-5 shrink-0" />,
      element: <Credits />,
    },
    {
      path: "/shop_admin/event-order",
      label: "Event Orders",
      title: "Event Orders",
      description: "Redirect to Orders",
      element: <Redirect to="/shop_admin/order?tab=event" />,
      hidden: true,
    },
    {
      path: "/shop_admin/xerox-order",
      label: "Xerox Orders",
      title: "Xerox Orders",
      description: "Redirect to Orders",
      element: <Redirect to="/shop_admin/order?tab=xerox" />,
      hidden: true,
    },
    {
      path: "/shop_admin/changepassword",
      label: "Change Password",
      title: "Change Password",
      description: "Update your administrator password",
      element: <ChangePassword />,
      icon: <IconKey className="h-5 w-5 shrink-0" />,
    },
    {
      path: "/shop_admin/profile",
      label: "Profile",
      title: "User Profile",
      description: "View and manage your profile details",
      element: <Profile />,
      icon: <IconUser className="h-5 w-5 shrink-0" />,
    },
    {
      path: "/shop_admin/settings",
      label: "Settings",
      title: "System Settings",
      description: "Manage global SRM college system configuration.",
      icon: <IconSettings className="h-5 w-5 shrink-0" />,
      element: <Settings />,
    },
  ],
  logout: {
    label: "Logout",
    title: "Logout",
    description: "Sign out of your administrator account.",
    icon: <IconLogout2 className="h-5 w-5 shrink-0" />,
    path: "/",
  },
};
