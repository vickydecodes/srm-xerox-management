import prisma from '@config/prisma.config.js';
import { getSettings } from '../setting/setting.services.ts';
import { generatePdfBuffer } from '../bill/exportbill.util.ts';
import { generateDocxBuffer } from '../bill/exportbill2.util.ts';

async function prepareOrderForExport(order: any) {
  const items: any[] = Array.isArray(order.items) ? order.items : [];
  const normalizedItems = items.map((item) => {
    const qty = Number(item.quantity || 0);
    const price = Number(item.price || 0);
    return {
      ...item,
      quantity: qty,
      price,
      total: Number(item.total ?? qty * price),
    };
  });
  const subtotal = normalizedItems.reduce((sum, i) => sum + i.total, 0);

  const rawDeptId =
    typeof order.department === 'object' ? order.department?._id || order.department?.id : order.department;
  const rawBranchId =
    typeof order.branch === 'object' ? order.branch?._id || order.branch?.id : order.branch;
  const rawShopId =
    typeof order.shop === 'object' ? order.shop?._id || order.shop?.id : order.shop;

  const [foundDept, foundBranch, foundShop, docSetting] = await Promise.all([
    rawDeptId && typeof order.department !== 'object'
      ? prisma.department.findUnique({ where: { id: String(rawDeptId) } })
      : Promise.resolve(null),
    rawBranchId && typeof order.branch !== 'object'
      ? prisma.branch.findUnique({ where: { id: String(rawBranchId) } })
      : Promise.resolve(null),
    rawShopId && typeof order.shop !== 'object'
      ? prisma.shop.findUnique({ where: { id: String(rawShopId) } })
      : Promise.resolve(null),
    getSettings(rawShopId ? String(rawShopId) : null),
  ]);

  const resolvedShop = rawShopId
    ? foundShop
      ? { ...foundShop, _id: foundShop.id }
      : order.shop
    : { name: 'NOT ASSIGNED' };

  const resolvedCreatedBy = rawShopId
    ? order.createdBy && typeof order.createdBy === 'object'
      ? order.createdBy
      : { email: resolvedShop?.email || 'operator@srmist.edu.in' }
    : { email: 'Not assigned' };

  const mapped = {
    code: order.code || order.id || '-',
    department: foundDept ? { ...foundDept, _id: foundDept.id } : order.department,
    branch: foundBranch ? { ...foundBranch, _id: foundBranch.id } : order.branch,
    shop: resolvedShop,
    createdBy: resolvedCreatedBy,
    items: normalizedItems,
    subtotal,
    discount: 0,
    tax: 0,
    total: subtotal,
    paymentMethod: 'ORDER',
    status: String(order.status || 'DRAFT').toUpperCase(),
    createdAt: order.createdAt || new Date(),
  };

  return { mapped, docSetting };
}

export const generateOrderPdf = async (order: any): Promise<Buffer> => {
  const { mapped, docSetting } = await prepareOrderForExport(order);
  return generatePdfBuffer(mapped, docSetting);
};

export const generateOrderDocx = async (order: any): Promise<Buffer> => {
  const { mapped, docSetting } = await prepareOrderForExport(order);
  return generateDocxBuffer(mapped, docSetting);
};
