import express, { Response } from 'express';
import { env } from '../config/environment.js';
import { db } from '../db/store.js';
import { attachOptionalAuth, AuthenticatedRequest, requireAuth } from '../middleware/auth.js';
import {
  commitReservedInventory,
  releaseReservedInventory,
  reserveInventoryForOrder,
} from '../services/inventoryService.js';
import {
  buildProductView,
  isPromotionCurrentlyActive,
  validateCouponForSubtotal,
} from '../services/pricingService.js';
import {
  createRazorpayGatewayOrder,
  generateSandboxAuthorizedPaymentProof,
  verifyGatewayPaymentProof,
  verifyGatewayWebhook,
} from '../services/razorpayService.js';
import { Address, OrderItemRecord, OrderRecord, PaymentMethod } from '../types/domain.js';
import {
  generateId,
  hashPassword,
  isPlainObject,
  sanitizeString,
  signAuthToken,
  verifyPassword,
} from '../utils/crypto.js';

export const storeRouter = express.Router();

storeRouter.use(attachOptionalAuth);

// Public health check
storeRouter.get('/health', (_req, res: Response) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Storefront bootstrap payload
storeRouter.get('/bootstrap', (_req, res: Response) => {
  const state = db.getSnapshot();
  const published = state.products
    .filter((p) => p.status === 'published')
    .map((p) => buildProductView(p, state));

  const activePromotions = state.promotions.filter((p) => isPromotionCurrentlyActive(p));
  const activeCoupons = state.coupons
    .filter((c) => c.active && new Date(c.expiresAt).getTime() > Date.now())
    .map((c) => ({
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderPaise: c.minOrderPaise,
    }));

  res.json({
    storeName: state.settings.storeName,
    categories: state.categories,
    products: published,
    promotions: activePromotions,
    coupons: activeCoupons,
    settings: {
      freeShippingThresholdPaise: state.settings.freeShippingThresholdPaise,
      standardShippingPaise: state.settings.standardShippingPaise,
      gstRatePercent: state.settings.gstRatePercent,
      reservationWindowMinutes: state.settings.reservationWindowMinutes,
    },
    razorpayMode: env.razorpayIsLiveConfigured ? 'live' : 'sandbox',
  });
});

// Product filtering & sorting
storeRouter.get('/products', (req, res: Response) => {
  const state = db.getSnapshot();
  const categorySlug = sanitizeString(req.query.category, 64);
  const search = sanitizeString(req.query.search, 120).toLowerCase();
  const availability = sanitizeString(req.query.availability, 32);
  const sort = sanitizeString(req.query.sort, 32) || 'featured';

  let list = state.products
    .filter((p) => p.status === 'published')
    .map((p) => buildProductView(p, state));

  if (categorySlug && categorySlug !== 'all') {
    const cat = state.categories.find((c) => c.slug === categorySlug);
    if (cat) list = list.filter((p) => p.categoryId === cat.id);
  }

  if (search) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        p.brand.toLowerCase().includes(search) ||
        p.shortDescription.toLowerCase().includes(search) ||
        p.sku.toLowerCase().includes(search)
    );
  }

  if (availability === 'in_stock') {
    list = list.filter((p) => !p.isSoldOut && !p.computedLabels.includes('COMING SOON'));
  } else if (availability === 'limited') {
    list = list.filter((p) => p.isLowStock);
  } else if (availability === 'sold_out') {
    list = list.filter((p) => p.isSoldOut);
  }

  if (sort === 'price_asc') {
    list.sort((a, b) => a.effectiveSellingPaise - b.effectiveSellingPaise);
  } else if (sort === 'price_desc') {
    list.sort((a, b) => b.effectiveSellingPaise - a.effectiveSellingPaise);
  } else if (sort === 'newest') {
    list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } else {
    list.sort((a, b) => Number(b.featured) - Number(a.featured));
  }

  res.json({ products: list });
});

// Product detail with reviews & price history
storeRouter.get('/products/:slug', (req, res: Response) => {
  const state = db.getSnapshot();
  const slug = sanitizeString(req.params.slug, 120);
  const product = state.products.find(
    (p) => (p.slug === slug || p.id === slug) && p.status === 'published'
  );
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const view = buildProductView(product, state);
  const reviews = state.reviews.filter((r) => r.productId === product.id);
  const priceHistory = state.priceHistory.filter((ph) => ph.productId === product.id);
  const related = state.products
    .filter((p) => p.status === 'published' && p.id !== product.id)
    .slice(0, 3)
    .map((p) => buildProductView(p, state));

  res.json({ product: view, reviews, priceHistory, related });
});

// Customer Registration
storeRouter.post('/auth/register', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid request payload.' });
    return;
  }
  const name = sanitizeString(req.body.name, 80);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const phone = sanitizeString(req.body.phone, 24);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (name.length < 2 || !email.includes('@') || password.length < 6) {
    res.status(400).json({ error: 'Provide a valid name, email, and password (min 6 characters).' });
    return;
  }

  const result = await db.mutate((state) => {
    if (state.users.some((u) => u.email.toLowerCase() === email)) {
      return { conflict: true as const };
    }
    const user = {
      id: generateId('usr'),
      name,
      email,
      phone,
      role: 'customer' as const,
      passwordHash: hashPassword(password),
      addresses: [],
      wishlistProductIds: [],
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    return { conflict: false as const, user };
  });

  if (result.conflict) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const token = signAuthToken({
    sub: result.user.id,
    email: result.user.email,
    role: result.user.role,
    name: result.user.name,
  });

  res.status(201).json({
    token,
    user: {
      id: result.user.id,
      name: result.user.name,
      email: result.user.email,
      phone: result.user.phone,
      role: result.user.role,
      addresses: result.user.addresses,
      wishlistProductIds: result.user.wishlistProductIds,
    },
  });
});

// Customer Login
storeRouter.post('/auth/login', (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid request payload.' });
    return;
  }
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  const state = db.getSnapshot();
  const user = state.users.find((u) => u.email.toLowerCase() === email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
    name: user.name,
  });

  res.json({
    token,
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      addresses: user.addresses,
      wishlistProductIds: user.wishlistProductIds,
    },
  });
});

// Get Current Customer Profile
storeRouter.get('/auth/me', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const state = db.getSnapshot();
  const user = state.users.find((u) => u.id === req.authUser?.sub);
  if (!user) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  res.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role,
      addresses: user.addresses,
      wishlistProductIds: user.wishlistProductIds,
    },
  });
});

// Save Address
storeRouter.post('/auth/addresses', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const address: Address = {
    id: generateId('addr'),
    label: sanitizeString(req.body.label, 40) || 'Home',
    fullName: sanitizeString(req.body.fullName, 80),
    phone: sanitizeString(req.body.phone, 24),
    line1: sanitizeString(req.body.line1, 160),
    line2: sanitizeString(req.body.line2, 160),
    city: sanitizeString(req.body.city, 80),
    state: sanitizeString(req.body.state, 80),
    postalCode: sanitizeString(req.body.postalCode, 16),
    country: sanitizeString(req.body.country, 60) || 'India',
    isDefault: Boolean(req.body.isDefault),
  };

  if (!address.fullName || !address.line1 || !address.city || !address.postalCode) {
    res.status(400).json({ error: 'Please complete all required address fields.' });
    return;
  }

  const updated = await db.mutate((state) => {
    const user = state.users.find((u) => u.id === req.authUser?.sub);
    if (!user) return null;
    if (address.isDefault || user.addresses.length === 0) {
      user.addresses.forEach((a) => (a.isDefault = false));
      address.isDefault = true;
    }
    user.addresses.push(address);
    return user.addresses;
  });

  if (!updated) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.status(201).json({ addresses: updated });
});

// Toggle Wishlist item
storeRouter.post('/auth/wishlist', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const productId = sanitizeString(req.body.productId, 64);
  const result = await db.mutate((state) => {
    const user = state.users.find((u) => u.id === req.authUser?.sub);
    if (!user) return null;
    if (user.wishlistProductIds.includes(productId)) {
      user.wishlistProductIds = user.wishlistProductIds.filter((id) => id !== productId);
    } else {
      user.wishlistProductIds.push(productId);
    }
    return user.wishlistProductIds;
  });
  if (!result) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  res.json({ wishlistProductIds: result });
});

// Post a product review
storeRouter.post('/products/:id/reviews', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const productId = sanitizeString(req.params.id, 64);
  const rating = Math.min(5, Math.max(1, Math.round(Number(req.body.rating) || 5)));
  const title = sanitizeString(req.body.title, 120);
  const comment = sanitizeString(req.body.comment, 600);

  if (title.length < 3 || comment.length < 6) {
    res.status(400).json({ error: 'Please write a headline and brief review.' });
    return;
  }

  const created = await db.mutate((state) => {
    const product = state.products.find((p) => p.id === productId);
    if (!product) return null;
    const hasPurchased = state.orders.some(
      (o) =>
        o.userId === req.authUser?.sub &&
        o.paymentStatus === 'captured' &&
        o.items.some((i) => i.productId === productId)
    );
    const review = {
      id: generateId('rev'),
      productId,
      userId: req.authUser!.sub,
      userName: req.authUser!.name,
      rating,
      title,
      comment,
      verifiedPurchase: hasPurchased,
      createdAt: new Date().toISOString(),
    };
    state.reviews.unshift(review);
    return review;
  });

  if (!created) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  res.status(201).json({ review: created });
});

// Validate coupon code server-side
storeRouter.post('/coupons/validate', (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const code = sanitizeString(req.body.code, 32).toUpperCase();
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const state = db.getSnapshot();

  let subtotalPaise = 0;
  for (const rawItem of items) {
    if (!isPlainObject(rawItem)) continue;
    const product = state.products.find((p) => p.id === rawItem.productId && p.status === 'published');
    const variant = state.variants.find((v) => v.id === rawItem.variantId);
    const qty = Math.max(1, Math.min(20, Math.floor(Number(rawItem.quantity) || 1)));
    if (!product || !variant) continue;
    const view = buildProductView(product, state);
    subtotalPaise += (view.effectiveSellingPaise + variant.priceDeltaPaise) * qty;
  }

  const coupon = state.coupons.find((c) => c.code.toUpperCase() === code);
  const check = validateCouponForSubtotal(coupon, subtotalPaise);
  if (!check.valid) {
    res.status(400).json({ error: check.reason });
    return;
  }
  res.json({
    valid: true,
    code: coupon!.code,
    discountPaise: check.discountPaise,
    description: coupon!.description,
  });
});

// Create Checkout Order + Atomic Stock Reservation + Server-side Razorpay Order
storeRouter.post('/checkout/create-order', async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid checkout payload.' });
    return;
  }

  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  const customerName = sanitizeString(req.body.customerName, 80);
  const customerEmail = sanitizeString(req.body.customerEmail, 120).toLowerCase();
  const customerPhone = sanitizeString(req.body.customerPhone, 24);
  const couponCode = sanitizeString(req.body.couponCode, 32).toUpperCase();
  const rawAddr = isPlainObject(req.body.shippingAddress) ? req.body.shippingAddress : null;

  if (!customerName || !customerEmail.includes('@') || !customerPhone || !rawAddr) {
    res.status(400).json({ error: 'Complete customer and shipping details are required.' });
    return;
  }

  const shippingAddress: Address = {
    id: generateId('addr'),
    label: sanitizeString(rawAddr.label, 32) || 'Shipping',
    fullName: sanitizeString(rawAddr.fullName, 80) || customerName,
    phone: sanitizeString(rawAddr.phone, 24) || customerPhone,
    line1: sanitizeString(rawAddr.line1, 160),
    line2: sanitizeString(rawAddr.line2, 160),
    city: sanitizeString(rawAddr.city, 80),
    state: sanitizeString(rawAddr.state, 80),
    postalCode: sanitizeString(rawAddr.postalCode, 16),
    country: 'India',
    isDefault: false,
  };

  if (!shippingAddress.line1 || !shippingAddress.city || !shippingAddress.postalCode) {
    res.status(400).json({ error: 'Valid street address, city, and postal code are required.' });
    return;
  }

  const normalizedItems = rawItems
    .filter((i): i is Record<string, unknown> => isPlainObject(i))
    .map((i) => ({
      productId: sanitizeString(i.productId, 64),
      variantId: sanitizeString(i.variantId, 64),
      quantity: Math.max(1, Math.min(20, Math.floor(Number(i.quantity) || 1))),
    }));

  if (normalizedItems.length === 0) {
    res.status(400).json({ error: 'Invalid bag items.' });
    return;
  }

  const orderNumber = `VSP-2026-${1044 + db.getSnapshot().orders.length}`;

  const prep = await db.mutate((state) => {
    const reservation = reserveInventoryForOrder(state, normalizedItems, orderNumber);
    if (!reservation.ok) {
      return { ok: false as const, error: reservation.error || 'Inventory unavailable.' };
    }

    const orderItems: OrderItemRecord[] = [];
    let mrpSubtotalPaise = 0;
    let effectiveSubtotalPaise = 0;

    for (const item of normalizedItems) {
      const product = state.products.find((p) => p.id === item.productId)!;
      const variant = state.variants.find((v) => v.id === item.variantId)!;
      const view = buildProductView(product, state);
      const unitMrp = product.mrpPaise + variant.priceDeltaPaise;
      const unitPrice = view.effectiveSellingPaise + variant.priceDeltaPaise;
      const lineTotal = unitPrice * item.quantity;

      mrpSubtotalPaise += unitMrp * item.quantity;
      effectiveSubtotalPaise += lineTotal;

      orderItems.push({
        productId: product.id,
        variantId: variant.id,
        sku: variant.sku,
        name: product.name,
        variantLabel: variant.name,
        imageUrl: product.imageUrl,
        visualKind: product.visualKind,
        quantity: item.quantity,
        mrpPaise: unitMrp,
        unitPricePaise: unitPrice,
        lineTotalPaise: lineTotal,
      });
    }

    const promotionDiscountPaise = Math.max(0, mrpSubtotalPaise - effectiveSubtotalPaise);

    let couponDiscountPaise = 0;
    let appliedCouponCode: string | undefined;
    if (couponCode) {
      const coupon = state.coupons.find((c) => c.code.toUpperCase() === couponCode);
      const check = validateCouponForSubtotal(coupon, effectiveSubtotalPaise);
      if (!check.valid) {
        releaseReservedInventory(state, orderItems, orderNumber, 'Coupon validation failed');
        return { ok: false as const, error: check.reason || 'Invalid coupon.' };
      }
      couponDiscountPaise = check.discountPaise;
      appliedCouponCode = coupon!.code;
      coupon!.usedCount += 1;
    }

    const discountedMerchandisePaise = Math.max(100, effectiveSubtotalPaise - couponDiscountPaise);
    const shippingPaise =
      discountedMerchandisePaise >= state.settings.freeShippingThresholdPaise
        ? 0
        : state.settings.standardShippingPaise;

    // GST is inclusive in luxury retail pricing; recorded explicitly for Tax Invoice breakdown
    const taxPaise = Math.round(
      (discountedMerchandisePaise * state.settings.gstRatePercent) /
        (100 + state.settings.gstRatePercent)
    );
    const totalPaise = discountedMerchandisePaise + shippingPaise;
    const nowIso = new Date().toISOString();
    const reservationExpiresAt = new Date(
      Date.now() + state.settings.reservationWindowMinutes * 60 * 1000
    ).toISOString();

    const order: OrderRecord = {
      id: generateId('ord'),
      orderNumber,
      userId: req.authUser?.sub,
      customerName,
      customerEmail,
      customerPhone,
      shippingAddress,
      items: orderItems,
      subtotalPaise: effectiveSubtotalPaise,
      promotionDiscountPaise,
      couponDiscountPaise,
      couponCode: appliedCouponCode,
      taxPaise,
      shippingPaise,
      totalPaise,
      currency: 'INR',
      status: 'pending_payment',
      paymentStatus: 'unpaid',
      razorpayOrderId: '',
      reservationExpiresAt,
      timeline: [
        {
          status: 'Order Placed',
          note: `Inventory reserved for ${state.settings.reservationWindowMinutes} minutes awaiting Razorpay capture.`,
          timestamp: nowIso,
        },
      ],
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    state.orders.unshift(order);
    return { ok: true as const, order };
  });

  if (!prep.ok) {
    res.status(409).json({ error: prep.error });
    return;
  }

  const gatewayOrder = await createRazorpayGatewayOrder(
    prep.order.totalPaise,
    prep.order.orderNumber
  );

  await db.mutate((state) => {
    const order = state.orders.find((o) => o.id === prep.order.id);
    if (order) {
      order.razorpayOrderId = gatewayOrder.id;
    }
    state.payments.unshift({
      id: generateId('pay'),
      orderId: prep.order.id,
      orderNumber: prep.order.orderNumber,
      razorpayOrderId: gatewayOrder.id,
      method: 'upi',
      amountPaise: prep.order.totalPaise,
      refundedPaise: 0,
      status: 'unpaid',
      webhookVerified: false,
      idempotencyKey: generateId('idem'),
      createdAt: new Date().toISOString(),
    });
  });

  const sandboxProof =
    gatewayOrder.mode === 'sandbox'
      ? generateSandboxAuthorizedPaymentProof(gatewayOrder.id)
      : null;

  res.status(201).json({
    order: { ...prep.order, razorpayOrderId: gatewayOrder.id },
    gateway: {
      keyId: gatewayOrder.keyId,
      razorpayOrderId: gatewayOrder.id,
      amountPaise: gatewayOrder.amount,
      currency: gatewayOrder.currency,
      mode: gatewayOrder.mode,
      sandboxProof,
    },
  });
});

// Verify Razorpay Payment Signature (Server-Side Authoritative + Duplicate Protection)
storeRouter.post('/payments/verify', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid verification payload.' });
    return;
  }

  const orderId = sanitizeString(req.body.orderId, 64);
  const razorpayOrderId = sanitizeString(req.body.razorpayOrderId, 120);
  const razorpayPaymentId = sanitizeString(req.body.razorpayPaymentId, 120);
  const razorpaySignature = sanitizeString(req.body.razorpaySignature, 256);
  const method = (sanitizeString(req.body.method, 32) || 'upi') as PaymentMethod;

  if (!orderId || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    res.status(400).json({ error: 'Missing required payment verification fields.' });
    return;
  }

  if (!verifyGatewayPaymentProof(razorpayOrderId, razorpayPaymentId, razorpaySignature)) {
    res.status(400).json({ error: 'Cryptographic payment signature verification failed.' });
    return;
  }

  const result = await db.mutate((state) => {
    const order = state.orders.find(
      (o) => o.id === orderId && o.razorpayOrderId === razorpayOrderId
    );
    if (!order) {
      return { status: 404, error: 'Order record not found.' as const };
    }

    // Duplicate payment protection / idempotency check
    if (order.paymentStatus === 'captured') {
      const existingPayment = state.payments.find((p) => p.orderId === order.id);
      return {
        status: 200,
        duplicateProtected: true,
        order,
        payment: existingPayment,
      };
    }

    const nowIso = new Date().toISOString();
    commitReservedInventory(state, order.items, order.orderNumber);

    order.paymentStatus = 'captured';
    order.status = 'confirmed';
    order.reservationExpiresAt = undefined;
    order.updatedAt = nowIso;
    order.timeline.push({
      status: 'Payment Verified',
      note: `Razorpay ${method.toUpperCase()} payment (${razorpayPaymentId}) HMAC-SHA256 verified.`,
      timestamp: nowIso,
    });

    const payment = state.payments.find((p) => p.orderId === order.id);
    if (payment) {
      payment.razorpayPaymentId = razorpayPaymentId;
      payment.razorpaySignature = razorpaySignature;
      payment.method = ['upi', 'card', 'netbanking', 'wallet'].includes(method) ? method : 'upi';
      payment.status = 'captured';
      payment.verifiedAt = nowIso;
    }

    state.notifications.unshift({
      id: generateId('notif'),
      type: 'order',
      title: `New Paid Order ${order.orderNumber}`,
      message: `${order.customerName} paid ₹${(order.totalPaise / 100).toLocaleString('en-IN')} via ${method.toUpperCase()}.`,
      read: false,
      createdAt: nowIso,
    });

    return { status: 200, duplicateProtected: false, order, payment };
  });

  if (result.status !== 200) {
    res.status(result.status).json({ error: result.error });
    return;
  }

  res.json({
    verified: true,
    duplicateProtected: result.duplicateProtected,
    order: result.order,
    payment: result.payment,
  });
});

// Record failed payment & release stock reservation safely
storeRouter.post('/payments/fail', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const orderId = sanitizeString(req.body.orderId, 64);
  const reason = sanitizeString(req.body.reason, 200) || 'Payment declined or cancelled by user.';

  const updated = await db.mutate((state) => {
    const order = state.orders.find((o) => o.id === orderId);
    if (!order || order.paymentStatus === 'captured') return null;

    const nowIso = new Date().toISOString();
    releaseReservedInventory(
      state,
      order.items,
      order.orderNumber,
      `Payment failed: ${reason}`
    );
    order.paymentStatus = 'failed';
    order.status = 'cancelled';
    order.updatedAt = nowIso;
    order.timeline.push({
      status: 'Payment Failed',
      note: `${reason} Reserved inventory has been released.`,
      timestamp: nowIso,
    });

    const payment = state.payments.find((p) => p.orderId === order.id);
    if (payment) {
      payment.status = 'failed';
      payment.failureReason = reason;
    }
    return order;
  });

  if (!updated) {
    res.status(404).json({ error: 'Order not eligible for failure release.' });
    return;
  }
  res.json({ order: updated });
});

// Razorpay Webhook Endpoint (HMAC-SHA256 verified)
storeRouter.post('/payments/webhook', async (req, res: Response) => {
  const signature = sanitizeString(req.headers['x-razorpay-signature'], 256);
  const rawBody = (req as unknown as { rawBody?: string }).rawBody || JSON.stringify(req.body);
  const verified = verifyGatewayWebhook(rawBody, signature);

  const eventId = sanitizeString(req.body?.event_id, 80) || generateId('evt');
  const eventType = sanitizeString(req.body?.event, 60) || 'payment.captured';
  const razorpayOrderId = sanitizeString(req.body?.payload?.payment?.entity?.order_id, 120);

  await db.mutate((state) => {
    const duplicate = state.webhookEvents.some((w) => w.eventId === eventId);
    state.webhookEvents.unshift({
      id: generateId('wh'),
      eventId,
      eventType,
      razorpayOrderId,
      verified,
      status: !verified ? 'rejected' : duplicate ? 'duplicate_ignored' : 'processed',
      receivedAt: new Date().toISOString(),
    });

    if (verified && !duplicate && razorpayOrderId) {
      const payment = state.payments.find((p) => p.razorpayOrderId === razorpayOrderId);
      if (payment) {
        payment.webhookVerified = true;
      }
    }
  });

  if (!verified) {
    res.status(400).json({ error: 'Invalid webhook signature.' });
    return;
  }
  res.json({ received: true });
});

// Customer's orders
storeRouter.get('/orders', requireAuth, (req: AuthenticatedRequest, res: Response) => {
  const state = db.getSnapshot();
  const orders = state.orders.filter(
    (o) =>
      o.userId === req.authUser?.sub ||
      o.customerEmail.toLowerCase() === req.authUser?.email.toLowerCase()
  );
  res.json({ orders });
});

// Public / Authenticated Order Tracking Lookup
storeRouter.get('/orders/track', (req: AuthenticatedRequest, res: Response) => {
  const orderNumber = sanitizeString(req.query.orderNumber, 40).toUpperCase();
  const email = sanitizeString(req.query.email, 120).toLowerCase();
  const state = db.getSnapshot();

  const order = state.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
  if (!order) {
    res.status(404).json({ error: 'Order number not found.' });
    return;
  }

  const isOwner =
    (req.authUser && oOwnerMatch(order, req.authUser.sub, req.authUser.email)) ||
    (email && order.customerEmail.toLowerCase() === email);

  if (!isOwner && !['admin', 'manager', 'warehouse'].includes(req.authUser?.role || '')) {
    res.status(403).json({
      error: 'Enter the email address used during checkout to verify tracking access.',
    });
    return;
  }

  const payment = state.payments.find((p) => p.orderId === order.id);
  const refunds = state.refunds.filter((r) => r.orderId === order.id);

  res.json({ order, payment, refunds });
});

function oOwnerMatch(order: OrderRecord, sub: string, email: string): boolean {
  return order.userId === sub || order.customerEmail.toLowerCase() === email.toLowerCase();
}

// Customer Return Request
storeRouter.post('/orders/:orderNumber/return', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const orderNumber = sanitizeString(req.params.orderNumber, 40).toUpperCase();
  const reason = sanitizeString(req.body.reason, 300);
  if (reason.length < 5) {
    res.status(400).json({ error: 'Please specify a reason for your return or exchange.' });
    return;
  }

  const updated = await db.mutate((state) => {
    const order = state.orders.find((o) => o.orderNumber.toUpperCase() === orderNumber);
    if (!order || !oOwnerMatch(order, req.authUser!.sub, req.authUser!.email)) {
      return null;
    }
    const nowIso = new Date().toISOString();
    order.status = 'return_requested';
    order.returnReason = reason;
    order.updatedAt = nowIso;
    order.timeline.push({
      status: 'Return Requested',
      note: `Customer requested return/exchange: ${reason}`,
      timestamp: nowIso,
    });
    return order;
  });

  if (!updated) {
    res.status(404).json({ error: 'Eligible order not found.' });
    return;
  }
  res.json({ order: updated });
});

// Support Ticket
storeRouter.post('/support', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const name = sanitizeString(req.body.name, 80);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const orderNumber = sanitizeString(req.body.orderNumber, 40).toUpperCase();
  const subject = sanitizeString(req.body.subject, 120);
  const message = sanitizeString(req.body.message, 1000);

  if (!name || !email.includes('@') || subject.length < 3 || message.length < 10) {
    res.status(400).json({ error: 'Please complete all support inquiry fields.' });
    return;
  }

  const ticket = await db.mutate((state) => {
    const created = {
      id: generateId('tkt'),
      ticketNumber: `TKT-${4092 + state.supportTickets.length}`,
      name,
      email,
      orderNumber: orderNumber || undefined,
      subject,
      message,
      status: 'open' as const,
      createdAt: new Date().toISOString(),
    };
    state.supportTickets.unshift(created);
    return created;
  });

  res.status(201).json({ ticket });
});
