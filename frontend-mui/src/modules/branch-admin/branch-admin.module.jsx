import { allow } from "@/core/utils/allow.util";
import { createCrud } from "@/core/factory/entity.crud";
import { useBranchAdminColumns } from "./branch-admin.columns";
import { modals } from "./branch-admin.modals";
import { useBranchAdminStore } from "./branch-admin.store";
import { useUI } from "@/core/contexts/ui.context";
import { apiurls } from "@/core/api/api.urls";
import { createEntityQueryActions } from "@/core/utils/entity.util";
import { useAuth } from "@/core/contexts/auth.context";

const ROLE = "branch_admin";

export const useBranchAdminModule = (exported) => {
  const { openModal } = useUI();

  const list = useBranchAdminStore((s) => s.list);
  const loading = useBranchAdminStore((s) => s.loading);
  const pagination = useBranchAdminStore((s) => s.pagination);
  const current = useBranchAdminStore((s) => s.current);

  const store = useBranchAdminStore();
  const { set, setCurrent, setQuery } = store;
  const { user, adminResetPassword } = useAuth();

  const { branch_admin } = apiurls;

  const crud = createCrud({
    entity: "Branch Admin",
    urls: branch_admin,
    store: store,
    getRole: () => user?.role || null,
  });

  const openView = (admin) => {
    return openModal(modals.view, { admin, exported });
  };

  const openCreate = () => {
    return openModal(modals.create, {
      submitFn: (formData) => crud.create({ ...formData, role: ROLE }),
      exported,
    });
  };

  const openEdit = (admin) => {
    return openModal(modals.edit, {
      admin,
      submitFn: (formData) => crud.edit(admin._id, formData), // ← admin._id
      exported,
    });
  };

  const openResetPassword = (admin) => {
    const adminId = admin._id || admin.id;
    return openModal(modals.resetPassword, {
      id: adminId,
      name: admin.name,
      submitFn: (targetId, newPassword) =>
        adminResetPassword(targetId, ROLE, newPassword),
      exported,
    });
  };

  const openDelete = (admin) => {
    return openModal(modals.delete, {
      id: admin._id,
      name: admin.name,
      submitFn: (id) => crud.delete(id),
      exported,
    });
  };

  const openErase = (id) => {
    return openModal(modals.erase, {
      id,
      submitFn: (id) => crud.erase(id),
      exported,
    });
  };

  const openRetrieve = (id) => {
    return openModal(modals.retrieve, {
      id,
      submitFn: (id) => crud.retrieve(id),
      exported,
    });
  };

  const openActiveStatus = (id, status) => {
    return openModal(modals.activeStatus, {
      id, // ← passed straight through from admin._id
      status,
      submitFn: (id, data) => crud.setActiveStatus(id, data),
      exported,
    });
  };

  const { fetch, reset,
    sortByColumn,
    presets,
    csv,
    xlsx,
    pdf,
    getQuery,
  } = createEntityQueryActions({
    crud,
    getQuery: () => useBranchAdminStore.getState().query,
    setQuery,
  });



  return {
    allow: {
      create: allow(['super_admin'], user?.role),
      update: allow(['super_admin'], user?.role),
      delete: allow(['super_admin'], user?.role),
    },
    get state() { return useBranchAdminStore.getState().list; },
    get loading() { return useBranchAdminStore.getState().loading; },
    get pagination() { return useBranchAdminStore.getState().pagination; },
    get current() { return useBranchAdminStore.getState().current; },
    set,
    setCurrent,
    useBranchAdminColumns,
    openView,
    openCreate,
    openEdit,
    openDelete,
    openErase,
    openRetrieve,
    openActiveStatus,
    openResetPassword,
    crud,
    fetch,
    reset,
    sortByColumn,
    filters: presets,
    csv,
    xlsx,
    pdf,
    getQuery,
  };
};
