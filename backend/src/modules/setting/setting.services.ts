import Setting from '@db/models/setting.model.ts';

const SETTINGS_CACHE_TTL_MS = 60_000;
const settingsCache = new Map<string, { value: any; expiresAt: number }>();

export const clearSettingsCache = () => {
  settingsCache.clear();
};

export const getSettings = async (shopId?: string | null) => {
  const cacheKey = shopId ? String(shopId) : '__global__';
  const cached = settingsCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }
  if (cached) {
    settingsCache.delete(cacheKey);
  }

  let settings = null;
  if (shopId) {
    settings = await Setting.findOne({ shop: String(shopId) });
  }

  // Fall back to global default settings
  if (!settings) {
    settings = await Setting.findOne({ shop: null });
  }

  // If still not found, check any existing setting
  if (!settings) {
    settings = await Setting.findOne({});
  }

  // Create initial default setting if none exists
  if (!settings) {
    settings = await new Setting({
      shop: null,
      srmCollegeEmail: 'srm.netevents@gmail.com',
      pdfTitle: 'THE REPROGRAPHICS CENTRE',
      pdfPaperSize: 'A5 Landscape',
      pdfMargin: 30,
      pdfLogoSize: 45,
      pdfCustomWidth: 80,
      pdfCustomHeight: 200,
    }).save();
  }

  settingsCache.set(cacheKey, {
    value: settings,
    expiresAt: Date.now() + SETTINGS_CACHE_TTL_MS,
  });
  return settings;
};

export const updateSettings = async (data: any, shopId?: string | null) => {
  const targetShop = shopId !== undefined ? shopId : (data.shop ?? null);
  const query = targetShop ? { shop: String(targetShop) } : { shop: null };
  const payload: any = { ...data };
  if (targetShop) {
    payload.shop = String(targetShop);
  } else {
    payload.shop = null;
  }

  const settings = await Setting.findOneAndUpdate(
    query,
    { $set: payload },
    { new: true, upsert: true }
  );
  clearSettingsCache();
  return settings;
};
