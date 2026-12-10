import express, { Response } from 'express';
import { env } from '../config/environment.js';
import { db } from '../db/store.js';
import { AuthenticatedRequest, requireAdmin } from '../middleware/auth.js';
import { emitInventoryNotifications } from '../services/inventoryService.js';
import { buildProductView } from '../services/pricingService.js';
import { OrderStatus, ProductLabel, ProductStatus } from '../types/domain.js';
import {
  generateId,
  hashPassword,
  isPlainObject,
  sanitizeString,
  signAuthToken,
  verifyPassword,
} from '../utils/crypto.js';

export const adminRouter = express.Router();

// Check whether admin passcode is configured via env or already claimed in DB
adminRouter.get('/auth-status', (_req, res: Response) => {
  const state = db.getSnapshot();
  const envConfigured = Boolean(env.adminPasscode);
  const claimed = Boolean(state.adminCredentialHash);
  res.json({
    setupRequired: !envConfigured && !claimed,
    envOverrideActive: envConfigured,
  });
});

// One-time first-run admin credential claim (locked immediately once claimed or if env passcode is set)
adminRouter.post('/claim', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  if (env.adminPasscode) {
    res.status(403).json({ error: 'Administrator passcode is managed by environment secrets.' });
    return;
  }
  const email = sanitizeString(req.body.email, 120).toLowerCase() || 'admin@vespera-atelier.in';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (password.length < 8) {
    res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
    return;
  }

  const result = await db.mutate((state) => {
    if (state.adminCredentialHash) {
      return { locked: true as const };
    }
    state.adminCredentialHash = hashPassword(password);
    state.auditLogs.unshift({
      id: generateId('aud'),
      actorId: 'admin_primary',
      actorEmail: email,
      actorRole: 'admin',
      action: 'ADMIN_BOOTSTRAP_CLAIMED',
      entityType: 'security',
      entityId: 'admin_credential',
      details: 'Primary administrator credential initialized via first-run setup.',
      createdAt: new Date().toISOString(),
    });
    return { locked: false as const };
  });

  if (result.locked) {
    res.status(409).json({ error: 'Administrator account has already been claimed.' });
    return;
  }

  const token = signAuthToken({
    sub: 'admin_primary',
    email,
    role: 'admin',
    name: 'Operations Director',
  });

  res.status(201).json({
    token,
    admin: { email, role: 'admin', name: 'Operations Director' },
  });
});

// Admin Login
adminRouter.post('/login', (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const email = sanitizeString(req.body.email, 120).toLowerCase() || 'admin@vespera-atelier.in';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const state = db.getSnapshot();
  let valid = false;

  if (env.adminPasscode) {
    valid = password === env.adminPasscode;
  } else if (state.adminCredentialHash) {
    valid = verifyPassword(password, state.adminCredentialHash);
  }

  if (!valid) {
    res.status(401).json({ error: 'Invalid administrator credentials.' });
    return;
  }

  const token = signAuthToken({
    sub: 'admin_primary',
    email,
    role: 'admin',
    name: 'Operations Director',
  });

  res.json({
    token,
    admin: { email, role: 'admin', name: 'Operations Director' },
  });
});

// Protect all subsequent admin routes
adminRouter.use(requireAdmin);

function recordAudit(
  req: AuthenticatedRequest,
  action: string,
  entityType: string,
  entityId: string,
  details: string
): void {
  const state = db.getSnapshot();
  state.auditLogs.unshift({
    id: generateId('aud'),
    actorId: req.authUser?.sub || 'admin',
    actorEmail: req.authUser?.email || 'admin@vespera-atelier.in',
    actorRole: req.authUser?.role || 'admin',
    action,
    entityType,
    entityId,
    details,
    createdAt: new Date().toISOString(),
  });
}

// Dashboard Overview & Analytics
adminRouter.get('/overview', (_req, res: Response) => {
  const state = db.getSnapshot();
  const capturedOrders = state.orders.filter(
    (o) => o.paymentStatus === 'captured' || o.paymentStatus === 'partially_refunded'
  );
  const grossRevenuePaise = capturedOrders.reduce((acc, o) => acc + o.totalPaise, 0);
  const totalRefundedPaise = state.refunds.reduce((acc, r) => acc + r.amountPaise, 0);
  const netRevenuePaise = Math.max(0, grossRevenuePaise - totalRefundedPaise);

  const pendingOrdersCount = state.orders.filter((o) =>
    ['pending_payment', 'confirmed', 'packed'].includes(o.status)
  ).length;
  const completedOrdersCount = state.orders.filter((o) => o.status === 'delivered').length;

  const productViews = state.products.map((p) => buildProductView(p, state));
  const lowStockProducts = productViews.filter((p) => p.isLowStock);
  const soldOutProducts = productViews.filter((p) => p.isSoldOut);
  const bestsellingProducts = [...productViews]
    .sort((a, b) => b.totalSoldStock - a.totalSoldStock)
    .slice(0, 5);

  const paymentMethodTotals: Record<string, number> = {
    upi: 0,
    card: 0,
    netbanking: 0,
    wallet: 0,
  };
  for (const p of state.payments) {
    if (p.status === 'captured' || p.status === 'partially_refunded') {
      paymentMethodTotals[p.method] = (paymentMethodTotals[p.method] || 0) + p.amountPaise;
    }
  }

  // Daily revenue series over last 7 days
  const dailySeries: { label: string; revenuePaise: number; orders: number }[] = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400 * 1000);
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
    const dayOrders = state.orders.filter(
      (o) =>
        o.createdAt.slice(0, 10) === key &&
        (o.paymentStatus === 'captured' || o.paymentStatus === 'partially_refunded')
    );
    dailySeries.push({
      label,
      revenuePaise: dayOrders.reduce((s, o) => s + o.totalPaise, 0),
      orders: dayOrders.length,
    });
  }

  res.json({
    kpis: {
      netRevenuePaise,
      grossRevenuePaise,
      totalRefundedPaise,
      totalOrders: state.orders.length,
      pendingOrdersCount,
      completedOrdersCount,
      totalCustomers: state.users.filter((u) => u.role === 'customer').length,
      lowStockCount: lowStockProducts.length,
      soldOutCount: soldOutProducts.length,
      unreadNotifications: state.notifications.filter((n) => !n.read).length,
    },
    dailySeries,
    paymentMethodTotals,
    bestsellingProducts,
    lowStockProducts,
    soldOutProducts,
  });
});

// Admin Products List (includes hidden & archived)
adminRouter.get('/products', (_req, res: Response) => {
  const state = db.getSnapshot();
  res.json({
    products: state.products.map((p) => buildProductView(p, state)),
    categories: state.categories,
    priceHistory: state.priceHistory,
  });
});

// Create Product + Initial Variant
adminRouter.post('/products', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid product payload.' });
    return;
  }
  const name = sanitizeString(req.body.name, 120);
  const brand = sanitizeString(req.body.brand, 80) || 'Vespera Atelier';
  const categoryId = sanitizeString(req.body.categoryId, 64) || 'cat_objects';
  const sku = sanitizeString(req.body.sku, 40).toUpperCase() || `VSP-${Date.now().toString().slice(-4)}`;
  const shortDescription = sanitizeString(req.body.shortDescription, 200);
  const description = sanitizeString(req.body.description, 1500) || shortDescription;
  const materials = sanitizeString(req.body.materials, 200) || 'Architectural Stone & Brass';
  const dimensions = sanitizeString(req.body.dimensions, 120) || 'Custom Atelier Edition';
  const mrpPaise = Math.max(100, Math.round(Number(req.body.mrpPaise) || 100000));
  const sellingPaise = Math.max(100, Math.min(mrpPaise, Math.round(Number(req.body.sellingPaise) || mrpPaise)));
  const initialStock = Math.max(0, Math.round(Number(req.body.initialStock) || 0));
  const lowStockThreshold = Math.max(1, Math.round(Number(req.body.lowStockThreshold) || 5));

  if (name.length < 3 || shortDescription.length < 5) {
    res.status(400).json({ error: 'Product name and short description are required.' });
    return;
  }

  const slug =
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Math.floor(100 + Math.random() * 900);

  const created = await db.mutate((state) => {
    const nowIso = new Date().toISOString();
    const productId = generateId('prod');
    const product = {
      id: productId,
      sku,
      slug,
      name,
      brand,
      categoryId,
      shortDescription,
      description,
      materials,
      dimensions,
      origin: 'India Atelier',
      mrpPaise,
      sellingPaise,
      minAllowedPaise: Math.floor(sellingPaise * 0.6),
      imageUrl: '',
      galleryImages: [],
      visualKind: 'blueprint_vase' as const,
      status: 'published' as ProductStatus,
      manualLabels: ['NEW'] as ProductLabel[],
      featured: false,
      trending: false,
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    const variant = {
      id: generateId('var'),
      productId,
      sku: `${sku}-STD`,
      name: sanitizeString(req.body.variantName, 60) || 'Standard Edition',
      size: 'Standard',
      color: 'Atelier Finish',
      colorHex: '#8C7B6B',
      priceDeltaPaise: 0,
      availableStock: initialStock,
      reservedStock: 0,
      soldStock: 0,
      lowStockThreshold,
      minStockLevel: 2,
      backordersEnabled: false,
    };

    state.products.unshift(product);
    state.variants.push(variant);
    state.stockMovements.unshift({
      id: generateId('sm'),
      productId,
      productName: name,
      variantId: variant.id,
      variantSku: variant.sku,
      type: 'restock',
      quantityDelta: initialStock,
      availableAfter: initialStock,
      reservedAfter: 0,
      reason: 'Initial product creation stock',
      actor: req.authUser?.email || 'admin',
      createdAt: nowIso,
    });
    recordAudit(req, 'PRODUCT_CREATED', 'product', productId, `Created ${name} (${sku}) with ${initialStock} units.`);
    return buildProductView(product, state);
  });

  res.status(201).json({ product: created });
});

// Update Product Status (Publish / Hide / Archive / Restore)
adminRouter.patch('/products/:id/status', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const status = sanitizeString(req.body.status, 24) as ProductStatus;
  if (!['published', 'hidden', 'archived'].includes(status)) {
    res.status(400).json({ error: 'Invalid product status.' });
    return;
  }

  const updated = await db.mutate((state) => {
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) return null;
    const prev = product.status;
    product.status = status;
    product.updatedAt = new Date().toISOString();
    recordAudit(
      req,
      'PRODUCT_STATUS_CHANGE',
      'product',
      product.id,
      `${product.name}: ${prev} -> ${status}`
    );
    return buildProductView(product, state);
  });

  if (!updated) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.json({ product: updated });
});

// Update Product Price (Integer Paise + Price Floor Guardrail + Price History)
adminRouter.post('/products/:id/price', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const mrpPaise = Math.round(Number(req.body.mrpPaise));
  const sellingPaise = Math.round(Number(req.body.sellingPaise));
  const reason = sanitizeString(req.body.reason, 200) || 'Scheduled Price Revision';

  if (!Number.isFinite(mrpPaise) || !Number.isFinite(sellingPaise) || mrpPaise < 100 || sellingPaise < 100) {
    res.status(400).json({ error: 'Valid positive integer paise amounts required.' });
    return;
  }
  if (sellingPaise > mrpPaise) {
    res.status(400).json({ error: 'Selling price cannot exceed MRP.' });
    return;
  }

  const result = await db.mutate((state) => {
    const product = state.products.find((p) => p.id === req.params.id);
    if (!product) return { status: 404, error: 'Product not found.' };
    if (sellingPaise < product.minAllowedPaise) {
      return {
        status: 400,
        error: `Price floor safeguard: selling price cannot drop below ₹${(product.minAllowedPaise / 100).toLocaleString('en-IN')}.`,
      };
    }

    const nowIso = new Date().toISOString();
    state.priceHistory.unshift({
      id: generateId('ph'),
      productId: product.id,
      productName: product.name,
      previousMrpPaise: product.mrpPaise,
      newMrpPaise: mrpPaise,
      previousSellingPaise: product.sellingPaise,
      newSellingPaise: sellingPaise,
      reason,
      changedBy: req.authUser?.email || 'admin',
      changedAt: nowIso,
    });

    product.mrpPaise = mrpPaise;
    product.sellingPaise = sellingPaise;
    product.updatedAt = nowIso;

    recordAudit(
      req,
      'PRICE_UPDATE',
      'product',
      product.id,
      `${product.name}: Selling ₹${(sellingPaise / 100).toLocaleString('en-IN')}, MRP ₹${(mrpPaise / 100).toLocaleString('en-IN')} (${reason})`
    );
    return { status: 200, product: buildProductView(product, state) };
  });

  if (result.status !== 200) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.json({ product: result.product });
});

// Inventory Adjustment (Restock / Deduct / Threshold Update -> Auto Sold-Out & Restore)
adminRouter.post('/inventory/adjust', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const variantId = sanitizeString(req.body.variantId, 64);
  const delta = Math.round(Number(req.body.delta) || 0);
  const lowStockThreshold =
    req.body.lowStockThreshold !== undefined
      ? Math.max(0, Math.round(Number(req.body.lowStockThreshold)))
      : undefined;
  const reason = sanitizeString(req.body.reason, 200) || 'Manual Inventory Adjustment';

  const updated = await db.mutate((state) => {
    const variant = state.variants.find((v) => v.id === variantId);
    if (!variant) return null;
    const product = state.products.find((p) => p.id === variant.productId);
    if (!product) return null;

    if (lowStockThreshold !== undefined) {
      variant.lowStockThreshold = lowStockThreshold;
    }

    const nextStock = Math.max(0, variant.availableStock + delta);
    const actualDelta = nextStock - variant.availableStock;
    variant.availableStock = nextStock;

    state.stockMovements.unshift({
      id: generateId('sm'),
      productId: product.id,
      productName: product.name,
      variantId: variant.id,
      variantSku: variant.sku,
      type: actualDelta >= 0 ? 'restock' : 'adjustment',
      quantityDelta: actualDelta,
      availableAfter: variant.availableStock,
      reservedAfter: variant.reservedStock,
      reason,
      actor: req.authUser?.email || 'admin',
      createdAt: new Date().toISOString(),
    });

    emitInventoryNotifications(state, product.id, variant.id);
    recordAudit(
      req,
      'INVENTORY_ADJUST',
      'variant',
      variant.id,
      `${variant.sku} adjusted by ${actualDelta >= 0 ? `+${actualDelta}` : actualDelta} -> ${variant.availableStock} available (${reason})`
    );
    return buildProductView(product, state);
  });

  if (!updated) {
    res.status(404).json({ error: 'Variant not found.' });
    return;
  }
  res.json({ product: updated });
});

adminRouter.get('/stock-movements', (_req, res: Response) => {
  const state = db.getSnapshot();
  res.json({ stockMovements: state.stockMovements.slice(0, 100) });
});

// Promotions CRUD
adminRouter.get('/promotions', (_req, res: Response) => {
  const state = db.getSnapshot();
  res.json({ promotions: state.promotions, coupons: state.coupons });
});

adminRouter.post('/promotions', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const title = sanitizeString(req.body.title, 100);
  const description = sanitizeString(req.body.description, 240);
  const discountType: 'fixed' | 'percentage' =
    req.body.discountType === 'fixed' ? 'fixed' : 'percentage';
  const discountValue = Math.max(1, Math.round(Number(req.body.discountValue) || 10));
  const scope = ['all', 'category', 'product'].includes(String(req.body.scope))
    ? (String(req.body.scope) as 'all' | 'category' | 'product')
    : 'all';
  const targetIds = Array.isArray(req.body.targetIds)
    ? req.body.targetIds.map((t) => sanitizeString(t, 64)).filter(Boolean)
    : [];
  const startsAt = sanitizeString(req.body.startsAt, 40) || new Date().toISOString();
  const expiresAt =
    sanitizeString(req.body.expiresAt, 40) ||
    new Date(Date.now() + 7 * 86400 * 1000).toISOString();

  if (title.length < 3) {
    res.status(400).json({ error: 'Promotion title is required.' });
    return;
  }

  const created = await db.mutate((state) => {
    const promo = {
      id: generateId('promo'),
      title,
      description: description || `${title} promotional campaign`,
      discountType,
      discountValue,
      scope,
      targetIds,
      startsAt,
      expiresAt,
      active: true,
      stackable: true,
      labelBadge: 'SALE' as ProductLabel,
      createdAt: new Date().toISOString(),
    };
    state.promotions.unshift(promo);
    recordAudit(req, 'PROMOTION_CREATED', 'promotion', promo.id, `Created offer "${title}"`);
    return promo;
  });

  res.status(201).json({ promotion: created });
});

adminRouter.patch('/promotions/:id/toggle', async (req: AuthenticatedRequest, res: Response) => {
  const promo = await db.mutate((state) => {
    const found = state.promotions.find((p) => p.id === req.params.id);
    if (!found) return null;
    found.active = !found.active;
    recordAudit(
      req,
      'PROMOTION_TOGGLED',
      'promotion',
      found.id,
      `Offer "${found.title}" set to ${found.active ? 'active' : 'disabled'}`
    );
    return found;
  });
  if (!promo) {
    res.status(404).json({ error: 'Promotion not found.' });
    return;
  }
  res.json({ promotion: promo });
});

adminRouter.post('/coupons', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const code = sanitizeString(req.body.code, 24).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const description = sanitizeString(req.body.description, 160);
  const discountType: 'fixed' | 'percentage' =
    req.body.discountType === 'fixed' ? 'fixed' : 'percentage';
  const discountValue = Math.max(1, Math.round(Number(req.body.discountValue) || 10));
  const minOrderPaise = Math.max(0, Math.round(Number(req.body.minOrderPaise) || 0));

  if (code.length < 3) {
    res.status(400).json({ error: 'Coupon code must be at least 3 alphanumeric characters.' });
    return;
  }

  const created = await db.mutate((state) => {
    const coupon = {
      id: generateId('cpn'),
      code,
      description: description || `${code} discount`,
      discountType,
      discountValue,
      minOrderPaise,
      usageLimit: 500,
      usedCount: 0,
      startsAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
      active: true,
    };
    state.coupons.unshift(coupon);
    recordAudit(req, 'COUPON_CREATED', 'coupon', coupon.id, `Created coupon ${code}`);
    return coupon;
  });

  res.status(201).json({ coupon: created });
});

adminRouter.patch('/coupons/:id/toggle', async (req: AuthenticatedRequest, res: Response) => {
  const coupon = await db.mutate((state) => {
    const found = state.coupons.find((c) => c.id === req.params.id);
    if (!found) return null;
    found.active = !found.active;
    recordAudit(req, 'COUPON_TOGGLED', 'coupon', found.id, `Coupon ${found.code} ${found.active ? 'enabled' : 'disabled'}`);
    return found;
  });
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  res.json({ coupon });
});

// Orders & Fulfillment
adminRouter.get('/orders', (_req, res: Response) => {
  const state = db.getSnapshot();
  res.json({
    orders: state.orders,
    payments: state.payments,
    refunds: state.refunds,
    webhookEvents: state.webhookEvents.slice(0, 50),
  });
});

adminRouter.patch('/orders/:id/status', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const status = sanitizeString(req.body.status, 32) as OrderStatus;
  const trackingNumber = sanitizeString(req.body.trackingNumber, 64);
  const carrier = sanitizeString(req.body.carrier, 64);

  if (!['confirmed', 'packed', 'shipped', 'delivered', 'cancelled', 'returned'].includes(status)) {
    res.status(400).json({ error: 'Invalid order status.' });
    return;
  }

  const updated = await db.mutate((state) => {
    const order = state.orders.find((o) => o.id === req.params.id);
    if (!order) return null;
    const nowIso = new Date().toISOString();
    order.status = status;
    if (trackingNumber) order.trackingNumber = trackingNumber;
    if (carrier) order.carrier = carrier;
    order.updatedAt = nowIso;
    order.timeline.push({
      status: status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' '),
      note: trackingNumber
        ? `Updated to ${status} · ${carrier || 'Carrier'} (${trackingNumber})`
        : `Order status updated to ${status} by operations.`,
      timestamp: nowIso,
    });
    recordAudit(req, 'ORDER_STATUS_UPDATE', 'order', order.id, `${order.orderNumber} -> ${status}`);
    return order;
  });

  if (!updated) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  res.json({ order: updated });
});

// Refunds (Full or Partial, Optional Inventory Restoration)
adminRouter.post('/refunds', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const orderId = sanitizeString(req.body.orderId, 64);
  const amountPaise = Math.round(Number(req.body.amountPaise) || 0);
  const reason = sanitizeString(req.body.reason, 240) || 'Customer refund request approved';
  const restoreInventory = Boolean(req.body.restoreInventory);

  if (!orderId || amountPaise <= 0) {
    res.status(400).json({ error: 'Valid order ID and positive refund amount (paise) required.' });
    return;
  }

  const result = await db.mutate((state) => {
    const order = state.orders.find((o) => o.id === orderId);
    const payment = state.payments.find((p) => p.orderId === orderId);
    if (!order || !payment) return { status: 404, error: 'Order or payment record not found.' };
    if (payment.status !== 'captured' && payment.status !== 'partially_refunded') {
      return { status: 400, error: 'Only captured payments can be refunded.' };
    }

    const refundableRemaining = payment.amountPaise - payment.refundedPaise;
    if (amountPaise > refundableRemaining) {
      return {
        status: 400,
        error: `Refund exceeds remaining captured balance (₹${(refundableRemaining / 100).toLocaleString('en-IN')}).`,
      };
    }

    const nowIso = new Date().toISOString();
    payment.refundedPaise += amountPaise;
    const isFull = payment.refundedPaise >= payment.amountPaise;
    payment.status = isFull ? 'refunded' : 'partially_refunded';
    order.paymentStatus = payment.status;
    if (isFull) order.status = 'returned';
    order.updatedAt = nowIso;

    const refund = {
      id: generateId('rfnd'),
      orderId: order.id,
      orderNumber: order.orderNumber,
      paymentId: payment.id,
      razorpayRefundId: `rfnd_${generateId('')}`,
      amountPaise,
      type: (isFull ? 'full' : 'partial') as 'full' | 'partial',
      reason,
      restoreInventory,
      status: 'processed' as const,
      processedBy: req.authUser?.email || 'admin',
      createdAt: nowIso,
    };
    state.refunds.unshift(refund);

    if (restoreInventory) {
      for (const item of order.items) {
        const variant = state.variants.find((v) => v.id === item.variantId);
        if (!variant) continue;
        variant.availableStock += item.quantity;
        variant.soldStock = Math.max(0, variant.soldStock - item.quantity);
        state.stockMovements.unshift({
          id: generateId('sm'),
          productId: item.productId,
          productName: item.name,
          variantId: item.variantId,
          variantSku: item.sku,
          type: 'refund_restore',
          quantityDelta: item.quantity,
          availableAfter: variant.availableStock,
          reservedAfter: variant.reservedStock,
          reason: `Restored via refund ${refund.razorpayRefundId}`,
          referenceId: order.orderNumber,
          actor: req.authUser?.email || 'admin',
          createdAt: nowIso,
        });
      }
    }

    order.timeline.push({
      status: isFull ? 'Refunded' : 'Partially Refunded',
      note: `Refund of ₹${(amountPaise / 100).toLocaleString('en-IN')} processed (${refund.razorpayRefundId}).`,
      timestamp: nowIso,
    });

    recordAudit(
      req,
      'REFUND_PROCESSED',
      'refund',
      refund.id,
      `${order.orderNumber} refunded ₹${(amountPaise / 100).toLocaleString('en-IN')} (${refund.type})`
    );
    return { status: 201, refund, order, payment };
  });

  if (result.status !== 201) {
    res.status(result.status).json({ error: result.error });
    return;
  }
  res.status(201).json(result);
});

// Customers, Support Tickets, Notifications, Audit Logs
adminRouter.get('/operations', (_req, res: Response) => {
  const state = db.getSnapshot();
  const customers = state.users
    .filter((u) => u.role === 'customer')
    .map((u) => {
      const userOrders = state.orders.filter(
        (o) => o.userId === u.id || o.customerEmail.toLowerCase() === u.email.toLowerCase()
      );
      return {
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        ordersCount: userOrders.length,
        lifetimeSpendPaise: userOrders
          .filter((o) => o.paymentStatus === 'captured')
          .reduce((s, o) => s + o.totalPaise, 0),
        createdAt: u.createdAt,
      };
    });

  res.json({
    customers,
    supportTickets: state.supportTickets,
    notifications: state.notifications.slice(0, 50),
    auditLogs: state.auditLogs.slice(0, 100),
    settings: state.settings,
  });
});

adminRouter.post('/notifications/read', async (_req, res: Response) => {
  await db.mutate((state) => {
    state.notifications.forEach((n) => (n.read = true));
  });
  res.json({ ok: true });
});

adminRouter.patch('/support/:id/status', async (req: AuthenticatedRequest, res: Response) => {
  const status = sanitizeString(req.body?.status, 24);
  if (!['open', 'in_progress', 'resolved'].includes(status)) {
    res.status(400).json({ error: 'Invalid ticket status.' });
    return;
  }
  const ticket = await db.mutate((state) => {
    const found = state.supportTickets.find((t) => t.id === req.params.id);
    if (!found) return null;
    found.status = status as 'open' | 'in_progress' | 'resolved';
    recordAudit(req, 'SUPPORT_TICKET_UPDATE', 'support_ticket', found.id, `${found.ticketNumber} -> ${status}`);
    return found;
  });
  if (!ticket) {
    res.status(404).json({ error: 'Ticket not found.' });
    return;
  }
  res.json({ ticket });
});

// CSV Export with CSV-injection protection
function csvSafe(val: unknown): string {
  const raw = String(val ?? '');
  const escaped = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${escaped.replace(/"/g, '""')}"`;
}

adminRouter.get('/export/orders.csv', (req: AuthenticatedRequest, res: Response) => {
  const state = db.getSnapshot();
  recordAudit(req, 'EXPORT_ORDERS_CSV', 'report', 'orders', 'Exported orders ledger CSV.');
  const header = [
    'OrderNumber',
    'Date',
    'Customer',
    'Email',
    'OrderStatus',
    'PaymentStatus',
    'TotalINR',
    'Coupon',
    'RazorpayOrderId',
  ].join(',');
  const rows = state.orders.map((o) =>
    [
      csvSafe(o.orderNumber),
      csvSafe(o.createdAt),
      csvSafe(o.customerName),
      csvSafe(o.customerEmail),
      csvSafe(o.status),
      csvSafe(o.paymentStatus),
      csvSafe((o.totalPaise / 100).toFixed(2)),
      csvSafe(o.couponCode || ''),
      csvSafe(o.razorpayOrderId),
    ].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="vespera-orders-report.csv"');
  res.send([header, ...rows].join('\n'));
});
