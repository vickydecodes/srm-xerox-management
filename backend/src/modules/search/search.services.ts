import mongoose from 'mongoose';
import prisma from '@config/prisma.config.js';
import { multiModelDynamicFilter, MultiModelSearchConfig } from '@core/constants/multimodelfilter.constant.ts';
import InventoryProduct from '@db/models/inventory-product.model.ts';
import Service from '@db/models/service.model.ts';
import Product from '@db/models/product.model.ts';

import { FilterConfig } from '@core/constants/dynamicfilter.constant.ts';

// Strict configs for search to match ONLY by name and avoid description/code matches
const strictInventoryProductFilterConfig: FilterConfig<any> = {
  table: 'InventoryProduct',
  searchable: [] as string[],
  searchableRefs: [
    { field: 'product', delegate: 'product', matchOn: 'name' }
  ],
  filterable: ['active'],
  sortable: ['createdAt'],
  defaultSort: 'createdAt',
  enhanceRefs: ['product'],
};

const strictServiceFilterConfig: FilterConfig<any> = {
  table: 'Service',
  searchable: ['name'],
  filterable: ['active', 'deleted', 'isWorkOrder'],
  sortable: ['name'],
  defaultSort: 'name',
};

export const searchProducts = async (
  query: string,
  extraParams: Record<string, any> = {}
) => {
  const cleanQuery = query.trim().toLowerCase();

  const isServiceKeyword = ['service', 'services'].includes(cleanQuery);
  const isProductKeyword = ['product', 'products'].includes(cleanQuery);

  const isWorkOrderFilter =
    extraParams.orderType === 'WORK_ORDER' ||
    extraParams.isWorkOrder === true ||
    extraParams.isWorkOrder === 'true';

  const isXeroxOrderFilter =
    extraParams.orderType === 'XEROX_ORDER' ||
    extraParams.isWorkOrder === false ||
    extraParams.isWorkOrder === 'false';

  const queryProducts = !isServiceKeyword && !isWorkOrderFilter;
  const queryServices = !isProductKeyword;

  const configs: MultiModelSearchConfig[] = [];

  if (queryProducts) {
    configs.push({
      model: InventoryProduct,
      config: strictInventoryProductFilterConfig,
      type: 'InventoryProduct',
      options: {
        extras: {
          select: 'variants',
        },
      },
      mapFn: async (ip: any) => {
        const prod = typeof ip.product === 'object' && ip.product !== null
          ? ip.product
          : await Product.findById(ip.product);
        ip.product = prod;
        let resolvedVariant = null;
        if (ip.variant) {
          if (mongoose.Types.ObjectId.isValid(ip.variant)) {
            const variantObj = ip.product?.variants
              ? ip.product.variants.find((v: any) => String(v.id || v._id) === String(ip.variant))
              : null;
            resolvedVariant = variantObj ? variantObj.attributes : null;
          } else {
            // Legacy inline variant Map/Object
            resolvedVariant = ip.variant;
          }
        }

        return {
          _id: ip.id || ip._id,
          type: 'InventoryProduct',
          name: ip.product?.name || 'Unknown Product',
          price: ip.price,
          variant: resolvedVariant,
          quantity: ip.quantity,
          inventory: ip.inventory,
          code: ip.product?.code || '',
          details: ip,
        };
      },
    });
  }

  if (queryServices) {
    configs.push({
      model: Service,
      config: strictServiceFilterConfig,
      type: 'Service',
      mapFn: async (s: any) => {
        const rawSizes: any[] = Array.isArray(s.sizes) ? s.sizes : [];
        const normalizedSizes = rawSizes.map((sz: any) => {
          if (typeof sz === 'string') {
            return { size: sz, price: Number(s.price) || 0 };
          }
          return {
            size: String(sz?.size || ''),
            price: Number(sz?.price) || 0,
          };
        });

        let computedQty: number | null = null;
        if (Array.isArray(s.materials) && s.materials.length > 0) {
          const limits: number[] = [];
          for (const m of s.materials as any[]) {
            const rawId = typeof m?.product === 'object' ? (m.product?._id || m.product?.id) : m?.product;
            if (!rawId) continue;
            const ip = await prisma.inventoryProduct.findFirst({
              where: {
                OR: [{ id: String(rawId) }, { product: String(rawId) }],
                ...(extraParams.shop ? { shop: String(extraParams.shop) } : {}),
              },
              select: { quantity: true },
            });
            const perUnit = Number(m?.quantity) || 1;
            limits.push(Math.floor((ip?.quantity ?? 0) / perUnit));
          }
          if (limits.length > 0) {
            computedQty = Math.min(...limits);
          }
        }

        return {
          _id: s.id || s._id,
          type: 'Service',
          name: s.name,
          price: s.price,
          variant: null,
          quantity: computedQty,
          inventory: null,
          code: s.code || '',
          isWorkOrder: s.isWorkOrder ?? false,
          isCustomSize: s.isCustomSize ?? false,
          sizes: normalizedSizes,
          details: s,
        };
      },
    });
  }

  const isTypeQuery = isServiceKeyword || isProductKeyword;
  const filterParams: Record<string, any> = {
    ...extraParams,
    ...(isTypeQuery || !cleanQuery ? {} : { search: query }),
  };

  if (isWorkOrderFilter) {
    filterParams.isWorkOrder = true;
  } else if (isXeroxOrderFilter) {
    filterParams.isWorkOrder = false;
  }

  const results = await multiModelDynamicFilter(
    configs,
    filterParams,
    { visibility: 'active-only' }
  );


  if (isWorkOrderFilter) {
    return results.filter((item) => {
      return (
        item.type === 'Service' &&
        (item.isWorkOrder === true || item.details?.isWorkOrder === true)
      );
    });
  }

  if (isXeroxOrderFilter) {
    return results.filter((item) => {
      return !(item.isWorkOrder === true || item.details?.isWorkOrder === true);
    });
  }

  return results;
};
