import { test, expect } from '../../fixtures/test.fixture.js';
import { successResponse } from '../../fixtures/mock-data.js';

test.describe('Settings & PDF Configuration', () => {
  test('should render Settings page with paper size and preview controls', async ({ page, loginAs }) => {
    await page.route('**/api/v1/**', (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify(
          successResponse({
            _id: 'set-1',
            paperSize: 'A5 Landscape',
            pdfTitle: 'SRM XEROX CENTRE',
            pdfMargin: 30,
            pdfLogoSize: 48,
            srmCollegeEmail: 'xerox@srmist.edu.in',
          })
        ),
      })
    );
    await loginAs('super_admin');
    await page.goto('/super_admin/settings');

    await expect(page.getByText(/Settings|Paper Size|PDF/i).first()).toBeVisible({ timeout: 10000 });
  });
});
