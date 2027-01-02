import { test, expect } from '../../fixtures/test.fixture.js';
import { mockCrudList } from '../../fixtures/api-mocks.js';

test.describe('Credits Management', () => {
  test('should display Credits page and department credit list for Shop Admin', async ({ page, loginAs }) => {
    await page.route('**/api/v1/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, data: [] }),
      })
    );
    await loginAs('shop_admin');
    await mockCrudList(page, 'credits', [
      {
        _id: 'cred-1',
        id: 'cred-1',
        department: { _id: 'd1', name: 'Computer Science', code: 'CSE' },
        amount: 2500,
        paymentMethod: 'UPI',
        remarks: 'Monthly settlement',
        createdAt: '2026-12-20T10:00:00.000Z',
      },
    ]);
    await mockCrudList(page, 'departments', [
      { _id: 'd1', id: 'd1', name: 'Computer Science', code: 'CSE', outstandingCredit: 1500, creditBalance: 0 },
    ]);

    await page.goto('/shop_admin/credits');
    await expect(page.getByText(/Computer Science/i).first()).toBeVisible({ timeout: 10000 });
  });
});
