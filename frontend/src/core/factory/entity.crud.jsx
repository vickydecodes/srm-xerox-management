import { notify as toast } from '@/core/contexts/toast.context';
import handleApiError from '@/core/errors/error.handler';
import { apiRequest } from '../api/api.request';
import { camelToTitle } from '../utils/helper.utils';

export const createCrud = ({ entity, urls, store, getRole }) => {
  const crud = {
    entity,
    __urls: urls,
  };

  const customtoasts = {
    setActiveStatus: (entity, res) =>
      res?.active
        ? `${camelToTitle(entity)} is now active`
        : `${camelToTitle(entity)} has been deactivated`,
    submit: () => "Order submitted for approval",
    branchApprove: (entity, res) => `Order successfully ${res?.branchAdminApproval?.status}`,
    superAdminApprove: (entity, res) => `Order successfully ${res?.superAdminApproval?.status}`,
    readyForPickup: () => "Order marked as ready for pickup",
    deliver: () => "Order marked as delivered",
    inProgress: () => "Order processing started",
    uploadProofs: () => "Proofs uploaded successfully",
    verifyProof: () => "Proof verification updated",
  };

  const defaultMessages = {
    create: 'created successfully',
    edit: 'updated successfully',
    delete: 'deleted successfully',
    erase: 'deleted permanently',
    retrieve: 'retrieved successfully',

  };

  const DOWNLOAD_KEYS = ['download', 'exportCsv', 'exportXlsx', 'exportPdf', 'exportMarksheetCsv'];
  const SET_KEYS = ['getAll'];
  const ADD_KEYS = ['create'];
  const UPDATE_KEYS = ['edit', 'setActiveStatus', 'toggleStatus', 'branchApprove', 'branchAdminApprove', 'superAdminApprove', 'submit', 'readyForPickup', 'deliver', 'inProgress', 'uploadProofs', 'verifyProof'];
  const DELETE_KEYS = ['delete'];
  const RETRIEVE_KEYS = ['retrieve'];
  const ERASE_KEYS = ['erase'];

  Object.entries(urls).forEach(([key, config]) => {
    const { method, url } = config;

    const loadingKey = SET_KEYS.includes(key)
      ? 'getAll'
      : ADD_KEYS.includes(key)
        ? 'create'
        : UPDATE_KEYS.includes(key)
          ? 'edit'
          : DELETE_KEYS.includes(key)
            ? 'delete'
            : 'global';

    crud[key] = async (...args) => {
      const lastArg = args[args.length - 1];
      const isOptions = lastArg && typeof lastArg === 'object' && lastArg.__options;

      const callOptions = isOptions ? lastArg.__options : {};
      if (isOptions) args.pop();

      store?.startLoading(loadingKey);

      try {
        const finalUrl = typeof url === 'function' ? url(...args) : url;
        const isBody = ['post', 'put', 'patch'].includes(method.toLowerCase());

        if (DOWNLOAD_KEYS.includes(key)) {
          const rawParams = args[0] || {};

          const { page, limit, ...exportParams } = rawParams;

          const cleanParams = Object.fromEntries(
            Object.entries(exportParams).filter(
              ([_, v]) =>
                v !== undefined && v !== null && typeof v !== 'function' && typeof v !== 'object'
            )
          );

          const response = await apiRequest('download', finalUrl, {
            params: cleanParams,
          });
          toast.success(`Downloaded: ${response}`);
          return;
        }

        let options = {};

        if (isBody) {
          const body = args[args.length - 1];
          if (body instanceof FormData) {
            options.data = body;
          } else if (Array.isArray(body)) {
            options.data = body;
          } else if (typeof body === 'object' && body !== null) {
            options.data = Object.fromEntries(Object.entries(body).filter(([_, v]) => v !== ''));
          }
        } else if (method.toLowerCase() === 'get' && args[0] && typeof args[0] === 'object') {
          options.params = args[0];
        }

        if (callOptions.force) {
          options.params = { ...options.params, force: true };
        }

        const res = await apiRequest(method, finalUrl, options);

        if (SET_KEYS.includes(key) && !callOptions.skipStore) {
          store.set(res.data || []);
          if (res.pagination) {
            store.setPagination(res.pagination);
          }
        }


        if (ADD_KEYS.includes(key) && !callOptions.skipStore) {
          store.add(res.data);
        }

        if (UPDATE_KEYS.includes(key)) {
          store.update(args[0], res.data);
          store?.setCurrent(res.data);
        }

        if (DELETE_KEYS.includes(key)) {
          const role = getRole?.();

          if (role !== 'super_admin' && role !== 'shop_admin' && role !== 'staff' && role !== 'branch_admin'&&role !== 'manager') {
            store.remove(args[0]);
          } else {
            store.update(args[0], { deleted: true, active: false });
          }
        }

        if (RETRIEVE_KEYS.includes(key)) {
          store.update(args[0], { deleted: false, active: true });
        }

        if (ERASE_KEYS.includes(key)) {
          store.remove(args[0]);
        }

        const shouldToast = callOptions.toast !== false;

        if (shouldToast) {

          const customMessage = customtoasts[key]?.(entity, res.data);
          const message =
            customMessage !== undefined && customMessage !== null
              ? customMessage
              : defaultMessages[key]
                ? `${camelToTitle(entity)} ${defaultMessages[key]}`
                : null;

          if (message) {
            toast.success(message);
          }
        }

        return res.data;
      } catch (err) {
        if (err.response?.data?.code === 'DEPENDENCY_CONFLICT') {
          toast.error(err.response.data.message, {
            duration: 8000,
            action: {
              label: 'Force Delete',
              onClick: () => crud[key](...args, { __options: { force: true } })
            }
          });
          throw err;
        }

        handleApiError(err, `Failed to ${key} ${entity}`, {
          toast: callOptions.error !== false,
        });

        throw err;
      } finally {
        store?.stopLoading(loadingKey);
      }
    };
  });

  return crud;
};
