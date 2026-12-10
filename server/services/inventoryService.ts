import { DatabaseState, OrderItemRecord } from '../types/domain.js';
import { generateId } from '../utils/crypto.js';

export function emitInventoryNotifications(
  state: DatabaseState,
  productId: string,
  variantId: string
): void {
  const product = state.products.find((p) => p.id === productId);
  const variant = state.variants.find((v) => v.id === variantId);
  if (!product || !variant) return;

  const now = new Date().toISOString();

  if (variant.availableStock <= 0) {
    state.notifications.unshift({
      id: generateId('notif'),
      type: 'sold_out',
      title: `Sold Out: ${product.name}`,
      message: `Variant ${variant.sku} (${variant.name}) reached 0 available stock. Storefront purchase disabled.`,
      read: false,
      createdAt: now,
    });
    state.auditLogs.unshift({
      id: generateId('aud'),
      actorId: 'system',
      actorEmail: 'inventory@vespera.in',
      actorRole: 'system',
      action: 'INVENTORY_SOLD_OUT_AUTO',
      entityType: 'variant',
      entityId: variant.id,
      details: `${product.name} (${variant.sku}) automatically marked sold out at 0 stock.`,
      createdAt: now,
    });
  } else if (variant.availableStock <= variant.lowStockThreshold) {
    state.notifications.unshift({
      id: generateId('notif'),
      type: 'low_stock',
      title: `Low Stock Alert: ${product.name}`,
      message: `${variant.sku} has ${variant.availableStock} units remaining (threshold: ${variant.lowStockThreshold}).`,
      read: false,
      createdAt: now,
    });
  }
}

export function reserveInventoryForOrder(
  state: DatabaseState,
  items: { productId: string; variantId: string; quantity: number }[],
  orderNumber: string
): { ok: boolean; error?: string } {
  for (const item of items) {
    const product = state.products.find((p) => p.id === item.productId);
    const variant = state.variants.find(
      (v) => v.id === item.variantId && v.productId === item.productId
    );
    if (!product || product.status !== 'published') {
      return { ok: false, error: 'Selected product is unavailable for purchase.' };
    }
    if (
      product.scheduledLaunchAt &&
      new Date(product.scheduledLaunchAt).getTime() > Date.now()
    ) {
      return { ok: false, error: `${product.name} is coming soon and cannot be ordered yet.` };
    }
    if (!variant) {
      return { ok: false, error: `Selected variant not found for ${product.name}.` };
    }
    if (!variant.backordersEnabled && variant.availableStock < item.quantity) {
      return {
        ok: false,
        error:
          variant.availableStock <= 0
            ? `${product.name} (${variant.name}) is sold out.`
            : `Only ${variant.availableStock} unit(s) of ${product.name} (${variant.name}) remain.`,
      };
    }
  }

  const now = new Date().toISOString();
  for (const item of items) {
    const product = state.products.find((p) => p.id === item.productId)!;
    const variant = state.variants.find((v) => v.id === item.variantId)!;

    variant.availableStock = Math.max(0, variant.availableStock - item.quantity);
    variant.reservedStock += item.quantity;

    state.stockMovements.unshift({
      id: generateId('sm'),
      productId: product.id,
      productName: product.name,
      variantId: variant.id,
      variantSku: variant.sku,
      type: 'reserve',
      quantityDelta: -item.quantity,
      availableAfter: variant.availableStock,
      reservedAfter: variant.reservedStock,
      reason: `Reserved for checkout ${orderNumber}`,
      referenceId: orderNumber,
      actor: 'Checkout Reservation',
      createdAt: now,
    });
  }

  return { ok: true };
}

export function commitReservedInventory(
  state: DatabaseState,
  items: OrderItemRecord[],
  orderNumber: string
): void {
  const now = new Date().toISOString();
  for (const item of items) {
    const variant = state.variants.find((v) => v.id === item.variantId);
    if (!variant) continue;

    const releaseFromReserved = Math.min(variant.reservedStock, item.quantity);
    variant.reservedStock -= releaseFromReserved;
    variant.soldStock += item.quantity;

    state.stockMovements.unshift({
      id: generateId('sm'),
      productId: item.productId,
      productName: item.name,
      variantId: variant.id,
      variantSku: variant.sku,
      type: 'deduction',
      quantityDelta: -item.quantity,
      availableAfter: variant.availableStock,
      reservedAfter: variant.reservedStock,
      reason: `Order payment confirmed (${orderNumber})`,
      referenceId: orderNumber,
      actor: 'Payment Confirmation',
      createdAt: now,
    });

    emitInventoryNotifications(state, item.productId, variant.id);
  }
}

export function releaseReservedInventory(
  state: DatabaseState,
  items: OrderItemRecord[],
  orderNumber: string,
  reason: string
): void {
  const now = new Date().toISOString();
  for (const item of items) {
    const variant = state.variants.find((v) => v.id === item.variantId);
    if (!variant) continue;

    const releaseQty = Math.min(variant.reservedStock, item.quantity);
    if (releaseQty <= 0) continue;

    variant.reservedStock -= releaseQty;
    variant.availableStock += releaseQty;

    state.stockMovements.unshift({
      id: generateId('sm'),
      productId: item.productId,
      productName: item.name,
      variantId: variant.id,
      variantSku: variant.sku,
      type: 'release',
      quantityDelta: releaseQty,
      availableAfter: variant.availableStock,
      reservedAfter: variant.reservedStock,
      reason,
      referenceId: orderNumber,
      actor: 'Reservation Release',
      createdAt: now,
    });
  }
}
