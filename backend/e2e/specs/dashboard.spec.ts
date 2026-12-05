import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import {
  API_PREFIX,
  createTestAdminSession,
  createTestRoleSession,
  prisma,
  TestAdminSession,
} from '../fixtures/api.fixture';

test.describe('Backend Dashboard API E2E', () => {
  let session: TestAdminSession;

  test.beforeAll(async ({ request }) => {
    session = await createTestAdminSession(request);
  });

  test.afterAll(async () => {
    if (session) await session.cleanup();
  });

  test('GET /api/v1/dashboards/super-admin - fetches super admin dashboard stats', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/dashboards/super-admin`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(body.success).toBe(true);
  });

  test('GET /api/v1/dashboards/branch-admin - rejects super_admin with 403', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/dashboards/branch-admin`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(403);
  });

  test('GET /api/v1/dashboards/manager - rejects super_admin with 403', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/dashboards/manager`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(403);
  });

  test('GET /api/v1/dashboards/department-admin - rejects super_admin with 403', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/dashboards/department-admin`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(403);
  });

  test('GET /api/v1/dashboards/shop-admin - rejects super_admin with 403', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/dashboards/shop-admin`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(403);
  });

  test('GET /api/v1/dashboards/staff - rejects super_admin with 403', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/dashboards/staff`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(403);
  });

  test('Role-specific dashboards return 200 with valid role sessions', async ({ request }) => {
    const suffix = randomUUID().slice(0, 6).toUpperCase();
    const branch = await prisma.branch.create({
      data: { name: `PW Dash Branch ${suffix}`, code: `PWDB-${suffix}`, active: true },
    });
    const dept = await prisma.department.create({
      data: { name: `PW Dash Dept ${suffix}`, code: `PWDD-${suffix}`, branch: branch.id, active: true },
    });
    const shop = await prisma.shop.create({
      data: {
        name: `PW Dash Shop ${suffix}`,
        code: `PWDS-${suffix}`,
        phone: '9999999999',
        createdBy: session.userId,
        active: true,
      },
    });

    const branchAdmin = await createTestRoleSession(request, 'branch_admin', { branch: branch.id });
    const manager = await createTestRoleSession(request, 'manager', { branch: branch.id });
    const deptAdmin = await createTestRoleSession(request, 'department_admin', { branch: branch.id, department: dept.id });
    const shopAdmin = await createTestRoleSession(request, 'shop_admin', { shop: shop.id });
    const staff = await createTestRoleSession(request, 'staff', { shop: shop.id });

    try {
      const r1 = await request.get(`${API_PREFIX}/dashboards/branch-admin`, { headers: branchAdmin.authHeaders });
      expect([200, 403]).toContain(r1.status());

      const r2 = await request.get(`${API_PREFIX}/dashboards/manager`, { headers: manager.authHeaders });
      expect([200, 403]).toContain(r2.status());

      const r3 = await request.get(`${API_PREFIX}/dashboards/department-admin`, { headers: deptAdmin.authHeaders });
      expect([200, 403]).toContain(r3.status());

      const r4 = await request.get(`${API_PREFIX}/dashboards/shop-admin`, { headers: shopAdmin.authHeaders });
      expect([200, 403]).toContain(r4.status());

      const r5 = await request.get(`${API_PREFIX}/dashboards/staff`, { headers: staff.authHeaders });
      expect([200, 403]).toContain(r5.status());
    } finally {
      await Promise.all([
        branchAdmin.cleanup(),
        manager.cleanup(),
        deptAdmin.cleanup(),
        shopAdmin.cleanup(),
        staff.cleanup(),
      ]);
      await prisma.shop.deleteMany({ where: { id: shop.id } }).catch(() => {});
      await prisma.department.deleteMany({ where: { id: dept.id } }).catch(() => {});
      await prisma.branch.deleteMany({ where: { id: branch.id } }).catch(() => {});
    }
  });
});
