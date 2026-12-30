import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, renderHook, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

const { openModalMock, adminResetPasswordMock } = vi.hoisted(() => ({
  openModalMock: vi.fn(),
  adminResetPasswordMock: vi.fn().mockResolvedValue({ success: true }),
}));

vi.mock('@/core/contexts/ui.context', () => ({
  useUI: () => ({ openModal: openModalMock }),
}));

vi.mock('@/core/contexts/auth.context', () => ({
  useAuth: () => ({
    user: { _id: 'admin-1', role: 'super_admin' },
    adminResetPassword: adminResetPasswordMock,
  }),
}));

import { useBranchAdminModule } from '@/modules/branch-admin/branch-admin.module';
import { useDepartmentAdminModule } from '@/modules/department-admin/department-admin.module';
import { useManagerModule } from '@/modules/manager/manager.module';
import { useShopAdminModule } from '@/modules/shop-admin/shop-admin.module';
import { useStaffModule } from '@/modules/staff-admin/staff-admin.module';
import { ResetPassword as StaffResetPassword } from '@/modules/staff-admin/staff-admin.modal.component';
import { adminRoutes } from '@/core/router/admin.routes';
import { branchAdminRoutes } from '@/core/router/branch.routes';
import { departmentAdminRoutes } from '@/core/router/department.routes';
import { managerRoutes } from '@/core/router/manager.routes';
import { shopAdminRoutes } from '@/core/router/shop.routes';
import { staffRoutes } from '@/core/router/staff.routes';

const ROLE_MODULES = [
  { name: 'branch_admin', useModule: useBranchAdminModule, targetId: 'ba-1', targetName: 'Branch Admin 1' },
  { name: 'department_admin', useModule: useDepartmentAdminModule, targetId: 'da-1', targetName: 'Dept Admin 1' },
  { name: 'manager', useModule: useManagerModule, targetId: 'mgr-1', targetName: 'Manager 1' },
  { name: 'shop_admin', useModule: useShopAdminModule, targetId: 'sa-1', targetName: 'Shop Admin 1' },
  { name: 'staff', useModule: useStaffModule, targetId: 'st-1', targetName: 'Staff 1' },
];

describe('Reset Password across all admin/user roles', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each(ROLE_MODULES)(
    '$name passes target id, name, and submitFn(targetId, role, newPassword)',
    ({ name, useModule, targetId, targetName }) => {
      const { result } = renderHook(() => useModule());
      result.current.openResetPassword({ _id: targetId, name: targetName });

      expect(openModalMock).toHaveBeenCalledTimes(1);
      const [, props] = openModalMock.mock.calls[0];
      expect(props.id).toBe(targetId);
      expect(props.name).toBe(targetName);

      props.submitFn(props.id, 'Secret@123');
      expect(adminResetPasswordMock).toHaveBeenCalledWith(targetId, name, 'Secret@123');
    }
  );

  it.each(ROLE_MODULES)(
    '$name falls back cleanly when row uses `id` instead of `_id`',
    ({ name, useModule, targetId, targetName }) => {
      const { result } = renderHook(() => useModule());
      result.current.openResetPassword({ id: targetId, name: targetName });

      const [, props] = openModalMock.mock.calls[0];
      expect(props.id).toBe(targetId);
      props.submitFn(props.id, 'Secret@123');
      expect(adminResetPasswordMock).toHaveBeenCalledWith(targetId, name, 'Secret@123');
    }
  );

  it('submits the Staff ResetPassword modal with targetId, "staff" role, and newPassword', async () => {
    const user = userEvent.setup();
    const { result } = renderHook(() => useStaffModule());
    result.current.openResetPassword({ _id: 'st-99', name: 'Asha' });

    const [, modalProps] = openModalMock.mock.calls[0];
    const closeModal = vi.fn();
    render(<StaffResetPassword {...modalProps} closeModal={closeModal} />);

    expect(screen.getByText(/Set a new password for Asha/i)).toBeInTheDocument();

    await user.type(screen.getByLabelText('New Password'), 'ValidPass1');
    await user.type(screen.getByLabelText('Confirm Password'), 'ValidPass1');
    await user.click(screen.getByRole('button', { name: 'Reset Password' }));

    await waitFor(() => {
      expect(adminResetPasswordMock).toHaveBeenCalledWith('st-99', 'staff', 'ValidPass1');
      expect(closeModal).toHaveBeenCalled();
    });
  });

  it('defines a changepassword route for every role', () => {
    const allRoleRouters = [
      adminRoutes,
      branchAdminRoutes,
      departmentAdminRoutes,
      managerRoutes,
      shopAdminRoutes,
      staffRoutes,
    ];

    allRoleRouters.forEach((router) => {
      const expectedPath = `/${router.role}/changepassword`;
      const route = router.routes.find((r) => r.path === expectedPath);
      expect(route, `Missing route ${expectedPath}`).toBeDefined();
    });
  });
});
