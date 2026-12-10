import crypto from 'crypto';
import { and, desc, eq, gt } from 'drizzle-orm';
import express, { type Response } from 'express';
import QRCode from 'qrcode';
import { db } from '../../src/db/index.ts';
import {
  abandonedCarts,
  addresses,
  categories,
  contactEnquiries,
  coupons,
  notifications,
  orderItems,
  orders,
  otpRecords,
  payments,
  productImages,
  productVariants,
  products,
  returns,
  reviews,
  siteContent,
  storeSettings,
  supportChatMessages,
  supportChatThreads,
  supportTickets,
  users,
  wishlists,
} from '../../src/db/schema.ts';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_CONTACT_CONTENT,
  DEFAULT_FOOTER_CONTENT,
  ensureDatabaseSeeded,
} from '../../src/db/seed.ts';
import { env } from '../config/environment.ts';
import { attachOptionalSLAuth, requireSLAuth, type SLAuthRequest } from '../middleware/slAuth.ts';
import { deliverEmailOtp, deliverSmsOtp, getProviderReadiness } from '../services/otpDeliveryService.ts';
import { createRazorpayGatewayOrder, verifyGatewayPaymentProof } from '../services/razorpayService.ts';
import {
  generateId,
  hashPassword,
  isPlainObject,
  sanitizeString,
  signAuthToken,
  verifyPassword,
} from '../utils/crypto.ts';

export const slStoreRouter = express.Router();

const otpRateMap = new Map<string, { count: number; resetAt: number }>();

slStoreRouter.use(attachOptionalSLAuth);

slStoreRouter.get('/health', (_req, res: Response) => {
  res.json({ status: 'ok', store: 'SL ENTERPRISES', timestamp: new Date().toISOString() });
});

async function buildCatalogViews(includeAllStatuses = false) {
  await ensureDatabaseSeeded();
  const [cats, prods, vars, imgs, revs] = await Promise.all([
    db.select().from(categories),
    includeAllStatuses
      ? db.select().from(products).orderBy(desc(products.createdAt))
      : db.select().from(products).where(eq(products.status, 'published')).orderBy(desc(products.createdAt)),
    db.select().from(productVariants),
    db.select().from(productImages),
    db.select().from(reviews).where(eq(reviews.approved, true)),
  ]);

  const catMap = new Map(cats.map((c) => [c.id, c]));

  return {
    categories: cats,
    products: prods.map((p) => {
      const cat = catMap.get(p.categoryId);
      const pVariants = vars.filter((v) => v.productId === p.id);
      const pImages = imgs.filter((i) => i.productId === p.id).sort((a, b) => a.sortOrder - b.sortOrder);
      const pReviews = revs.filter((r) => r.productId === p.id);
      const totalStock = pVariants.reduce((sum, v) => sum + v.stockQuantity, 0);
      const avgRating =
        pReviews.length > 0
          ? Number((pReviews.reduce((s, r) => s + r.rating, 0) / pReviews.length).toFixed(1))
          : 4.8;

      let sizes: string[] = [];
      let colors: string[] = [];
      try {
        sizes = JSON.parse(p.sizesJson) as string[];
        colors = JSON.parse(p.colorsJson) as string[];
      } catch {
        sizes = ['S', 'M', 'L', 'XL'];
        colors = ['Obsidian Black'];
      }

      return {
        ...p,
        categoryName: cat?.name || 'Clothing',
        categorySlug: cat?.slug || 'mens',
        sizes,
        colors,
        images: pImages,
        variants: pVariants,
        totalStock,
        isSoldOut: pVariants.length > 0 && totalStock <= 0,
        isLowStock: pVariants.some((v) => v.stockQuantity > 0 && v.stockQuantity <= v.lowStockThreshold),
        ratingAverage: avgRating,
        reviewCount: pReviews.length,
      };
    }),
  };
}

slStoreRouter.get('/bootstrap', async (_req, res: Response) => {
  try {
    const { categories: cats, products: prods } = await buildCatalogViews(false);
    const [settings] = await db.select().from(storeSettings);
    const [cms] = await db.select().from(siteContent);
    const activeCoupons = await db
      .select({
        code: coupons.code,
        description: coupons.description,
        discountType: coupons.discountType,
        discountValue: coupons.discountValue,
        minOrderPaise: coupons.minOrderPaise,
      })
      .from(coupons)
      .where(and(eq(coupons.active, true), gt(coupons.expiresAt, new Date())));

    let aboutContent = DEFAULT_ABOUT_CONTENT;
    let contactContent = DEFAULT_CONTACT_CONTENT;
    let footerContent = DEFAULT_FOOTER_CONTENT;
    let banners: unknown[] = [];
    if (cms) {
      try {
        aboutContent = JSON.parse(cms.aboutJson);
      } catch {
        aboutContent = DEFAULT_ABOUT_CONTENT;
      }
      try {
        contactContent = JSON.parse(cms.contactJson);
      } catch {
        contactContent = DEFAULT_CONTACT_CONTENT;
      }
      try {
        footerContent = JSON.parse(cms.footerJson);
      } catch {
        footerContent = DEFAULT_FOOTER_CONTENT;
      }
      try {
        banners = JSON.parse(cms.bannersJson || '[]');
      } catch {
        banners = [];
      }
    }

    res.json({
      categories: cats,
      products: prods,
      coupons: activeCoupons,
      aboutContent,
      contactContent,
      footerContent,
      banners,
      providers: getProviderReadiness(),
      settings: settings
        ? {
            storeName: settings.storeName,
            upiId: settings.upiId,
            merchantName: settings.merchantName,
            whatsappNumber: settings.whatsappNumber,
            supportEmail: settings.supportEmail,
            freeShippingThresholdPaise: settings.freeShippingThresholdPaise,
            shippingChargePaise: settings.shippingChargePaise,
            gstRatePercent: settings.gstRatePercent,
            heroTitle: settings.heroTitle,
            heroSubtitle: settings.heroSubtitle,
            announcementText: settings.announcementText,
          }
        : null,
    });
  } catch (error) {
    console.error('Bootstrap error:', error);
    res.status(500).json({ error: 'Unable to load storefront catalog.' });
  }
});

slStoreRouter.get('/auth/otp-providers', (_req, res: Response) => {
  res.json(getProviderReadiness());
});

slStoreRouter.get('/products/:slug', async (req, res: Response) => {
  try {
    const slug = sanitizeString(req.params.slug, 120);
    const { products: prods } = await buildCatalogViews(false);
    const product = prods.find((p) => p.slug === slug || String(p.id) === slug);
    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    const prodReviews = await db
      .select()
      .from(reviews)
      .where(and(eq(reviews.productId, product.id), eq(reviews.approved, true)))
      .orderBy(desc(reviews.createdAt));

    const related = prods
      .filter((p) => p.id !== product.id && p.categoryId === product.categoryId)
      .slice(0, 3);

    res.json({ product, reviews: prodReviews, related });
  } catch (error) {
    console.error('Product detail error:', error);
    res.status(500).json({ error: 'Unable to load product details.' });
  }
});

// Auth: Register
slStoreRouter.post('/auth/register', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const name = sanitizeString(req.body.name, 80);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const phone = sanitizeString(req.body.phone, 24);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (name.length < 2 || !email.includes('@') || password.length < 6) {
    res.status(400).json({ error: 'Provide a valid name, email, and password (min 6 chars).' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const existing = await db.select().from(users).where(eq(users.email, email));
    if (existing.length > 0) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const [created] = await db
      .insert(users)
      .values({
        uid: generateId('usr'),
        name,
        email,
        phone: phone || null,
        passwordHash: hashPassword(password),
        role: 'customer',
      })
      .returning();

    const token = signAuthToken({
      sub: String(created.id),
      email: created.email,
      role: created.role,
      name: created.name,
    });

    res.status(201).json({
      token,
      user: {
        id: created.id,
        name: created.name,
        email: created.email,
        phone: created.phone,
        phoneVerified: created.phoneVerified,
        emailVerified: created.emailVerified,
        role: created.role,
        addresses: [],
        wishlistProductIds: [],
      },
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

// Auth: Password Login
slStoreRouter.post('/auth/login', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  try {
    await ensureDatabaseSeeded();
    const [user] = await db.select().from(users).where(eq(users.email, email));
    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const [userAddrs, userWish] = await Promise.all([
      db.select().from(addresses).where(eq(addresses.userId, user.id)),
      db.select().from(wishlists).where(eq(wishlists.userId, user.id)),
    ]);

    const token = signAuthToken({
      sub: String(user.id),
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
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        role: user.role,
        addresses: userAddrs,
        wishlistProductIds: userWish.map((w) => w.productId),
      },
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Sign in failed.' });
  }
});

// Auth: Sync Firebase Google Sign-In profile
slStoreRouter.get('/auth/me', requireSLAuth, async (req: SLAuthRequest, res: Response) => {
  try {
    const userId = req.authUser!.id;
    const [user] = await db.select().from(users).where(eq(users.id, userId));
    if (!user) {
      res.status(404).json({ error: 'Profile not found.' });
      return;
    }
    const [userAddrs, userWish] = await Promise.all([
      db.select().from(addresses).where(eq(addresses.userId, user.id)),
      db.select().from(wishlists).where(eq(wishlists.userId, user.id)),
    ]);
    res.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        phoneVerified: user.phoneVerified,
        emailVerified: user.emailVerified,
        role: user.role,
        addresses: userAddrs,
        wishlistProductIds: userWish.map((w) => w.productId),
      },
    });
  } catch (error) {
    console.error('Profile fetch error:', error);
    res.status(500).json({ error: 'Could not load profile.' });
  }
});

function normalizeOtpTarget(raw: string): string {
  const cleaned = sanitizeString(raw, 120);
  if (cleaned.includes('@')) return cleaned.toLowerCase();
  return cleaned.replace(/\s+/g, '');
}

function isValidEmailTarget(target: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target);
}

function isValidPhoneTarget(target: string): boolean {
  const digits = target.replace(/[^0-9]/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

// OTP Send (Rate Limited + Real Email/SMS Provider Delivery + Hashed OTP stored with 10m expiry)
slStoreRouter.post('/auth/send-otp', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const rawTarget = sanitizeString(req.body.target, 120);
  const target = normalizeOtpTarget(rawTarget);
  const purpose = sanitizeString(req.body.purpose, 32) || 'phone_verify';
  const isEmailChannel = purpose === 'email_verify' || purpose === 'password_reset' || target.includes('@');

  if (isEmailChannel && !isValidEmailTarget(target)) {
    res.status(400).json({ error: 'Enter a valid email address for email OTP verification.' });
    return;
  }
  if (!isEmailChannel && !isValidPhoneTarget(target)) {
    res.status(400).json({ error: 'Enter a valid 10–15 digit mobile number (e.g. +91 98201 55210).' });
    return;
  }
  if (purpose === 'email_verify' && !target.includes('@')) {
    res.status(400).json({ error: 'Email verification requires an email address.' });
    return;
  }
  if (purpose === 'phone_verify' && target.includes('@')) {
    res.status(400).json({ error: 'Mobile verification requires a mobile phone number.' });
    return;
  }

  const nowMs = Date.now();
  const bucket = otpRateMap.get(target);
  if (bucket && nowMs < bucket.resetAt && bucket.count >= 5) {
    res.status(429).json({ error: 'OTP rate limit reached. Wait 5 minutes before retrying.' });
    return;
  }

  const code = String(crypto.randomInt(100000, 999999));
  const otpHash = hashPassword(code);
  const expiresAt = new Date(nowMs + 10 * 60 * 1000);

  try {
    const delivery = isEmailChannel
      ? await deliverEmailOtp(target, code, purpose)
      : await deliverSmsOtp(target, code);

    if (!delivery.providerConfigured) {
      res.status(503).json({
        sent: false,
        providerConfigured: false,
        channel: delivery.channel,
        providerName: delivery.providerName,
        error: delivery.error,
      });
      return;
    }

    if (!delivery.delivered) {
      res.status(502).json({
        sent: false,
        providerConfigured: true,
        channel: delivery.channel,
        providerName: delivery.providerName,
        error: delivery.error || 'Real OTP provider delivery failed.',
      });
      return;
    }

    otpRateMap.set(target, {
      count: bucket && nowMs < bucket.resetAt ? bucket.count + 1 : 1,
      resetAt: bucket && nowMs < bucket.resetAt ? bucket.resetAt : nowMs + 5 * 60 * 1000,
    });

    await db.insert(otpRecords).values({
      target,
      purpose,
      otpHash,
      attempts: 0,
      expiresAt,
      consumed: false,
    });

    res.json({
      sent: true,
      providerConfigured: true,
      channel: delivery.channel,
      providerName: delivery.providerName,
      expiresInSeconds: 600,
    });
  } catch (error) {
    console.error('Send OTP error:', error);
    res.status(500).json({ error: 'Could not dispatch OTP.' });
  }
});

// Verify OTP (Independent Email / Phone / Password Reset / OTP Sign-In Validation)
slStoreRouter.post('/auth/verify-otp', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const rawTarget = sanitizeString(req.body.target, 120);
  const target = normalizeOtpTarget(rawTarget);
  const purpose = sanitizeString(req.body.purpose, 32) || 'phone_verify';
  const code = sanitizeString(req.body.code, 12);
  const newPassword = typeof req.body.newPassword === 'string' ? req.body.newPassword : '';

  if (purpose === 'email_verify' && !isValidEmailTarget(target)) {
    res.status(400).json({ error: 'Valid email address required for email verification.' });
    return;
  }
  if (purpose === 'phone_verify' && (!isValidPhoneTarget(target) || target.includes('@'))) {
    res.status(400).json({ error: 'Valid mobile phone number required for mobile verification.' });
    return;
  }

  try {
    const [latest] = await db
      .select()
      .from(otpRecords)
      .where(and(eq(otpRecords.target, target), eq(otpRecords.purpose, purpose), eq(otpRecords.consumed, false)))
      .orderBy(desc(otpRecords.createdAt))
      .limit(1);

    if (!latest || latest.expiresAt.getTime() < Date.now()) {
      res.status(400).json({ error: 'OTP expired or not found.' });
      return;
    }
    if (latest.attempts >= 5) {
      res.status(429).json({ error: 'Maximum OTP attempts exceeded.' });
      return;
    }

    if (!verifyPassword(code, latest.otpHash)) {
      await db
        .update(otpRecords)
        .set({ attempts: latest.attempts + 1 })
        .where(eq(otpRecords.id, latest.id));
      res.status(400).json({ error: 'Invalid verification code.' });
      return;
    }

    await db.update(otpRecords).set({ consumed: true }).where(eq(otpRecords.id, latest.id));

    if (purpose === 'password_reset') {
      if (newPassword.length < 6) {
        res.status(400).json({ error: 'New password must be at least 6 characters.' });
        return;
      }
      await db
        .update(users)
        .set({ passwordHash: hashPassword(newPassword) })
        .where(eq(users.email, target));
      res.json({ verified: true, passwordReset: true });
      return;
    }

    if (purpose === 'otp_login') {
      await ensureDatabaseSeeded();
      const initialMatches = target.includes('@')
        ? await db.select().from(users).where(eq(users.email, target))
        : await db.select().from(users).where(eq(users.phone, rawTarget));
      let matched: (typeof initialMatches)[number] | undefined = initialMatches[0];

      if (!matched && !target.includes('@')) {
        const allUsers = await db.select().from(users);
        matched = allUsers.find((u) => (u.phone || '').replace(/\s+/g, '') === target);
      }

      if (!matched) {
        const isEmail = target.includes('@');
        const [created] = await db
          .insert(users)
          .values({
            uid: generateId('otp'),
            name: isEmail ? target.split('@')[0] : `Guest ${target.slice(-4)}`,
            email: isEmail ? target : `mobile_${target.replace(/[^0-9]/g, '')}@slenterprises.local`,
            phone: isEmail ? null : rawTarget,
            phoneVerified: !isEmail,
            emailVerified: isEmail,
            role: 'customer',
          })
          .returning();
        matched = created;
      } else {
        const patch = target.includes('@') ? { emailVerified: true } : { phoneVerified: true };
        const [updated] = await db.update(users).set(patch).where(eq(users.id, matched.id)).returning();
        matched = updated;
      }

      const [userAddrs, userWish] = await Promise.all([
        db.select().from(addresses).where(eq(addresses.userId, matched.id)),
        db.select().from(wishlists).where(eq(wishlists.userId, matched.id)),
      ]);
      const token = signAuthToken({
        sub: String(matched.id),
        email: matched.email,
        role: matched.role,
        name: matched.name,
      });
      res.json({
        verified: true,
        token,
        user: {
          id: matched.id,
          name: matched.name,
          email: matched.email,
          phone: matched.phone,
          phoneVerified: matched.phoneVerified,
          emailVerified: matched.emailVerified,
          role: matched.role,
          addresses: userAddrs,
          wishlistProductIds: userWish.map((w) => w.productId),
        },
      });
      return;
    }

    if (purpose === 'email_verify') {
      if (!target.includes('@')) {
        res.status(400).json({ error: 'Enter a valid email address.' });
        return;
      }
      if (req.authUser && req.authUser.id > 0) {
        const existingOwner = await db.select().from(users).where(eq(users.email, target));
        if (existingOwner.length > 0 && existingOwner[0].id !== req.authUser.id) {
          res.status(409).json({ error: 'This email is already registered to another account.' });
          return;
        }
        await db
          .update(users)
          .set({ email: target, emailVerified: true })
          .where(eq(users.id, req.authUser.id));
      } else {
        await db.update(users).set({ emailVerified: true }).where(eq(users.email, target));
      }
      res.json({ verified: true, email: target });
      return;
    }

    // phone_verify
    if (req.authUser && req.authUser.id > 0) {
      await db
        .update(users)
        .set({ phone: rawTarget, phoneVerified: true })
        .where(eq(users.id, req.authUser.id));
    } else {
      await db.update(users).set({ phoneVerified: true }).where(eq(users.phone, rawTarget));
    }
    res.json({ verified: true, phone: rawTarget });
  } catch (error) {
    console.error('Verify OTP error:', error);
    res.status(500).json({ error: 'OTP verification failed.' });
  }
});

// Save Address
slStoreRouter.post('/auth/addresses', requireSLAuth, async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  try {
    const userId = req.authUser!.id;
    const fullName = sanitizeString(req.body.fullName, 80);
    const phone = sanitizeString(req.body.phone, 24);
    const line1 = sanitizeString(req.body.line1, 160);
    const city = sanitizeString(req.body.city, 80);
    const stateName = sanitizeString(req.body.state, 80);
    const postalCode = sanitizeString(req.body.postalCode, 16);

    if (!fullName || !line1 || !city || !postalCode) {
      res.status(400).json({ error: 'Complete all required address fields.' });
      return;
    }

    await db.insert(addresses).values({
      userId,
      label: sanitizeString(req.body.label, 32) || 'Home',
      fullName,
      phone,
      line1,
      line2: sanitizeString(req.body.line2, 160) || null,
      city,
      state: stateName,
      postalCode,
      isDefault: Boolean(req.body.isDefault),
    });

    const list = await db.select().from(addresses).where(eq(addresses.userId, userId));
    res.status(201).json({ addresses: list });
  } catch (error) {
    console.error('Save address error:', error);
    res.status(500).json({ error: 'Could not save address.' });
  }
});

// Toggle Wishlist
slStoreRouter.post('/auth/wishlist', requireSLAuth, async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const productId = Number(req.body.productId);
  const userId = req.authUser!.id;
  if (!Number.isFinite(productId) || productId <= 0) {
    res.status(400).json({ error: 'Valid productId required.' });
    return;
  }

  try {
    const existing = await db
      .select()
      .from(wishlists)
      .where(and(eq(wishlists.userId, userId), eq(wishlists.productId, productId)));

    if (existing.length > 0) {
      await db
        .delete(wishlists)
        .where(and(eq(wishlists.userId, userId), eq(wishlists.productId, productId)));
    } else {
      await db.insert(wishlists).values({ userId, productId });
    }

    const updated = await db.select().from(wishlists).where(eq(wishlists.userId, userId));
    res.json({ wishlistProductIds: updated.map((w) => w.productId) });
  } catch (error) {
    console.error('Wishlist error:', error);
    res.status(500).json({ error: 'Could not update wishlist.' });
  }
});

// Validate Coupon
slStoreRouter.post('/coupons/validate', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const code = sanitizeString(req.body.code, 32).toUpperCase();
  const items = Array.isArray(req.body.items) ? req.body.items : [];

  try {
    const [coupon] = await db.select().from(coupons).where(eq(coupons.code, code));
    if (!coupon || !coupon.active || coupon.expiresAt.getTime() < Date.now()) {
      res.status(400).json({ error: 'Coupon code is invalid or expired.' });
      return;
    }

    let subtotalPaise = 0;
    for (const rawItem of items) {
      if (!isPlainObject(rawItem)) continue;
      const prodId = Number(rawItem.productId);
      const qty = Math.max(1, Math.min(20, Math.floor(Number(rawItem.quantity) || 1)));
      const [prod] = await db.select().from(products).where(eq(products.id, prodId));
      if (prod) subtotalPaise += prod.sellingPricePaise * qty;
    }

    if (subtotalPaise < coupon.minOrderPaise) {
      res.status(400).json({
        error: `Minimum order value of ₹${Math.ceil(coupon.minOrderPaise / 100)} required for ${coupon.code}.`,
      });
      return;
    }

    let discountPaise =
      coupon.discountType === 'percentage'
        ? Math.floor((subtotalPaise * coupon.discountValue) / 100)
        : coupon.discountValue;
    if (coupon.maxDiscountPaise && discountPaise > coupon.maxDiscountPaise) {
      discountPaise = coupon.maxDiscountPaise;
    }

    res.json({
      valid: true,
      code: coupon.code,
      discountPaise: Math.min(discountPaise, Math.max(0, subtotalPaise - 100)),
      description: coupon.description,
    });
  } catch (error) {
    console.error('Coupon validate error:', error);
    res.status(500).json({ error: 'Could not validate coupon.' });
  }
});

// Create Order + Atomic Stock Reservation + Dynamic UPI QR URI
slStoreRouter.post('/checkout/create-order', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid checkout payload.' });
    return;
  }

  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  const customerName = sanitizeString(req.body.customerName, 80);
  const customerEmail = sanitizeString(req.body.customerEmail, 120).toLowerCase();
  const customerPhone = sanitizeString(req.body.customerPhone, 24);
  const couponCode = sanitizeString(req.body.couponCode, 32).toUpperCase();
  const rawAddr = isPlainObject(req.body.shippingAddress) ? req.body.shippingAddress : null;

  if (!customerName || !customerEmail.includes('@') || !customerPhone || !rawAddr || rawItems.length === 0) {
    res.status(400).json({ error: 'Complete items, customer, and shipping address are required.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const [settings] = await db.select().from(storeSettings);
    const upiId = settings?.upiId || 'bulkundeatharv@oksbi';
    const merchantName = settings?.merchantName || 'SL Enterprises';
    const orderNumber = `SL-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const txResult = await db.transaction(async (tx) => {
      let subtotalPaise = 0;
      const preparedItems: {
        productId: number;
        variantId: number;
        sku: string;
        productName: string;
        size: string;
        color: string;
        quantity: number;
        unitPricePaise: number;
        lineTotalPaise: number;
      }[] = [];

      for (const raw of rawItems) {
        if (!isPlainObject(raw)) continue;
        const productId = Number(raw.productId);
        const variantId = Number(raw.variantId);
        const qty = Math.max(1, Math.min(20, Math.floor(Number(raw.quantity) || 1)));

        const [prod] = await tx.select().from(products).where(eq(products.id, productId));
        const [variant] = await tx
          .select()
          .from(productVariants)
          .where(and(eq(productVariants.id, variantId), eq(productVariants.productId, productId)));

        if (!prod || prod.status !== 'published' || !variant) {
          throw new Error('Selected product or size/color variant is unavailable.');
        }
        if (variant.stockQuantity < qty) {
          throw new Error(
            variant.stockQuantity <= 0
              ? `${prod.name} (${variant.size} / ${variant.color}) is sold out.`
              : `Only ${variant.stockQuantity} unit(s) left for ${prod.name} (${variant.size}).`
          );
        }

        await tx
          .update(productVariants)
          .set({
            stockQuantity: variant.stockQuantity - qty,
            reservedQuantity: variant.reservedQuantity + qty,
            updatedAt: new Date(),
          })
          .where(eq(productVariants.id, variant.id));

        const lineTotalPaise = prod.sellingPricePaise * qty;
        subtotalPaise += lineTotalPaise;
        preparedItems.push({
          productId: prod.id,
          variantId: variant.id,
          sku: variant.sku,
          productName: prod.name,
          size: variant.size,
          color: variant.color,
          quantity: qty,
          unitPricePaise: prod.sellingPricePaise,
          lineTotalPaise,
        });
      }

      let discountPaise = 0;
      let appliedCode: string | null = null;
      if (couponCode) {
        const [cpn] = await tx.select().from(coupons).where(eq(coupons.code, couponCode));
        if (cpn && cpn.active && subtotalPaise >= cpn.minOrderPaise && cpn.expiresAt.getTime() > Date.now()) {
          discountPaise =
            cpn.discountType === 'percentage'
              ? Math.floor((subtotalPaise * cpn.discountValue) / 100)
              : cpn.discountValue;
          if (cpn.maxDiscountPaise && discountPaise > cpn.maxDiscountPaise) {
            discountPaise = cpn.maxDiscountPaise;
          }
          discountPaise = Math.min(discountPaise, Math.max(0, subtotalPaise - 100));
          appliedCode = cpn.code;
          await tx
            .update(coupons)
            .set({ usedCount: cpn.usedCount + 1 })
            .where(eq(coupons.id, cpn.id));
        }
      }

      const netMerchandise = Math.max(100, subtotalPaise - discountPaise);
      const freeThreshold = settings?.freeShippingThresholdPaise ?? 299900;
      const shippingPaise =
        netMerchandise >= freeThreshold ? 0 : settings?.shippingChargePaise ?? 14900;
      const gstRate = settings?.gstRatePercent ?? 12;
      const taxPaise = Math.round((netMerchandise * gstRate) / (100 + gstRate));
      const totalPaise = netMerchandise + shippingPaise;

      const amountRupeesStr = (totalPaise / 100).toFixed(2);
      const upiUri = `upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent(merchantName)}&tr=${encodeURIComponent(orderNumber)}&tn=${encodeURIComponent(`SL Enterprises ${orderNumber}`)}&am=${amountRupeesStr}&cu=INR`;

      const [order] = await tx
        .insert(orders)
        .values({
          orderNumber,
          userId: req.authUser?.id || null,
          customerName,
          customerEmail,
          customerPhone,
          shippingAddressJson: JSON.stringify({
            fullName: sanitizeString(rawAddr.fullName, 80) || customerName,
            phone: sanitizeString(rawAddr.phone, 24) || customerPhone,
            line1: sanitizeString(rawAddr.line1, 160),
            line2: sanitizeString(rawAddr.line2, 160),
            city: sanitizeString(rawAddr.city, 80),
            state: sanitizeString(rawAddr.state, 80),
            postalCode: sanitizeString(rawAddr.postalCode, 16),
          }),
          subtotalPaise,
          discountPaise,
          couponCode: appliedCode,
          shippingPaise,
          taxPaise,
          totalPaise,
          status: 'pending_payment',
          paymentStatus: 'pending',
          timelineJson: JSON.stringify([
            {
              status: 'Order Created',
              note: 'Stock reserved awaiting UPI payment reference (UTR).',
              timestamp: new Date().toISOString(),
            },
          ]),
        })
        .returning();

      for (const item of preparedItems) {
        await tx.insert(orderItems).values({ orderId: order.id, ...item });
      }

      const [payment] = await tx
        .insert(payments)
        .values({
          orderId: order.id,
          orderNumber: order.orderNumber,
          upiId,
          upiUri,
          amountPaise: totalPaise,
          status: 'pending',
        })
        .returning();

      return { order, payment, items: preparedItems };
    });

    const qrDataUrl = await QRCode.toDataURL(txResult.payment.upiUri, {
      width: 280,
      margin: 2,
      color: { dark: '#111111', light: '#FFFFFF' },
    });

    res.status(201).json({
      order: txResult.order,
      items: txResult.items,
      upi: {
        upiId: txResult.payment.upiId,
        merchantName,
        upiUri: txResult.payment.upiUri,
        qrDataUrl,
        verifiedMerchantQrImage: '/assets/aistudio/WhatsApp_Image_2026-12-08_at_2.37.39_PM_0a8ad694.jpeg',
        amountPaise: txResult.payment.amountPaise,
        paymentId: txResult.payment.id,
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unable to create order.';
    res.status(400).json({ error: message });
  }
});

// Customer submits UTR / Payment Screenshot (NEVER auto-marks paid; awaits Admin verification)
slStoreRouter.post('/payments/submit-upi', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const orderNumber = sanitizeString(req.body.orderNumber, 40).toUpperCase();
  const utrReference = sanitizeString(req.body.utrReference, 64);
  const screenshotDataUrl =
    typeof req.body.screenshotDataUrl === 'string' &&
    req.body.screenshotDataUrl.startsWith('data:image/') &&
    req.body.screenshotDataUrl.length < 2_500_000
      ? req.body.screenshotDataUrl
      : null;

  if (!orderNumber || utrReference.length < 6) {
    res.status(400).json({ error: 'Valid Order Number and UTR / Transaction ID (min 6 chars) required.' });
    return;
  }

  try {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    if (order.paymentStatus === 'verified') {
      res.json({ order, status: 'verified' });
      return;
    }

    const timeline = JSON.parse(order.timelineJson || '[]') as {
      status: string;
      note: string;
      timestamp: string;
    }[];
    timeline.push({
      status: 'Payment Proof Submitted',
      note: `UTR ${utrReference} submitted for merchant bank verification.`,
      timestamp: new Date().toISOString(),
    });

    await db
      .update(payments)
      .set({
        utrReference,
        screenshotDataUrl,
        status: 'pending',
      })
      .where(eq(payments.orderId, order.id));

    const [updatedOrder] = await db
      .update(orders)
      .set({
        paymentStatus: 'submitted',
        status: 'pending_payment',
        timelineJson: JSON.stringify(timeline),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    await db.insert(notifications).values({
      type: 'payment_submitted',
      title: `Verify UPI Payment · ${order.orderNumber}`,
      message: `Customer submitted UTR ${utrReference} for ₹${(order.totalPaise / 100).toFixed(2)}.`,
    });

    res.json({
      submitted: true,
      order: updatedOrder,
      message: 'Payment reference recorded. Order will be confirmed after merchant bank verification.',
    });
  } catch (error) {
    console.error('Submit UPI error:', error);
    res.status(500).json({ error: 'Failed to record payment reference.' });
  }
});

// Customer Order History
slStoreRouter.get('/orders', requireSLAuth, async (req: SLAuthRequest, res: Response) => {
  try {
    const list = await db
      .select()
      .from(orders)
      .where(eq(orders.customerEmail, req.authUser!.email))
      .orderBy(desc(orders.createdAt));

    const allItems = await db.select().from(orderItems);
    const allPayments = await db.select().from(payments);

    res.json({
      orders: list.map((o) => ({
        ...o,
        items: allItems.filter((i) => i.orderId === o.id),
        payment: allPayments.find((p) => p.orderId === o.id) || null,
      })),
    });
  } catch (error) {
    console.error('Orders fetch error:', error);
    res.status(500).json({ error: 'Unable to fetch orders.' });
  }
});

// Public Order Tracking Lookup
slStoreRouter.get('/orders/track', async (req: SLAuthRequest, res: Response) => {
  const orderNumber = sanitizeString(req.query.orderNumber, 40).toUpperCase();
  const email = sanitizeString(req.query.email, 120).toLowerCase();

  try {
    await ensureDatabaseSeeded();
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (!order) {
      res.status(404).json({ error: 'Order number not found.' });
      return;
    }
    const isOwner =
      order.customerEmail.toLowerCase() === email ||
      order.customerEmail.toLowerCase() === (req.authUser?.email || '').toLowerCase();

    if (!isOwner && !['admin', 'manager'].includes(req.authUser?.role || '')) {
      res.status(403).json({ error: 'Enter the checkout email address to view tracking.' });
      return;
    }

    const [items, [payment]] = await Promise.all([
      db.select().from(orderItems).where(eq(orderItems.orderId, order.id)),
      db.select().from(payments).where(eq(payments.orderId, order.id)),
    ]);

    res.json({ order: { ...order, items, payment: payment || null } });
  } catch (error) {
    console.error('Track order error:', error);
    res.status(500).json({ error: 'Unable to retrieve order tracking.' });
  }
});

// Customer Return Request
slStoreRouter.post('/orders/:orderNumber/return', requireSLAuth, async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const orderNumber = sanitizeString(req.params.orderNumber, 40).toUpperCase();
  const reason = sanitizeString(req.body.reason, 300);
  if (reason.length < 5) {
    res.status(400).json({ error: 'Please specify a return reason.' });
    return;
  }

  try {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (!order || order.customerEmail.toLowerCase() !== req.authUser!.email.toLowerCase()) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const [ret] = await db
      .insert(returns)
      .values({
        orderId: order.id,
        orderNumber: order.orderNumber,
        userId: req.authUser!.id,
        reason,
        status: 'requested',
      })
      .returning();

    res.status(201).json({ returnRequest: ret });
  } catch (error) {
    console.error('Return request error:', error);
    res.status(500).json({ error: 'Failed to submit return request.' });
  }
});

// Reviews
slStoreRouter.post('/products/:id/reviews', requireSLAuth, async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const productId = Number(req.params.id);
  const rating = Math.min(5, Math.max(1, Math.round(Number(req.body.rating) || 5)));
  const title = sanitizeString(req.body.title, 120);
  const comment = sanitizeString(req.body.comment, 600);
  if (!Number.isFinite(productId) || title.length < 3 || comment.length < 6) {
    res.status(400).json({ error: 'Headline and review comment required.' });
    return;
  }

  try {
    const [rev] = await db
      .insert(reviews)
      .values({
        productId,
        userId: req.authUser!.id,
        userName: req.authUser!.name,
        rating,
        title,
        comment,
        verifiedPurchase: true,
        approved: true,
      })
      .returning();
    res.status(201).json({ review: rev });
  } catch (error) {
    console.error('Review error:', error);
    res.status(500).json({ error: 'Could not publish review.' });
  }
});

// Support Ticket
slStoreRouter.post('/support', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const name = sanitizeString(req.body.name, 80);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const phone = sanitizeString(req.body.phone, 24);
  const orderNumber = sanitizeString(req.body.orderNumber, 40).toUpperCase();
  const subject = sanitizeString(req.body.subject, 120);
  const message = sanitizeString(req.body.message, 1000);

  if (!name || !email.includes('@') || subject.length < 3 || message.length < 8) {
    res.status(400).json({ error: 'Complete all required support fields.' });
    return;
  }

  try {
    const [ticket] = await db
      .insert(supportTickets)
      .values({
        ticketNumber: `TKT-SL-${Math.floor(300 + Math.random() * 900)}`,
        name,
        email,
        phone: phone || null,
        orderNumber: orderNumber || null,
        subject,
        message,
        status: 'open',
      })
      .returning();

    res.status(201).json({ ticket });
  } catch (error) {
    console.error('Support ticket error:', error);
    res.status(500).json({ error: 'Could not create ticket.' });
  }
});

// Abandoned Cart Sync
slStoreRouter.post('/cart/sync', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const sessionKey = sanitizeString(req.body.sessionKey, 64);
  const userEmail = sanitizeString(req.body.userEmail, 120).toLowerCase();
  const items = Array.isArray(req.body.items) ? req.body.items : [];
  const subtotalPaise = Math.max(0, Math.round(Number(req.body.subtotalPaise) || 0));
  if (!sessionKey) {
    res.status(400).json({ error: 'sessionKey required.' });
    return;
  }

  try {
    await db
      .insert(abandonedCarts)
      .values({
        sessionKey,
        userEmail: userEmail || null,
        itemsJson: JSON.stringify(items),
        subtotalPaise,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: abandonedCarts.sessionKey,
        set: {
          userEmail: userEmail || null,
          itemsJson: JSON.stringify(items),
          subtotalPaise,
          updatedAt: new Date(),
        },
      });
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Failed to sync cart.' });
  }
});

// Public Contact Us Enquiry Submission (saves to PostgreSQL + notifies admin)
slStoreRouter.post('/enquiries', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const name = sanitizeString(req.body.name, 80);
  const email = sanitizeString(req.body.email, 120).toLowerCase();
  const phone = sanitizeString(req.body.phone, 24);
  const subject = sanitizeString(req.body.subject, 140);
  const message = sanitizeString(req.body.message, 2000);

  if (name.length < 2 || !email.includes('@') || subject.length < 3 || message.length < 6) {
    res.status(400).json({ error: 'Please complete name, valid email, subject, and message.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const enquiryNumber = `ENQ-SL-${crypto.randomInt(1000, 9999)}`;
    const initialHistory = [
      {
        type: 'created',
        actor: name,
        status: 'New',
        note: 'Enquiry submitted via Contact Us form.',
        timestamp: new Date().toISOString(),
      },
    ];

    const [created] = await db
      .insert(contactEnquiries)
      .values({
        enquiryNumber,
        name,
        email,
        phone: phone || null,
        subject,
        message,
        status: 'New',
        historyJson: JSON.stringify(initialHistory),
      })
      .returning();

    await db.insert(notifications).values({
      type: 'new_enquiry',
      title: `New Contact Enquiry · ${enquiryNumber}`,
      message: `${name} (${email}) — ${subject}`,
    });

    res.status(201).json({ enquiry: created });
  } catch (error) {
    console.error('Contact enquiry error:', error);
    res.status(500).json({ error: 'Could not submit your enquiry.' });
  }
});

// Live Razorpay Online Order Creation (Strictly requires live RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET)
slStoreRouter.post('/payments/razorpay/order', async (req, res: Response) => {
  if (!env.razorpayIsLiveConfigured) {
    res.status(503).json({
      gatewayConfigured: false,
      error: 'Online card/gateway checkout is inactive until live RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are configured.',
    });
    return;
  }
  const orderNumber = sanitizeString(req.body?.orderNumber, 40).toUpperCase();
  try {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }
    const rzpOrder = await createRazorpayGatewayOrder(order.totalPaise, order.orderNumber);
    res.json({ gatewayConfigured: true, razorpayOrder: rzpOrder });
  } catch (error) {
    console.error('Razorpay order error:', error);
    res.status(502).json({ error: 'Unable to initialize Razorpay payment order.' });
  }
});

// Live Razorpay Payment Cryptographic Verification
slStoreRouter.post('/payments/razorpay/verify', async (req, res: Response) => {
  if (!env.razorpayIsLiveConfigured) {
    res.status(503).json({ error: 'Razorpay live gateway is not configured.' });
    return;
  }
  const orderNumber = sanitizeString(req.body?.orderNumber, 40).toUpperCase();
  const razorpayOrderId = sanitizeString(req.body?.razorpay_order_id, 80);
  const razorpayPaymentId = sanitizeString(req.body?.razorpay_payment_id, 80);
  const razorpaySignature = sanitizeString(req.body?.razorpay_signature, 160);

  if (!orderNumber || !razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
    res.status(400).json({ error: 'Missing Razorpay verification fields.' });
    return;
  }

  const valid = verifyGatewayPaymentProof(razorpayOrderId, razorpayPaymentId, razorpaySignature);
  if (!valid) {
    res.status(400).json({ error: 'Cryptographic payment signature verification failed.' });
    return;
  }

  try {
    const [order] = await db.select().from(orders).where(eq(orders.orderNumber, orderNumber));
    if (!order) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const timeline = JSON.parse(order.timelineJson || '[]') as {
      status: string;
      note: string;
      timestamp: string;
    }[];
    timeline.push({
      status: 'Online Payment Verified',
      note: `Razorpay Payment ${razorpayPaymentId} cryptographically verified.`,
      timestamp: new Date().toISOString(),
    });

    await db
      .update(payments)
      .set({
        utrReference: razorpayPaymentId,
        status: 'verified',
        verifiedBy: 'razorpay_hmac',
        verificationNote: `Gateway Order ${razorpayOrderId}`,
        verifiedAt: new Date(),
      })
      .where(eq(payments.orderId, order.id));

    const [updatedOrder] = await db
      .update(orders)
      .set({
        paymentStatus: 'verified',
        status: 'confirmed',
        timelineJson: JSON.stringify(timeline),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, order.id))
      .returning();

    res.json({ verified: true, order: updatedOrder });
  } catch (error) {
    console.error('Razorpay verify error:', error);
    res.status(500).json({ error: 'Could not verify gateway payment.' });
  }
});

// Customer Live Support Chat (PostgreSQL-backed two-way thread)
slStoreRouter.get('/support-chat/thread', async (req: SLAuthRequest, res: Response) => {
  const threadKey = sanitizeString(req.query.threadKey, 80);
  if (!threadKey) {
    res.status(400).json({ error: 'threadKey required.' });
    return;
  }
  try {
    const [thread] = await db
      .select()
      .from(supportChatThreads)
      .where(eq(supportChatThreads.threadKey, threadKey));
    if (!thread) {
      res.json({ thread: null, messages: [] });
      return;
    }
    const msgs = await db
      .select()
      .from(supportChatMessages)
      .where(eq(supportChatMessages.threadId, thread.id))
      .orderBy(supportChatMessages.createdAt);
    res.json({ thread, messages: msgs });
  } catch (error) {
    console.error('Support chat fetch error:', error);
    res.status(500).json({ error: 'Could not load support chat.' });
  }
});

slStoreRouter.post('/support-chat/messages', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const threadKey = sanitizeString(req.body.threadKey, 80) || generateId('chat');
  const customerName = sanitizeString(req.body.customerName || req.authUser?.name, 80);
  const customerEmail = sanitizeString(req.body.customerEmail || req.authUser?.email, 120).toLowerCase();
  const orderNumber = sanitizeString(req.body.orderNumber, 40).toUpperCase();
  const message = sanitizeString(req.body.message, 1500);

  if (!customerName || !customerEmail.includes('@') || !message) {
    res.status(400).json({ error: 'Name, valid email, and message are required.' });
    return;
  }

  try {
    let [thread] = await db
      .select()
      .from(supportChatThreads)
      .where(eq(supportChatThreads.threadKey, threadKey));

    if (!thread) {
      const [created] = await db
        .insert(supportChatThreads)
        .values({
          threadKey,
          customerName,
          customerEmail,
          orderNumber: orderNumber || null,
          status: 'open',
        })
        .returning();
      thread = created;

      await db.insert(notifications).values({
        type: 'support_chat',
        title: `Live Support Chat · ${customerName}`,
        message: `${customerEmail}${orderNumber ? ` (${orderNumber})` : ''}: ${message.slice(0, 80)}`,
      });
    } else {
      await db
        .update(supportChatThreads)
        .set({ status: thread.status === 'resolved' ? 'open' : thread.status, updatedAt: new Date() })
        .where(eq(supportChatThreads.id, thread.id));
    }

    const [msg] = await db
      .insert(supportChatMessages)
      .values({
        threadId: thread.id,
        senderRole: 'customer',
        senderName: customerName,
        message,
      })
      .returning();

    const allMsgs = await db
      .select()
      .from(supportChatMessages)
      .where(eq(supportChatMessages.threadId, thread.id))
      .orderBy(supportChatMessages.createdAt);

    res.status(201).json({ thread, message: msg, messages: allMsgs });
  } catch (error) {
    console.error('Support chat send error:', error);
    res.status(500).json({ error: 'Could not send chat message.' });
  }
});
