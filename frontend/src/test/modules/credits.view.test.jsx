import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';

const openModalMock = vi.fn();

vi.mock('@/core/contexts/ui.context', () => ({
  useUI: () => ({ openModal: openModalMock }),
}));

import { ViewBills } from '@/modules/credits/credits.modal.components';
import { modals as billModals } from '@/modules/bill/bill.modals';

describe('Credit Tracker ViewBills modal', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps department, paidBy, paymentMethod, summary totals, bill rows, and remarks', () => {
    const payment = {
      _id: 'cp-1',
      amount: 1500,
      paymentMethod: 'OTHER',
      otherPaymentMethod: 'neft',
      date: '2026-12-20T10:30:00.000Z',
      remarks: 'Cleared via NEFT batch',
      department: { _id: 'dept-1', name: 'Computer Science', code: 'CSE' },
      paidBy: { _id: 'user-1', name: 'Riya Sharma', login_id: 'SRM24001' },
      bills: [
        {
          id: 'bill-1',
          code: 'B-101',
          createdAt: '2026-12-18T09:00:00.000Z',
          createdBy: { name: 'Counter Staff' },
          status: 'PAID',
          total: 1200,
        },
      ],
    };

    render(<ViewBills payment={payment} closeModal={vi.fn()} />);

    expect(screen.getByText('Settlement Details: Computer Science')).toBeInTheDocument();
    expect(screen.getByText('NEFT')).toBeInTheDocument();
    expect(screen.getByText('Riya Sharma')).toBeInTheDocument();
    expect(screen.getByText('1,500 INR')).toBeInTheDocument();
    expect(screen.getAllByText('1,200 INR').length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText('300 INR')).toBeInTheDocument();
    expect(screen.getByText('B-101')).toBeInTheDocument();
    expect(screen.getByText('Counter Staff')).toBeInTheDocument();
    expect(screen.getByText('PAID')).toBeInTheDocument();
    expect(screen.getByText('Cleared via NEFT batch')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'View bill B-101' }));
    expect(openModalMock).toHaveBeenCalledWith(billModals.view, {
      bill: payment.bills[0],
    });
  });
});
