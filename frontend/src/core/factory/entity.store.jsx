import { useSyncExternalStore } from 'react';

export const createEntityStore = () => {
  const listeners = new Set();

  const set = (partial) => {
    const next = typeof partial === 'function' ? partial(state) : partial;
    if (next && typeof next === 'object') {
      state = { ...state, ...next };
      listeners.forEach((listener) => listener());
    }
  };

  let state = {
    list: [],
    current: null,

    loading: {
      global: false,
      getAll: false,
      create: false,
      edit: false,
      delete: false,
      retrieve: false,
      exportCsv: false,
      exportXlsx: false,
      exportPdf: false,
    },

    startLoading: (key) =>
      set((s) => ({
        loading: {
          ...s.loading,
          [key]: true,
          global: true,
        },
      })),

    stopLoading: (key) =>
      set((s) => {
        const updated = { ...s.loading, [key]: false };
        const stillLoading = Object.entries(updated)
          .filter(([k]) => k !== 'global')
          .some(([, v]) => v === true);

        return { loading: { ...updated, global: stillLoading } };
      }),

    pagination: {
      page: 1,
      limit: 10,
      total: 0,
      pages: 1,
      hasNext: false,
      hasPrev: false,
    },

    query: {
      page: 1,
      limit: 10,
      sortBy: null,
      order: null,
    },

    setQuery: (q) =>
      set((s) => ({
        query: {
          ...s.query,
          ...q,
        },
      })),

    replaceQuery: (q) =>
      set({
        query: q,
      }),

    resetQuery: () =>
      set({
        query: {
          page: 1,
          limit: 10,
          sortBy: null,
          order: null,
        },
      }),

    set: (items) => set({ list: items }),

    add: (item) =>
      set((s) => ({
        list: [...s.list, item],
      })),

    update: (id, updated) =>
      set((s) => ({
        list: s.list.map((i) => (i._id === id ? { ...i, ...updated } : i)),
      })),

    remove: (id) =>
      set((s) => ({
        list: s.list.filter((i) => i._id !== id),
      })),

    setPagination: (pagination) =>
      set({
        pagination: {
          page: pagination.page || 1,
          limit: pagination.limit || 10,
          total: pagination.total || 0,
          pages: pagination.pages || 1,
          hasNext: pagination.hasNext || false,
          hasPrev: pagination.hasPrev || false,
        },
      }),

    setCurrent: (entity) => set({ current: entity }),
    clearCurrent: () => set({ current: null }),
  };

  const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };

  const useStore = (selector = (s) => s) =>
    useSyncExternalStore(
      subscribe,
      () => selector(state),
      () => selector(state)
    );

  useStore.getState = () => state;
  useStore.setState = set;

  return useStore;
};
