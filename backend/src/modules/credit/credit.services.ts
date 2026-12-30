import CreditPayment from '@db/models/credit.model.ts';
import Department from '@db/models/department.model.ts';
import { dynamicFilter } from '@core/constants/dynamicfilter.constant.ts';

import {
  CreateCreditPaymentPayload,
  UpdateCreditPaymentPayload,
} from '@typings/credit.types.ts';

import {
  UPDATE_OPTIONS,
  toObjectId,
} from './credit.constants.ts';

import { enhanceCreditPayment } from './credit.util.ts';
import { creditPaymentFilterConfig } from './credit.filterconfig.ts';


export const createCreditPayment = async (
  data: CreateCreditPaymentPayload,
  paidBy: string
) => {
  const creditPayment = await new CreditPayment({
    ...data,
    department: toObjectId(data.department),
    bills: data.bills.map(toObjectId),
    paidBy: toObjectId(paidBy),
  }).save();

  return enhanceCreditPayment(creditPayment);
};


export const getAllCreditPayments = async (
  queries: Record<string, unknown>,
  user?: { role?: string; branch?: string; department?: string }
) => {
  let rawQuery: Record<string, any> | undefined;

  if (user?.role === 'branch_admin' || user?.role === 'manager') {
    const branchId = typeof user.branch === 'object' ? (user.branch as any)?._id || (user.branch as any)?.id : user.branch;
    if (branchId) {
      const depts = await Department.find({ branch: branchId });
      const deptIds = depts.map((d: any) => (d._id || d.id).toString());
      rawQuery = { department: { in: deptIds.length > 0 ? deptIds : ['__NONE__'] } };
    } else {
      rawQuery = { department: '__NONE__' };
    }
  } else if (user?.role === 'department_admin') {
    const deptId = typeof user.department === 'object' ? (user.department as any)?._id || (user.department as any)?.id : user.department;
    rawQuery = { department: deptId || '__NONE__' };
  }

  return dynamicFilter(
    CreditPayment,
    creditPaymentFilterConfig,
    queries,
    rawQuery ? { rawQuery } : undefined
  );
};


export const getCreditPaymentById = async (
  id: string
) => {
  const creditPayment = await CreditPayment.findById(id);
  if (!creditPayment) return null;
  return enhanceCreditPayment(creditPayment);
};


export const updateCreditPayment = async (
  id: string,
  data: UpdateCreditPaymentPayload
) => {
  const updated = await CreditPayment.findByIdAndUpdate(
    id,
    data,
    UPDATE_OPTIONS
  );

  if (!updated) return null;

  return enhanceCreditPayment(updated);
};