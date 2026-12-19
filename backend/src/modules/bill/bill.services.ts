import Bill, { IBillItem } from '@db/models/bill.model.ts';
import CreditPayment from '@db/models/credit.model.ts';
import InventoryProduct from '@db/models/inventory-product.model.ts';
import Service from '@db/models/service.model.ts';
import Department from '@db/models/department.model.ts';
import Order from '@db/models/order.model.ts';
import EventOrder from '@db/models/event-order.model.ts';
import XeroxOrder from '@db/models/xerox-order.model.ts';
import User from '@db/models/user.model.ts';
import mongoose from 'mongoose';
import { dynamicFilter } from '@core/constants/dynamicfilter.constant.ts';
import { CreateBillPayload, UpdateBillPayload } from '@typings/bill.types.ts';
import { Role } from '@typings/auth.types.js';
import { UPDATE_OPTIONS, SOFT_DELETE, RETRIEVE, getVisibility } from './bill.constants.ts';
import { enhanceBill } from './bill.util.ts';
import { billFilterConfig } from './bill.filterconfig.ts';
import { applyCreditBalance } from '@modules/department/department.services.ts';
import prisma from '@config/prisma.config.js';

export const adjustStockForBill = async (
  oldItems: IBillItem[],
  newItems: IBillItem[]
) => {
  const serviceIds = new Set<string>();
  for (const item of [...oldItems, ...newItems]) {
    if (item.type === 'Service' && item.item) {
      serviceIds.add(item.item.toString());
    }
  }

  const serviceMap = new Map<string, any>();
  if (serviceIds.size > 0) {
    const services = await prisma.service.findMany({
      where: { id: { in: Array.from(serviceIds) } },
    });
    for (const s of services) {
      serviceMap.set(s.id.toString(), s);
    }
  }

  const resolveMaterialInventoryId = async (rawId: any): Promise<string | null> => {
    const idStr = typeof rawId === 'object' ? (rawId?._id || rawId?.id) : rawId;
    if (!idStr) return null;
    const ip = await prisma.inventoryProduct.findFirst({
      where: { OR: [{ id: String(idStr) }, { product: String(idStr) }] },
      select: { id: true },
    });
    return ip ? ip.id : String(idStr);
  };

  const oldMap = new Map<string, number>();
  for (const item of oldItems) {
    if (item.type === 'InventoryProduct') {
      const idStr = item.item.toString();
      oldMap.set(idStr, (oldMap.get(idStr) || 0) + item.quantity);
    } else if (item.type === 'Service') {
      const idStr = item.item.toString();
      const svc = serviceMap.get(idStr);
      if (svc && Array.isArray(svc.materials)) {
        for (const m of svc.materials as any[]) {
          const mIdStr = await resolveMaterialInventoryId(m.product);
          if (!mIdStr) continue;
          const totalQty = item.quantity * (Number(m.quantity) || 1);
          oldMap.set(mIdStr, (oldMap.get(mIdStr) || 0) + totalQty);
        }
      }
    }
  }

  const newMap = new Map<string, number>();
  for (const item of newItems) {
    if (item.type === 'InventoryProduct') {
      const idStr = item.item.toString();
      newMap.set(idStr, (newMap.get(idStr) || 0) + item.quantity);
    } else if (item.type === 'Service') {
      const idStr = item.item.toString();
      const svc = serviceMap.get(idStr);
      if (svc && Array.isArray(svc.materials)) {
        for (const m of svc.materials as any[]) {
          const mIdStr = await resolveMaterialInventoryId(m.product);
          if (!mIdStr) continue;
          const totalQty = item.quantity * (Number(m.quantity) || 1);
          newMap.set(mIdStr, (newMap.get(mIdStr) || 0) + totalQty);
        }
      }
    }
  }

  const allItemIds = new Set([...oldMap.keys(), ...newMap.keys()]);

  for (const itemId of allItemIds) {
    const oldQty = oldMap.get(itemId) || 0;
    const newQty = newMap.get(itemId) || 0;
    const diff = newQty - oldQty;

    if (diff > 0) {
      // DEDUCTING STOCK: Atomic conditional decrement to protect against simultaneous checkout races.
      // Only decrements if available stock is >= diff.
      const result = await prisma.inventoryProduct.updateMany({
        where: {
          id: itemId,
          quantity: { gte: diff },
        },
        data: {
          quantity: { decrement: diff },
        },
      });

      if (result.count === 0) {
        const product = await prisma.inventoryProduct.findUnique({
          where: { id: itemId },
          select: { quantity: true, product: true },
        });
        const available = product?.quantity ?? 0;
        const error: any = new Error(
          `Insufficient stock. Available: ${available}, Requested: ${diff}`
        );
        error.statusCode = 400;
        throw error;
      }
    } else if (diff < 0) {
      // RESTORING STOCK (e.g. bill item removed, reduced, or bill deleted)
      await prisma.inventoryProduct.update({
        where: { id: itemId },
        data: {
          quantity: { increment: Math.abs(diff) },
        },
      });
    }
  }
};

export const createBill = async (data: CreateBillPayload, createdBy: string) => {
  const isLinkedToOrder = Boolean(data.order || data.eventOrder || data.xeroxOrder);

  // Fetch linked order, department, and creator user in parallel
  const [order, eventOrder, xeroxOrder, dept, creatorUser] = await Promise.all([
    data.order ? Order.findById(data.order) : Promise.resolve(null),
    data.eventOrder ? EventOrder.findById(data.eventOrder) : Promise.resolve(null),
    data.xeroxOrder ? XeroxOrder.findById(data.xeroxOrder) : Promise.resolve(null),
    data.department ? Department.findById(data.department) : Promise.resolve(null),
    isLinkedToOrder ? User.findById(createdBy) : Promise.resolve(null),
  ]);

  if (data.order) {
    if (!order) throw new Error('Order not found');
    if (order.bill) throw new Error('Order is already billed');
  }
  if (data.eventOrder) {
    if (!eventOrder) throw new Error('Event order not found');
    if (eventOrder.bill) throw new Error('Event order is already billed');
  }
  if (data.xeroxOrder) {
    if (!xeroxOrder) throw new Error('Xerox order not found');
    if (xeroxOrder.bill) throw new Error('Xerox order is already billed');
  }
  if (data.department && !dept && data.paymentMethod === 'CREDIT' && !isLinkedToOrder) {
    throw new Error('Department not found');
  }

  // Validate shop ownership before mutating stock or saving the bill
  const linkedDoc = order || eventOrder || xeroxOrder;
  if (linkedDoc && creatorUser && creatorUser.role !== 'super_admin') {
    if (linkedDoc.shop && creatorUser.shop && linkedDoc.shop.toString() !== creatorUser.shop.toString()) {
      throw new Error('This order belongs to another shop');
    }
  }

  await adjustStockForBill([], data.items as any);

  // Determine initial status and approvalStatus
  let status = 'UNPAID';
  let approvalStatus: 'pending' | 'approved' | 'rejected' = 'approved';

  if (data.paymentMethod === 'CREDIT') {
    status = 'UNPAID';
    if (isLinkedToOrder) {
      approvalStatus = 'approved';
    } else {
      approvalStatus = 'pending';
    }
  } else {
    status = 'PAID';
    approvalStatus = 'approved';
  }

  if (dept && !data.branch && dept.branch) {
    data.branch = dept.branch.toString();
  }

  const bill = new Bill({
    ...data,
    status,
    approvalStatus,
    createdBy,
  });

  // Run totals pre-save trigger beforehand to know the bill total for credit validation
  bill.items = bill.items.map((item) => ({
    ...item,
    total: item.quantity * item.price,
  }));
  bill.subtotal = bill.items.reduce((sum, item) => sum + (item.total || 0), 0);
  bill.total = bill.subtotal - (bill.discount || 0) + (bill.tax || 0);

  await bill.save();

  // Run post-save credit & linked-order updates in parallel
  const postSaveOps: Promise<any>[] = [];

  if (data.paymentMethod === 'CREDIT' && dept && !isLinkedToOrder && approvalStatus === 'approved') {
    dept.outstandingCredit += bill.total;
    postSaveOps.push(
      applyCreditBalance(dept).then(() => dept.save())
    );
  }

  if (order) {
    if (!order.shop && creatorUser?.shop) {
      order.shop = creatorUser.shop as any;
    }
    order.bill = bill._id as any;
    order.status = 'ready_for_pickup';
    postSaveOps.push(order.save());
  }

  if (eventOrder) {
    if (!eventOrder.shop && creatorUser?.shop) {
      eventOrder.shop = creatorUser.shop as any;
    }
    eventOrder.bill = bill._id as any;
    eventOrder.status = 'ready_for_pickup';
    postSaveOps.push(eventOrder.save());
  }

  if (xeroxOrder) {
    if (!xeroxOrder.shop && creatorUser?.shop) {
      xeroxOrder.shop = creatorUser.shop as any;
    }
    xeroxOrder.bill = bill._id as any;
    xeroxOrder.status = 'ready_for_pickup';
    postSaveOps.push(xeroxOrder.save());
  }

  if (postSaveOps.length > 0) {
    await Promise.all(postSaveOps);
  }

  const updatedBill = await Bill.findById(bill._id);
  return enhanceBill(updatedBill!);
};

export const approveCreditBill = async (id: string, userId: string, remarks?: string) => {
  const bill = await Bill.findById(id);
  if (!bill) return null;
  if (bill.paymentMethod !== 'CREDIT' || bill.approvalStatus !== 'pending') {
    throw new Error('Bill is not a pending CREDIT bill');
  }

  bill.approvalStatus = 'approved';
  bill.approvedBy = userId;
  bill.approvedAt = new Date();
  if (remarks) bill.remarks = remarks;

  await bill.save();

  // Only apply credit on approval if this is a direct bill (not linked to an order)
  if (bill.department && !bill.order && !bill.eventOrder && !bill.xeroxOrder) {
    const deptId = typeof bill.department === 'object' ? (bill.department as any).id || (bill.department as any)._id : bill.department;
    const dept = await Department.findById(deptId);
    if (!dept) throw new Error('Department not found');

    dept.outstandingCredit += bill.total;
    await applyCreditBalance(dept);
    await dept.save();
  }

  const updatedBill = await Bill.findById(id);
  return enhanceBill(updatedBill!);
};

export const rejectCreditBill = async (id: string, userId: string, remarks?: string) => {
  const bill = await Bill.findById(id);
  if (!bill) return null;
  if (bill.paymentMethod !== 'CREDIT' || bill.approvalStatus !== 'pending') {
    throw new Error('Bill is not a pending CREDIT bill');
  }

  bill.approvalStatus = 'rejected';
  bill.approvedBy = userId;
  bill.approvedAt = new Date();
  if (remarks) bill.remarks = remarks;

  await bill.save();
  return enhanceBill(bill);
};

export interface BillUserContext {
  id?: string;
  role?: Role;
  department?: string;
  branch?: string;
  shop?: string;
}

export const getAllBills = async (
  queries: Record<string, unknown>,
  userContext?: BillUserContext | Role,
  options?: { createdBy?: string }
) => {
  let rawQuery: Record<string, any> = options?.createdBy ? { createdBy: options.createdBy } : {};

  const role: Role | undefined = typeof userContext === 'string' ? userContext : userContext?.role;
  const ctx: BillUserContext | undefined = typeof userContext === 'object' ? userContext : undefined;

  if (role === 'department_admin') {
    // Dept user should only get their department's bills, and only CREDIT bills (no CASH or UPI)
    let userDept = ctx?.department;
    if (!userDept && ctx?.id) {
      const dbUser = await User.findById(ctx.id);
      if (dbUser?.department) userDept = dbUser.department.toString();
    }

    delete queries.department;
    delete queries.paymentMethod;

    rawQuery = {
      ...rawQuery,
      department: userDept || '__NONE__',
      paymentMethod: 'CREDIT',
    };
  } else if (role === 'branch_admin' || role === 'manager') {
    // Branch user should only get their branch's bills, and only CREDIT bills (no CASH or UPI)
    let userBranch = ctx?.branch;
    if (!userBranch && ctx?.id) {
      const dbUser = await User.findById(ctx.id);
      if (dbUser?.branch) userBranch = dbUser.branch.toString();
    }

    delete queries.branch;
    delete queries.paymentMethod;

    if (userBranch) {
      const depts = await Department.find({ branch: userBranch });
      const deptIds = depts.map((d: any) => d._id.toString());

      rawQuery = {
        ...rawQuery,
        paymentMethod: 'CREDIT',
        OR: [
          { branch: userBranch },
          ...(deptIds.length > 0 ? [{ department: { in: deptIds } }] : []),
        ],
      };
    } else {
      rawQuery = {
        ...rawQuery,
        branch: '__NONE__',
        paymentMethod: 'CREDIT',
      };
    }
  } else if (role === 'shop_admin') {
    let userShop = ctx?.shop;
    if (!userShop && ctx?.id) {
      const dbUser = await User.findById(ctx.id);
      if (dbUser?.shop) userShop = dbUser.shop.toString();
    }
    rawQuery = {
      ...rawQuery,
      shop: userShop || '__NONE__',
    };
  }

  const result = await dynamicFilter(Bill, billFilterConfig, queries, {
    visibility: getVisibility(role),
    rawQuery: Object.keys(rawQuery).length > 0 ? rawQuery : undefined,
  });

  if (Array.isArray(result?.data) && result.data.length > 0) {
    const billIds = result.data.map((b: any) => b._id || b.id).filter(Boolean);
    if (billIds.length > 0) {
      const allItems = await prisma.billItem.findMany({
        where: { bill: { in: billIds } },
      });
      const itemsByBill = new Map<string, any[]>();
      for (const item of allItems) {
        const list = itemsByBill.get(item.bill) || [];
        list.push(item);
        itemsByBill.set(item.bill, list);
      }
      for (const b of result.data as any[]) {
        const id = b._id || b.id;
        b.items = itemsByBill.get(id) || [];
      }
    }
  }

  return result;
};

export const getBillById = async (id: string) => {
  const bill = await Bill.findById(id);
  if (!bill) return null;
  return enhanceBill(bill);
};


export const getBillsByDepartment = async (
  departmentId: string,
  queries: Record<string, unknown>,
  role?: Role
) => {
  return dynamicFilter(Bill, billFilterConfig, {...queries, full: true, status: 'UNPAID'}, {
    visibility: getVisibility(role),
    rawQuery: { department: departmentId },
  });
};

export const updateBill = async (id: string, data: UpdateBillPayload) => {
  const oldBill = await Bill.findById(id);
  if (!oldBill) return null;

  if (data.items) {
    await adjustStockForBill(oldBill.items, data.items as any);
  }

  const updated = await Bill.findByIdAndUpdate(id, data, UPDATE_OPTIONS);
  if (!updated) return null;

  if (
    updated.paymentMethod === 'CREDIT' &&
    updated.department &&
    oldBill.status !== updated.status
  ) {
    const dept = await Department.findById(updated.department);
    if (dept) {
      if (oldBill.status !== 'PAID' && updated.status === 'PAID') {
        dept.outstandingCredit = Math.max(0, (dept.outstandingCredit || 0) - (updated.total || 0));
        await dept.save();

        const billId = String((updated as any)._id || (updated as any).id || id);
        await new CreditPayment({
          amount: updated.total || 0,
          paymentMethod: 'CASH',
          remarks: `Cleared via Bill ${updated.code || billId}`,
          department: String(updated.department),
          paidBy: String((updated as any).createdBy || ''),
          bills: [billId],
        }).save();
      } else if (oldBill.status === 'PAID' && updated.status !== 'PAID') {
        dept.outstandingCredit = (dept.outstandingCredit || 0) + (updated.total || 0);
        await dept.save();
      }
    }
  }

  return enhanceBill(updated);
};

export const removeBill = async (id: string) => {
  const bill = await Bill.findById(id);
  if (!bill) return null;

  if (!bill.deleted) {
    await adjustStockForBill(bill.items, []);
  }

  const removed = await Bill.findByIdAndUpdate(id, SOFT_DELETE, { new: true });
  if (!removed) return null;
  return enhanceBill(removed);
};

export const retrieveBill = async (id: string) => {
  const bill = await Bill.findById(id);
  if (!bill) return null;

  if (bill.deleted) {
    await adjustStockForBill([], bill.items);
  }

  const retrieved = await Bill.findByIdAndUpdate(id, RETRIEVE, { new: true });
  if (!retrieved) return null;
  return enhanceBill(retrieved);
};

export const eraseBill = async (id: string) => {
  const bill = await Bill.findById(id);
  if (!bill) return null;

  if (!bill.deleted) {
    await adjustStockForBill(bill.items, []);
  }

  const erased = await Bill.findByIdAndDelete(id);
  if (!erased) return null;
  return enhanceBill(erased);
};

export const setBillActiveStatus = async (id: string, active: boolean) => {
  return Bill.findByIdAndUpdate(
    id,
    { ...(active ? { deleted: false, deletedAt: null } : { deleted: true, deletedAt: new Date() }) },
    { new: true }
  );
};

export const getDepartmentBillReport = async (
  departmentId: string,
  filters?: { from?: string; to?: string; status?: string }
) => {
  const dept = await Department.findById(departmentId);
  if (!dept) {
    throw new Error('Department not found');
  }

  let branchObj: any = null;
  if (dept.branch) {
    branchObj = await prisma.branch.findUnique({
      where: { id: String(dept.branch) },
    });
  }

  const whereClause: any = {
    deleted: false,
    OR: [
      { department: departmentId },
      { orderObj: { department: departmentId } },
      { eventOrderObj: { department: departmentId } },
      { xeroxOrderObj: { department: departmentId } },
    ],
  };

  if (filters?.status && filters.status !== 'ALL') {
    whereClause.status = filters.status;
  }

  if (filters?.from || filters?.to) {
    whereClause.createdAt = {
      ...(filters.from ? { gte: new Date(filters.from) } : {}),
      ...(filters.to ? { lte: new Date(filters.to) } : {}),
    };
  }

  const rawBills = await prisma.bill.findMany({
    where: whereClause,
    include: {
      items: true,
      shopObj: true,
      branchObj: true,
      departmentObj: true,
      createdByObj: {
        include: {
          shopObj: true,
        },
      },
      orderObj: true,
    },
    orderBy: { createdAt: 'desc' },
  });

  let totalBills = rawBills.length;
  let paidBillsCount = 0;
  let paidBillsTotal = 0;
  let unpaidBillsCount = 0;
  let unpaidBillsTotal = 0;
  let totalAmount = 0;
  let totalSubtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;
  let totalItemsCount = 0;

  const shopMap = new Map<string, any>();
  const itemMap = new Map<string, any>();

  const mappedBills = rawBills.map((b: any) => {
    const isPaid = b.status === 'PAID';
    if (isPaid) {
      paidBillsCount += 1;
      paidBillsTotal += b.total;
    } else {
      unpaidBillsCount += 1;
      unpaidBillsTotal += b.total;
    }
    totalAmount += b.total;
    totalSubtotal += b.subtotal;
    totalDiscount += b.discount;
    totalTax += b.tax;

    const shopName =
      b.shopObj?.name ||
      b.createdByObj?.shopObj?.name ||
      b.orderObj?.shopObj?.name ||
      'Central Xerox Store';
    const shopId =
      b.shop ||
      b.createdByObj?.shop ||
      b.orderObj?.shop ||
      'default-shop';

    let billItemsQty = 0;
    (b.items || []).forEach((item: any) => {
      const qty = item.quantity || 1;
      billItemsQty += qty;
      totalItemsCount += qty;

      const itemKey = `${item.name}-${item.type}`;
      if (!itemMap.has(itemKey)) {
        itemMap.set(itemKey, {
          name: item.name || 'Service Item',
          type: item.type === 'InventoryProduct' ? 'Product' : 'Service',
          totalQuantity: 0,
          totalAmount: 0,
          billCount: 0,
        });
      }
      const itemStat = itemMap.get(itemKey);
      itemStat.totalQuantity += qty;
      itemStat.totalAmount += item.total || qty * item.price;
      itemStat.billCount += 1;
    });

    if (!shopMap.has(shopId)) {
      shopMap.set(shopId, {
        shopId,
        shopName,
        billsCount: 0,
        itemsCount: 0,
        paidBillsCount: 0,
        paidAmount: 0,
        unpaidBillsCount: 0,
        unpaidAmount: 0,
        totalAmount: 0,
      });
    }
    const shopStat = shopMap.get(shopId);
    shopStat.billsCount += 1;
    shopStat.itemsCount += billItemsQty;
    if (isPaid) {
      shopStat.paidBillsCount += 1;
      shopStat.paidAmount += b.total;
    } else {
      shopStat.unpaidBillsCount += 1;
      shopStat.unpaidAmount += b.total;
    }
    shopStat.totalAmount += b.total;

    return {
      _id: b.id,
      code: b.code,
      createdAt: b.createdAt,
      shopName,
      status: b.status,
      paymentMethod: b.paymentMethod,
      subtotal: b.subtotal,
      discount: b.discount,
      tax: b.tax,
      total: b.total,
      itemsCount: billItemsQty,
      items: (b.items || []).map((i: any) => ({
        name: i.name,
        type: i.type,
        quantity: i.quantity,
        price: i.price,
        total: i.total,
      })),
    };
  });

  const shopBreakdown = Array.from(shopMap.values()).sort(
    (a, b) => b.totalAmount - a.totalAmount
  );
  const itemBreakdown = Array.from(itemMap.values()).sort(
    (a, b) => b.totalAmount - a.totalAmount
  );

  return {
    department: {
      _id: dept._id,
      name: dept.name,
      code: dept.code,
      creditBalance: dept.creditBalance || 0,
      outstandingCredit: dept.outstandingCredit || 0,
      branch: branchObj
        ? { _id: branchObj.id, name: branchObj.name, code: branchObj.code }
        : null,
    },
    filters: {
      from: filters?.from || null,
      to: filters?.to || null,
      status: filters?.status || 'ALL',
    },
    summary: {
      totalBills,
      paidBillsCount,
      paidBillsTotal,
      unpaidBillsCount,
      unpaidBillsTotal,
      totalAmount,
      totalSubtotal,
      totalDiscount,
      totalTax,
      totalItemsCount,
    },
    shopBreakdown,
    itemBreakdown,
    bills: mappedBills,
  };
};

