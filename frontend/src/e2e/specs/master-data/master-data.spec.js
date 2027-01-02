import { test, expect } from '../../fixtures/test.fixture.js';
import { mockCrudList } from '../../fixtures/api-mocks.js';
import { mockProducts } from '../../fixtures/mock-data.js';

test.describe('Master Data & Catalog Pages', () => {
  test('should display Products and Services pages for Staff', async ({ page, loginAs }) => {
    await page.route('**/api/v1/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      })
    );
    await loginAs('staff');
    await mockCrudList(page, 'products', mockProducts);
    await mockCrudList(page, 'services', [
      {
        _id: 'svc-1',
        id: 'svc-1',
        code: 'S-001',
        name: 'A4 B&W Print',
        unit: 'page',
        price: 2,
        active: true,
      },
    ]);

    await page.goto('/staff/product');
    await expect(page.locator('table').getByText('A4 Copier Paper (75 GSM)')).toBeVisible({ timeout: 10000 });

    await page.goto('/staff/services');
    await expect(page.locator('table').getByText('A4 B&W Print')).toBeVisible({ timeout: 10000 });
  });

  test('should display Branches, Departments, and Shops for Super Admin', async ({ page, loginAs }) => {
    await page.route('**/api/v1/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      })
    );
    await loginAs('super_admin');
    await mockCrudList(page, 'branches', [
      { _id: 'b1', id: 'b1', code: 'RMP', name: 'Ramapuram Campus', active: true },
    ]);
    await mockCrudList(page, 'departments', [
      { _id: 'd1', id: 'd1', code: 'CSE', name: 'Computer Science', branch: { _id: 'b1', name: 'Ramapuram Campus' }, active: true },
    ]);
    await mockCrudList(page, 'shops', [
      { _id: 's1', id: 's1', code: 'SHOP-001', name: 'Central Xerox', phone: '9876543210', active: true },
    ]);

    await page.goto('/super_admin/branch');
    await expect(page.locator('table').getByText('Ramapuram Campus')).toBeVisible({ timeout: 10000 });

    await page.goto('/super_admin/department');
    await expect(page.locator('table').getByText('Computer Science')).toBeVisible({ timeout: 10000 });

    await page.goto('/super_admin/shop');
    await expect(page.locator('table').getByText('Central Xerox')).toBeVisible({ timeout: 10000 });
  });
});
