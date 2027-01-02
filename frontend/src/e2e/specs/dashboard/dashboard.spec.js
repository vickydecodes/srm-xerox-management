import { test, expect } from '../../fixtures/test.fixture.js';
import { successResponse } from '../../fixtures/mock-data.js';

const mockSuperAdminDashboard = {
  stats: {
    branches: 4,
    departments: 18,
    users: 42,
    products: 25,
    services: 15,
    totalBills: 120,
    totalRevenue: 45200,
    pendingApprovals: 5,
    unbilledRequisitions: 3,
  },
  monthlyRevenue: [{ year: 2026, month: 12, revenue: 45200, count: 120 }],
  paymentMethods: [{ method: 'CASH', count: 80, amount: 30000 }],
  branchRevenue: [{ _id: 'b1', name: 'Main Campus', total: 45200, count: 120 }],
  recentBills: [],
  topItems: [],
  billsByStatus: [{ _id: 'PAID', count: 120, amount: 45200 }],
};

test.describe('Dashboard & Analytics Views', () => {
  test('should render Super Admin dashboard KPIs and date filters', async ({ page, loginAs }) => {
    await page.route('**/api/v1/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(successResponse(mockSuperAdminDashboard)),
      })
    );
    await loginAs('super_admin');
    await page.goto('/super_admin/');

    await expect(page.getByRole('button', { name: /Daily/i })).toBeVisible({ timeout: 10000 });
    await expect(page.getByRole('button', { name: /Weekly/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Monthly/i })).toBeVisible();
  });

  test('should render Shop Admin dashboard', async ({ page, loginAs }) => {
    await page.route('**/api/v1/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          successResponse({
            stats: { staff: 3, totalBills: 50, totalRevenue: 12500, pendingOrders: 2 },
            recentBills: [],
            topItems: [],
            monthlyRevenue: [],
          })
        ),
      })
    );
    await loginAs('shop_admin');
    await page.goto('/shop_admin/');

    await expect(page.getByRole('button', { name: /Daily/i })).toBeVisible({ timeout: 10000 });
  });
});
