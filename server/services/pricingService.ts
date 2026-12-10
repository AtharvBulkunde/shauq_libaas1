import {
  CouponRecord,
  DatabaseState,
  ProductLabel,
  ProductRecord,
  ProductView,
  PromotionRecord,
} from '../types/domain.js';

export function isPromotionCurrentlyActive(promo: PromotionRecord, nowMs = Date.now()): boolean {
  if (!promo.active) return false;
  const start = new Date(promo.startsAt).getTime();
  const end = new Date(promo.expiresAt).getTime();
  return nowMs >= start && nowMs <= end;
}

export function getBestPromotionForProduct(
  product: ProductRecord,
  promotions: PromotionRecord[],
  nowMs = Date.now()
): { promotion?: PromotionRecord; discountPaise: number } {
  let bestPromo: PromotionRecord | undefined;
  let bestDiscount = 0;

  for (const promo of promotions) {
    if (!isPromotionCurrentlyActive(promo, nowMs)) continue;
    const applies =
      promo.scope === 'all' ||
      (promo.scope === 'category' && promo.targetIds.includes(product.categoryId)) ||
      (promo.scope === 'product' && promo.targetIds.includes(product.id));

    if (!applies) continue;

    let discount = 0;
    if (promo.discountType === 'percentage') {
      discount = Math.floor((product.sellingPaise * promo.discountValue) / 100);
      if (promo.maxDiscountPaise && discount > promo.maxDiscountPaise) {
        discount = promo.maxDiscountPaise;
      }
    } else {
      discount = promo.discountValue;
    }

    if (discount > bestDiscount) {
      bestDiscount = discount;
      bestPromo = promo;
    }
  }

  return {
    promotion: bestPromo,
    discountPaise: Math.min(bestDiscount, Math.max(0, product.sellingPaise - 100)),
  };
}

export function buildProductView(product: ProductRecord, state: DatabaseState): ProductView {
  const category = state.categories.find((c) => c.id === product.categoryId);
  const variants = state.variants.filter((v) => v.productId === product.id);

  const totalAvailableStock = variants.reduce((sum, v) => sum + v.availableStock, 0);
  const totalReservedStock = variants.reduce((sum, v) => sum + v.reservedStock, 0);
  const totalSoldStock = variants.reduce((sum, v) => sum + v.soldStock, 0);

  const isComingSoon =
    Boolean(product.scheduledLaunchAt && new Date(product.scheduledLaunchAt).getTime() > Date.now()) ||
    product.manualLabels.includes('COMING SOON');

  const isSoldOut = !isComingSoon && variants.length > 0 && totalAvailableStock <= 0;
  const isLowStock =
    !isComingSoon &&
    !isSoldOut &&
    variants.some((v) => v.availableStock > 0 && v.availableStock <= v.lowStockThreshold);

  const { promotion, discountPaise } = getBestPromotionForProduct(product, state.promotions);
  const effectiveSellingPaise = Math.max(100, product.sellingPaise - discountPaise);

  const discountPercent =
    product.mrpPaise > effectiveSellingPaise
      ? Math.round(((product.mrpPaise - effectiveSellingPaise) * 100) / product.mrpPaise)
      : 0;

  const computedLabels: ProductLabel[] = [];
  if (isComingSoon) {
    computedLabels.push('COMING SOON');
  } else if (isSoldOut) {
    computedLabels.push('SOLD OUT');
  } else {
    if (isLowStock) computedLabels.push('LIMITED STOCK');
    if (promotion || effectiveSellingPaise < product.mrpPaise) computedLabels.push('SALE');
    for (const lbl of product.manualLabels) {
      if (lbl !== 'SOLD OUT' && lbl !== 'OUT OF STOCK' && !computedLabels.includes(lbl)) {
        computedLabels.push(lbl);
      }
    }
  }

  const productReviews = state.reviews.filter((r) => r.productId === product.id);
  const ratingAverage =
    productReviews.length > 0
      ? Number(
          (
            productReviews.reduce((acc, r) => acc + r.rating, 0) / productReviews.length
          ).toFixed(1)
        )
      : 4.9;

  return {
    ...product,
    categoryName: category?.name || 'Collection',
    variants,
    effectiveSellingPaise,
    activePromotionTitle: promotion?.title,
    discountPercent,
    totalAvailableStock,
    totalReservedStock,
    totalSoldStock,
    isSoldOut,
    isLowStock,
    computedLabels,
    ratingAverage,
    reviewCount: productReviews.length,
  };
}

export function validateCouponForSubtotal(
  coupon: CouponRecord | undefined,
  subtotalPaise: number,
  nowMs = Date.now()
): { valid: boolean; discountPaise: number; reason?: string } {
  if (!coupon) {
    return { valid: false, discountPaise: 0, reason: 'Coupon code not found.' };
  }
  if (!coupon.active) {
    return { valid: false, discountPaise: 0, reason: 'This coupon is currently inactive.' };
  }
  const start = new Date(coupon.startsAt).getTime();
  const end = new Date(coupon.expiresAt).getTime();
  if (nowMs < start || nowMs > end) {
    return { valid: false, discountPaise: 0, reason: 'This coupon has expired or is not yet active.' };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return { valid: false, discountPaise: 0, reason: 'Coupon redemption limit reached.' };
  }
  if (subtotalPaise < coupon.minOrderPaise) {
    const minInr = Math.ceil(coupon.minOrderPaise / 100).toLocaleString('en-IN');
    return {
      valid: false,
      discountPaise: 0,
      reason: `Minimum order value of ₹${minInr} required for ${coupon.code}.`,
    };
  }

  let discount =
    coupon.discountType === 'percentage'
      ? Math.floor((subtotalPaise * coupon.discountValue) / 100)
      : coupon.discountValue;

  if (coupon.maxDiscountPaise && discount > coupon.maxDiscountPaise) {
    discount = coupon.maxDiscountPaise;
  }

  return {
    valid: true,
    discountPaise: Math.min(discount, Math.max(0, subtotalPaise - 100)),
  };
}
