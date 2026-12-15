import { test, expect } from '@playwright/test';
import { randomUUID } from 'node:crypto';
import { API_PREFIX, createTestAdminSession, prisma, TestAdminSession } from '../fixtures/api.fixture';

test.describe('Backend EventOrder API CRUD E2E', () => {
  let session: TestAdminSession;
  let branchId: string;
  let deptId: string;
  let eventOrderId: string;
  const suffix = randomUUID().slice(0, 6).toUpperCase();

  test.beforeAll(async ({ request }) => {
    session = await createTestAdminSession(request);
    const branch = await prisma.branch.create({
      data: { name: `PW Event Branch ${suffix}`, code: `PWEB-${suffix}`, active: true },
    });
    branchId = branch.id;

    const dept = await prisma.department.create({
      data: { name: `PW Event Dept ${suffix}`, code: `PWED-${suffix}`, branch: branchId, active: true },
    });
    deptId = dept.id;

    await prisma.user.update({
      where: { id: session.userId },
      data: { branch: branchId, department: deptId },
    });
  });

  test.afterAll(async () => {
    if (eventOrderId) await prisma.eventOrder.deleteMany({ where: { id: eventOrderId } }).catch(() => {});
    if (deptId) await prisma.department.deleteMany({ where: { id: deptId } }).catch(() => {});
    if (branchId) await prisma.branch.deleteMany({ where: { id: branchId } }).catch(() => {});
    if (session) await session.cleanup();
  });

  test('POST /api/v1/event-orders - creates event order draft', async ({ request }) => {
    const res = await request.post(`${API_PREFIX}/event-orders`, {
      headers: session.authHeaders,
      data: {
        branch: branchId,
        department: deptId,
        eventName: `PW Symposium ${suffix}`,
        eventDate: new Date(Date.now() + 96 * 60 * 60 * 1000).toISOString(),
        approvedReferralNumber: `REF-${suffix}`,
        approvedDate: new Date().toISOString(),
        attachmentEmail: 'pw@srm.edu',
        management_fund: 500,
        self_supports: [{ name: 'Dept Fund', amount: 500 }],
        items: [
          {
            type: 'Service',
            item: 'dummy-service',
            name: 'Event Banner',
            quantity: 5,
            price: 100,
          },
        ],
      },
    });
    expect(res.status()).toBe(201);
    const body = await res.json();
    expect(body.success).toBe(true);
    eventOrderId = body.data._id || body.data.id;
  });

  test('GET /api/v1/event-orders - fetches event orders', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/event-orders`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(200);
    const body = await res.json();
    expect(Array.isArray(body.data)).toBe(true);
  });

  test('GET /api/v1/event-orders/:id - fetches event order by ID & exports PDF/DOCX', async ({ request }) => {
    const res = await request.get(`${API_PREFIX}/event-orders/${eventOrderId}`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(200);

    const pdfRes = await request.get(`${API_PREFIX}/event-orders/${eventOrderId}/pdf`, {
      headers: session.authHeaders,
    });
    expect(pdfRes.status()).toBe(200);

    const docxRes = await request.get(`${API_PREFIX}/event-orders/${eventOrderId}/docx`, {
      headers: session.authHeaders,
    });
    expect(docxRes.status()).toBe(200);
  });

  test('PUT /api/v1/event-orders/:id - updates event order', async ({ request }) => {
    const res = await request.put(`${API_PREFIX}/event-orders/${eventOrderId}`, {
      headers: session.authHeaders,
      data: { eventName: `Updated PW Event ${suffix}` },
    });
    expect(res.status()).toBe(200);
  });

  test('POST /api/v1/event-orders/:id/proofs & verify & full workflow transitions', async ({ request }) => {
    // 1. Verify submit without proof is rejected (400)
    const failSubmit = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/submit`, {
      headers: session.authHeaders,
    });
    expect(failSubmit.status()).toBe(400);

    // 2. Upload proof document (PDF)
    const uploadRes = await request.post(`${API_PREFIX}/event-orders/${eventOrderId}/proofs`, {
      headers: session.authHeaders,
      multipart: {
        proofs: {
          name: 'event-proof.pdf',
          mimeType: 'application/pdf',
          buffer: Buffer.from('%PDF-1.4\n1 0 obj\n<<>>\nendobj\ntrailer\n<<>>\n%%EOF'),
        },
      },
    });
    expect(uploadRes.status()).toBe(200);

    // 3. Verify uploaded proof
    const verifyRes = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/proofs/verify`, {
      headers: session.authHeaders,
      data: { proofIndex: 0, verified: true },
    });
    expect(verifyRes.status()).toBe(200);

    // 4. Full 6-stage workflow
    const submitRes = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/submit`, {
      headers: session.authHeaders,
    });
    expect(submitRes.status()).toBe(200);

    const branchApproveRes = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/branch-approve`, {
      headers: session.authHeaders,
      data: { status: 'approved' },
    });
    expect(branchApproveRes.status()).toBe(200);

    const superApproveRes = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/super-admin-approve`, {
      headers: session.authHeaders,
      data: { status: 'approved' },
    });
    expect(superApproveRes.status()).toBe(200);

    const inProgressRes = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/in-progress`, {
      headers: session.authHeaders,
    });
    expect(inProgressRes.status()).toBe(200);

    const readyRes = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/ready-for-pickup`, {
      headers: session.authHeaders,
    });
    expect(readyRes.status()).toBe(200);

    const deliveredRes = await request.patch(`${API_PREFIX}/event-orders/${eventOrderId}/delivered`, {
      headers: session.authHeaders,
    });
    expect(deliveredRes.status()).toBe(200);
  });

  test('DELETE /api/v1/event-orders/:id & PUT retrieve & erase', async ({ request }) => {
    const delRes = await request.delete(`${API_PREFIX}/event-orders/${eventOrderId}`, {
      headers: session.authHeaders,
    });
    expect(delRes.status()).toBe(200);

    const retRes = await request.put(`${API_PREFIX}/event-orders/${eventOrderId}/retrieve`, {
      headers: session.authHeaders,
    });
    expect(retRes.status()).toBe(200);

    const res = await request.delete(`${API_PREFIX}/event-orders/${eventOrderId}/erase`, {
      headers: session.authHeaders,
    });
    expect(res.status()).toBe(200);
    eventOrderId = '';
  });
});
