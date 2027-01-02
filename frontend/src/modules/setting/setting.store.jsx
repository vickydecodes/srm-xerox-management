import { createStore } from '@/core/factory/entity.store';
import { apiRequest } from '@/core/api/api.request';
import { apiurls } from '@/core/api/api.urls';
import { notify as toast } from '@/core/contexts/toast.context';
import handleApiError from '@/core/errors/error.handler';

export const useSettingStore = createStore((set) => ({
  config: null,
  loading: false,

  fetchSettings: async (shopId) => {
    set({ loading: true });
    try {
      const sanitizedShopId = typeof shopId === 'string' ? shopId : (shopId?.shop || null);
      const res = await apiRequest('get', apiurls.settings.get.url(sanitizedShopId));
      set({ config: res.data, loading: false });
      return res.data;
    } catch (err) {
      handleApiError(err, 'Failed to fetch settings', { toast: true });
      set({ config: null, loading: false });
    }
  },

  updateSettings: async (payload, shopId) => {
    set({ loading: true });
    try {
      const dataToSend = {
        ...payload,
        shop: shopId !== undefined ? shopId : payload?.shop,
      };
      const res = await apiRequest('put', apiurls.settings.update.url(shopId), { data: dataToSend });
      set({ config: res.data, loading: false });
      toast.success('Settings updated successfully');
      return res.data;
    } catch (err) {
      handleApiError(err, 'Failed to update settings', { toast: true });
      set({ loading: false });
      throw err;
    }
  },
}));
