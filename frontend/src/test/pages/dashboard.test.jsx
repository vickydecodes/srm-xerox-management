/**
 * tests/pages/dashboard.test.jsx
 *
 * Integration test for the role-aware Dashboard router
 * (pages/dashboard/dashboard.jsx) and the five role-specific dashboards it
 * renders (sa/ba/da/shop/staff.dashboard.jsx).
 *
 * AuthContext, ApiContext, toast context and @mui/x-charts are mocked; everything else
 * (including the real sub-dashboard components) renders for real.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';

import Dashboard from '@/pages/dashboard/dashboard';

// ---------------------------------------------------------------------------
// Mocks
// ---------------------------------------------------------------------------
const mockNavigate = vi.fn();
vi.mock('react-router-dom', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => mockNavigate,
  };
});

vi.mock('@/core/contexts/toast.context', () => ({
  notify: { success: vi.fn(), error: vi.fn(), warning: vi.fn(), info: vi.fn() },
}));

// @mui/x-charts needs SVG layout measurements to render charts; jsdom reports 0x0,
// so stub chart primitives to keep dashboard KPIs, tables, and buttons cleanly testable.
vi.mock('@mui/x-charts', () => {
  const ChartStub = () => <div data-testid="mui-chart" />;
  return {
    LineChart: ChartStub,
    BarChart: ChartStub,
    PieChart: ChartStub,
  };
});

const dashboardState = { data: null, loading: false, fetch: vi.fn() };
const billsState = { crud: { edit: vi.fn() } };
const departmentsState = { crud: { getOne: vi.fn() } };
const inventoryProductsState = { crud: { getAll: vi.fn() } };
const apiState = {
  dashboard: dashboardState,
  bills: billsState,
  departments: departmentsState,
  inventoryProducts: inventoryProductsState,
};

vi.mock('@/core/contexts/api.context', () => ({
  useApi: () => apiState,
}));

const authState = { user: null };
vi.mock('@/core/contexts/auth.context', () => ({
  useAuth: () => authState,
}));

const renderDashboard = () =>
  render(
    <MemoryRouter>
      <Dashboard />
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
  dashboardState.data = null;
  dashboardState.loading = false;
  dashboardState.fetch = vi.fn();
  billsState.crud.edit = vi.fn().mockResolvedValue({});
  departmentsState.crud.getOne = vi.fn().mockResolvedValue({
    outstandingCredit: 0,
    creditBalance: 0,
  });
  inventoryProductsState.crud.getAll = vi.fn().mockResolvedValue([]);
  authState.user = null;
});

describe('Dashboard page', () => {
  it('shows a loading state while dashboard data is being fetched', () => {
    authState.user = { role: 'staff', name: 'Test Staff' };
    dashboardState.loading = true;

    renderDashboard();

    expect(screen.getByText(/assembling dashboard data/i)).toBeInTheDocument();
  });

  it('fetches dashboard data for the current user role on mount', () => {
    authState.user = { role: 'super_admin', name: 'Root' };

    renderDashboard();

    expect(dashboardState.fetch).toHaveBeenCalledWith('super_admin', { from: undefined, to: undefined });
  });

  it('does not fetch when there is no authenticated user role', () => {
    authState.user = { name: 'No Role' };

    renderDashboard();

    expect(dashboardState.fetch).not.toHaveBeenCalled();
  });

  it.each([
    ['super_admin', 'Super Admin'],
    ['branch_admin', 'Branch Admin'],
    ['manager', 'Manager'],
    ['department_admin', 'Department Admin'],
    ['shop_admin', 'Shop Admin'],
    ['staff', 'Staff Member'],
  ])('shows a welcome banner for role "%s"', (role, label) => {
    authState.user = { role, name: 'Priya' };

    renderDashboard();

    expect(screen.getByText(new RegExp(`${label} Dashboard`, 'i'))).toBeInTheDocument();
  });

  it('navigates to the role-scoped bill-creation page from "New Invoice"', async () => {
    authState.user = { role: 'shop_admin', name: 'Shopkeeper' };
    const user = userEvent.setup();

    renderDashboard();
    await user.click(screen.getAllByRole('button', { name: /new invoice/i })[0]);

    expect(mockNavigate).toHaveBeenCalledWith('/shop_admin/bill-creation');
  });

  it('renders a fallback message for a role with no dashboard view', () => {
    authState.user = { role: 'mystery_role', name: 'Ghost' };

    renderDashboard();

    expect(screen.getByText(/no dashboard view defined for this role/i)).toBeInTheDocument();
  });

  describe('role-specific dashboards', () => {
    it('renders the Super Admin dashboard with its KPIs and quick actions', () => {
      authState.user = { role: 'super_admin', name: 'Root' };
      dashboardState.data = {
        stats: { totalRevenue: 1000, branches: 3, users: 10, totalBills: 5, pendingApprovals: 2 },
      };

      renderDashboard();

      expect(screen.getByText(/^Total Revenue$/i)).toBeInTheDocument();
      expect(screen.getByText(/^Active Branches$/i)).toBeInTheDocument();
      expect(screen.getByText('2')).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /manage branches/i })).toBeInTheDocument();
    });

    it('renders the Branch Admin dashboard with its KPIs and quick actions', () => {
      authState.user = { role: 'branch_admin', name: 'Bob' };
      dashboardState.data = { stats: { totalRevenue: 500, departments: 2, users: 4, totalBills: 3 } };

      renderDashboard();

      expect(screen.getByText(/^Branch Revenue$/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /manage departments/i })).toBeInTheDocument();
    });

    it('renders the Department Admin dashboard with credit KPIs once loaded', async () => {
      authState.user = { role: 'department_admin', name: 'Dana', department: 'dept-1' };
      dashboardState.data = { stats: { users: 2, totalBills: 7, outstandingCredit: 250, creditBalance: 900 } };

      renderDashboard();

      expect(await screen.findByText('₹250')).toBeInTheDocument();
      expect(screen.getByText('₹900')).toBeInTheDocument();
    });

    it('renders department requisition type and delivered status from the API fields', () => {
      authState.user = { role: 'department_admin', name: 'Dana', department: 'dept-1' };
      dashboardState.data = {
        stats: {},
        recentOrders: [{
          _id: 'order-1',
          code: 'ORD-001',
          orderType: 'WORK_ORDER',
          status: 'delivered',
        }],
      };

      renderDashboard();

      expect(screen.getByText('WORK ORDER')).toBeInTheDocument();
      expect(screen.getByText('delivered')).toBeInTheDocument();
      expect(screen.queryByText('N/A')).not.toBeInTheDocument();
    });

    it('renders the Shop Admin dashboard with its KPIs and quick actions', () => {
      authState.user = { role: 'shop_admin', name: 'Sam' };
      dashboardState.data = {
        stats: { totalRevenue: 200, inventoryProducts: 12, users: 3, totalBills: 6 },
        topItems: [{ _id: 'A4 Paper', count: 4, revenue: 200 }],
      };

      renderDashboard();

      expect(screen.getByText(/^Shop Revenue$/i)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /^Top Items$/i })).toBeInTheDocument();
      expect(screen.queryByText(/no items sold/i)).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: /view bills/i })).toBeInTheDocument();
    });

    it('renders the Staff dashboard with personal KPIs', () => {
      authState.user = { role: 'staff', name: 'Steve' };
      dashboardState.data = {
        stats: { totalRevenue: 300, totalBills: 4, totalPaidBills: 3 },
        topItems: [{ _id: 'A4 Paper', count: 4, revenue: 200 }],
      };

      renderDashboard();

      expect(screen.getByText(/my total revenue/i)).toBeInTheDocument();
      expect(screen.getByText(/paid invoices/i)).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: /^Top Items$/i })).toBeInTheDocument();
      expect(screen.queryByText(/no items sold/i)).not.toBeInTheDocument();
      expect(screen.getByText('3')).toBeInTheDocument();
    });

    it('shows low-stock products and navigates to edit the selected product', async () => {
      authState.user = { role: 'staff', name: 'Steve' };
      const lowStockProduct = {
        _id: 'inventory-product-1',
        product: { name: 'A4 Paper' },
        quantity: 42,
        active: true,
      };
      inventoryProductsState.crud.getAll.mockResolvedValue([
        lowStockProduct,
        {
          _id: 'inventory-product-2',
          product: { name: 'Staples' },
          quantity: 100,
          active: true,
        },
      ]);
      const user = userEvent.setup();

      renderDashboard();

      expect(await screen.findByRole('table')).toBeInTheDocument();
      expect(screen.getByRole('row', { name: /a4 paper 42 edit product/i })).toBeInTheDocument();
      expect(screen.queryByText(/staples/i)).not.toBeInTheDocument();
      const lowStockHeading = screen.getByText(/low inventory stock/i);
      const recentInvoicesHeading = screen.getByText(/recent invoices i generated/i);
      expect(lowStockHeading).toBeInTheDocument();
      expect(recentInvoicesHeading).toBeInTheDocument();
      expect(
        lowStockHeading.compareDocumentPosition(recentInvoicesHeading) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      await user.click(screen.getByRole('button', { name: /edit product/i }));

      expect(mockNavigate).toHaveBeenCalledWith('/staff/inventory', {
        state: { editInventoryProduct: lowStockProduct },
      });
    });

    it('shows an empty message when no products are under stock', async () => {
      authState.user = { role: 'staff', name: 'Steve' };
      inventoryProductsState.crud.getAll.mockResolvedValue([
        {
          _id: 'inventory-product-2',
          product: { name: 'Staples' },
          quantity: 100,
          active: true,
        },
      ]);

      renderDashboard();

      const emptyMessage = await screen.findByText('No product is under stock.');
      expect(emptyMessage).toBeInTheDocument();
      expect(emptyMessage.closest('section').querySelector('table')).toBeNull();
    });
  });

});