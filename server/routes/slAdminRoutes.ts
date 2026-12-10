import { desc, eq } from 'drizzle-orm';
import express, { type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { db } from '../../src/db/index.ts';
import {
  abandonedCarts,
  auditLogs,
  categories,
  contactEnquiries,
  coupons,
  notifications,
  orderItems,
  orders,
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
} from '../../src/db/schema.ts';
import {
  DEFAULT_ABOUT_CONTENT,
  DEFAULT_CONTACT_CONTENT,
  DEFAULT_FOOTER_CONTENT,
  ensureDatabaseSeeded,
} from '../../src/db/seed.ts';
import { env } from '../config/environment.ts';
import { requireSLAdmin, type SLAuthRequest } from '../middleware/slAuth.ts';
import { getProviderReadiness } from '../services/otpDeliveryService.ts';
import {
  hashPassword,
  isPlainObject,
  sanitizeString,
  signAuthToken,
  verifyPassword,
} from '../utils/crypto.ts';

export const slAdminRouter = express.Router();

slAdminRouter.get('/auth-status', async (_req, res: Response) => {
  try {
    await ensureDatabaseSeeded();
    const [settings] = await db.select().from(storeSettings);
    const envConfigured = Boolean(env.adminPasscode);
    const claimed = Boolean(settings?.adminPasscodeHash);
    res.json({ setupRequired: !envConfigured && !claimed, envOverrideActive: envConfigured });
  } catch (error) {
    console.error('Admin auth-status error:', error);
    res.status(500).json({ error: 'Unable to verify admin setup state.' });
  }
});

slAdminRouter.post('/claim', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  if (env.adminPasscode) {
    res.status(403).json({ error: 'Admin passcode is managed by server environment secrets.' });
    return;
  }
  const email = sanitizeString(req.body.email, 120).toLowerCase() || 'admin@slenterprises.in';
  const password = typeof req.body.password === 'string' ? req.body.password : '';
  if (password.length < 8) {
    res.status(400).json({ error: 'Password must be at least 8 characters.' });
    return;
  }

  try {
    await ensureDatabaseSeeded();
    const [settings] = await db.select().from(storeSettings);
    if (settings?.adminPasscodeHash) {
      res.status(409).json({ error: 'Administrator credential has already been claimed.' });
      return;
    }

    await db
      .update(storeSettings)
      .set({ adminPasscodeHash: hashPassword(password), updatedAt: new Date() })
      .where(eq(storeSettings.id, settings.id));

    await db.insert(auditLogs).values({
      actorEmail: email,
      actorRole: 'admin',
      action: 'ADMIN_BOOTSTRAP_CLAIMED',
      entityType: 'security',
      entityId: 'store_settings',
      details: 'Primary SL Enterprises administrator credential initialized.',
    });

    const token = signAuthToken({
      sub: 'admin_primary',
      email,
      role: 'owner',
      name: 'ATHENS Store Owner',
    });

    res.status(201).json({ token, admin: { email, role: 'owner', name: 'ATHENS Store Owner' } });
  } catch (error) {
    console.error('Admin claim error:', error);
    res.status(500).json({ error: 'Failed to initialize admin credential.' });
  }
});

slAdminRouter.post('/login', async (req, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const email = sanitizeString(req.body.email, 120).toLowerCase() || 'admin@slenterprises.in';
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  try {
    await ensureDatabaseSeeded();
    const [settings] = await db.select().from(storeSettings);
    let valid = false;
    if (env.adminPasscode) {
      valid = password === env.adminPasscode;
    } else if (settings?.adminPasscodeHash) {
      valid = verifyPassword(password, settings.adminPasscodeHash);
    }

    if (!valid) {
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    const token = signAuthToken({
      sub: 'admin_primary',
      email,
      role: 'owner',
      name: 'ATHENS Store Owner',
    });

    res.json({ token, admin: { email, role: 'owner', name: 'ATHENS Store Owner' } });
  } catch (error) {
    console.error('Admin login error:', error);
    res.status(500).json({ error: 'Admin sign in failed.' });
  }
});

slAdminRouter.use(requireSLAdmin);

async function logAudit(
  req: SLAuthRequest,
  action: string,
  entityType: string,
  entityId: string,
  details: string
) {
  await db.insert(auditLogs).values({
    actorEmail: req.authUser?.email || 'admin@slenterprises.in',
    actorRole: req.authUser?.role || 'admin',
    action,
    entityType,
    entityId,
    details,
  });
}

// Overview Analytics & Full Admin Snapshot
slAdminRouter.get('/snapshot', async (_req, res: Response) => {
  try {
    await ensureDatabaseSeeded();
    const [
      allCats,
      allProds,
      allVars,
      allImgs,
      allOrders,
      allOrderItems,
      allPayments,
      allUsers,
      allCoupons,
      allReviews,
      allReturns,
      allTickets,
      allChatThreads,
      allChatMessages,
      allNotifs,
      allLogs,
      allAbandoned,
      allEnquiries,
      [settings],
      [cms],
    ] = await Promise.all([
      db.select().from(categories),
      db.select().from(products).orderBy(desc(products.createdAt)),
      db.select().from(productVariants),
      db.select().from(productImages),
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(orderItems),
      db.select().from(payments).orderBy(desc(payments.createdAt)),
      db.select().from(users).orderBy(desc(users.createdAt)),
      db.select().from(coupons).orderBy(desc(coupons.createdAt)),
      db.select().from(reviews).orderBy(desc(reviews.createdAt)),
      db.select().from(returns).orderBy(desc(returns.createdAt)),
      db.select().from(supportTickets).orderBy(desc(supportTickets.createdAt)),
      db.select().from(supportChatThreads).orderBy(desc(supportChatThreads.updatedAt)),
      db.select().from(supportChatMessages).orderBy(supportChatMessages.createdAt),
      db.select().from(notifications).orderBy(desc(notifications.createdAt)),
      db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)),
      db.select().from(abandonedCarts).orderBy(desc(abandonedCarts.updatedAt)),
      db.select().from(contactEnquiries).orderBy(desc(contactEnquiries.createdAt)),
      db.select().from(storeSettings),
      db.select().from(siteContent),
    ]);

    const verifiedOrders = allOrders.filter((o) => o.paymentStatus === 'verified');
    const totalRevenuePaise = verifiedOrders.reduce((s, o) => s + o.totalPaise, 0);
    const pendingOrdersCount = allOrders.filter((o) =>
      ['pending_payment', 'confirmed', 'packed'].includes(o.status)
    ).length;
    const completedOrdersCount = allOrders.filter((o) => o.status === 'delivered').length;
    const cancelledOrdersCount = allOrders.filter((o) => o.status === 'cancelled').length;

    const catMap = new Map(allCats.map((c) => [c.id, c]));
    const productsWithVariants = allProds.map((p) => {
      const variants = allVars.filter((v) => v.productId === p.id);
      const images = allImgs.filter((i) => i.productId === p.id).sort((a, b) => a.sortOrder - b.sortOrder);
      const totalStock = variants.reduce((s, v) => s + v.stockQuantity, 0);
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
        categoryName: catMap.get(p.categoryId)?.name || 'Clothing',
        categorySlug: catMap.get(p.categoryId)?.slug || 'mens',
        sizes,
        colors,
        images,
        variants,
        totalStock,
      };
    });

    const lowStockVariants = allVars.filter((v) => v.stockQuantity <= v.lowStockThreshold);

    const dailySeries: { label: string; revenuePaise: number; orders: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400 * 1000);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      const dayOrders = verifiedOrders.filter((o) => o.createdAt.toISOString().slice(0, 10) === key);
      dailySeries.push({
        label,
        revenuePaise: dayOrders.reduce((s, o) => s + o.totalPaise, 0),
        orders: dayOrders.length,
      });
    }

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
      kpis: {
        totalRevenuePaise,
        totalOrders: allOrders.length,
        pendingOrdersCount,
        completedOrdersCount,
        cancelledOrdersCount,
        pendingVerificationsCount: allPayments.filter((p) => p.status === 'pending').length,
        totalCustomers: allUsers.filter((u) => u.role === 'customer').length,
        lowStockCount: lowStockVariants.length,
        abandonedCartsCount: allAbandoned.length,
        newEnquiriesCount: allEnquiries.filter((e) => e.status === 'New').length,
        openChatsCount: allChatThreads.filter((t) => t.status !== 'resolved').length,
      },
      dailySeries,
      categories: allCats,
      products: productsWithVariants,
      orders: allOrders.map((o) => ({
        ...o,
        items: allOrderItems.filter((i) => i.orderId === o.id),
        payment: allPayments.find((p) => p.orderId === o.id) || null,
      })),
      payments: allPayments,
      customers: allUsers.map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        phone: u.phone,
        phoneVerified: u.phoneVerified,
        emailVerified: u.emailVerified,
        role: u.role,
        createdAt: u.createdAt,
      })),
      coupons: allCoupons,
      reviews: allReviews,
      returns: allReturns,
      supportTickets: allTickets,
      supportChats: allChatThreads.map((t) => ({
        ...t,
        messages: allChatMessages.filter((m) => m.threadId === t.id),
      })),
      enquiries: allEnquiries,
      notifications: allNotifs.slice(0, 40),
      auditLogs: allLogs.slice(0, 80),
      abandonedCarts: allAbandoned.slice(0, 20),
      settings,
      providers: {
        ...getProviderReadiness(),
        envOverrideActive: Boolean(env.adminPasscode),
        ownerEmail: (process.env.OWNER_EMAIL || 'bulkundeatharv407@gmail.com').trim(),
      },
      aboutContent,
      contactContent,
      footerContent,
      banners,
    });
  } catch (error) {
    console.error('Admin snapshot error:', error);
    res.status(500).json({ error: 'Unable to load admin operations data.' });
  }
});

// Add Product + Default Variant
slAdminRouter.post('/products', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const name = sanitizeString(req.body.name, 120);
  const sku = sanitizeString(req.body.sku, 40).toUpperCase() || `SL-${Date.now().toString().slice(-4)}`;
  const description = sanitizeString(req.body.description, 1200);
  const categoryId = Number(req.body.categoryId);
  const originalPricePaise = Math.max(100, Math.round(Number(req.body.originalPricePaise) || 100000));
  const sellingPricePaise = Math.max(
    100,
    Math.min(originalPricePaise, Math.round(Number(req.body.sellingPricePaise) || originalPricePaise))
  );
  const discountPercent =
    originalPricePaise > sellingPricePaise
      ? Math.round(((originalPricePaise - sellingPricePaise) * 100) / originalPricePaise)
      : 0;
  const stockQuantity = Math.max(0, Math.round(Number(req.body.stockQuantity) || 10));
  const size = sanitizeString(req.body.size, 20) || 'M';
  const color = sanitizeString(req.body.color, 40) || 'Obsidian Black';
  const fabric = sanitizeString(req.body.fabric, 80) || '100% Combed Cotton';

  if (name.length < 3 || !Number.isFinite(categoryId)) {
    res.status(400).json({ error: 'Product name and valid category required.' });
    return;
  }

  try {
    const slug = `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.floor(100 + Math.random() * 900)}`;
    const [created] = await db
      .insert(products)
      .values({
        sku,
        slug,
        name,
        description: description || name,
        categoryId,
        originalPricePaise,
        sellingPricePaise,
        discountPercent,
        sizesJson: JSON.stringify([size, 'L', 'XL']),
        colorsJson: JSON.stringify([color]),
        fabric,
        visualMotif: sanitizeString(req.body.visualMotif, 32) || 'kurta',
        status: 'published',
        featured: Boolean(req.body.featured),
        isNewArrival: Boolean(req.body.isNewArrival ?? true),
        isBestSeller: Boolean(req.body.isBestSeller),
      })
      .returning();

    await db.insert(productVariants).values({
      productId: created.id,
      sku: `${sku}-${size}`,
      size,
      color,
      colorHex: sanitizeString(req.body.colorHex, 16) || '#111111',
      stockQuantity,
    });

    if (Array.isArray(req.body.images)) {
      const imgs = req.body.images
        .filter((img): img is { url: string; altText?: string } => isPlainObject(img) && typeof img.url === 'string' && img.url.trim().length > 0)
        .slice(0, 8);
      for (let i = 0; i < imgs.length; i++) {
        await db.insert(productImages).values({
          productId: created.id,
          url: imgs[i].url.trim(),
          altText: sanitizeString(imgs[i].altText, 120) || name,
          sortOrder: i,
        });
      }
    }

    await logAudit(req, 'PRODUCT_CREATED', 'product', String(created.id), `Created ${name} (${sku})`);
    res.status(201).json({ product: created });
  } catch (error) {
    console.error('Create product error:', error);
    res.status(500).json({ error: 'Could not create product.' });
  }
});

// Full Individual Product + Images + Variants Edit (PUT or PATCH)
async function handleFullProductUpdate(req: SLAuthRequest, res: Response) {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const id = Number(req.params.id);
  try {
    const [existing] = await db.select().from(products).where(eq(products.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const originalPricePaise =
      req.body.originalPricePaise !== undefined
        ? Math.max(100, Math.round(Number(req.body.originalPricePaise)))
        : existing.originalPricePaise;
    const sellingPricePaise =
      req.body.sellingPricePaise !== undefined
        ? Math.max(100, Math.min(originalPricePaise, Math.round(Number(req.body.sellingPricePaise))))
        : existing.sellingPricePaise;
    const discountPercent =
      originalPricePaise > sellingPricePaise
        ? Math.round(((originalPricePaise - sellingPricePaise) * 100) / originalPricePaise)
        : 0;

    const status =
      typeof req.body.status === 'string' && ['published', 'draft', 'archived'].includes(req.body.status)
        ? req.body.status
        : existing.status;

    const sizesArray = Array.isArray(req.body.sizes)
      ? req.body.sizes.map((s) => sanitizeString(s, 20)).filter(Boolean)
      : null;
    const colorsArray = Array.isArray(req.body.colors)
      ? req.body.colors.map((c) => sanitizeString(c, 40)).filter(Boolean)
      : null;

    const categoryId =
      req.body.categoryId !== undefined && Number.isFinite(Number(req.body.categoryId))
        ? Number(req.body.categoryId)
        : existing.categoryId;

    const [updated] = await db
      .update(products)
      .set({
        name: sanitizeString(req.body.name, 120) || existing.name,
        sku: sanitizeString(req.body.sku, 40).toUpperCase() || existing.sku,
        description: sanitizeString(req.body.description, 2000) || existing.description,
        categoryId,
        originalPricePaise,
        sellingPricePaise,
        discountPercent,
        sizesJson: sizesArray && sizesArray.length > 0 ? JSON.stringify(sizesArray) : existing.sizesJson,
        colorsJson: colorsArray && colorsArray.length > 0 ? JSON.stringify(colorsArray) : existing.colorsJson,
        fabric: sanitizeString(req.body.fabric, 100) || existing.fabric,
        fit: sanitizeString(req.body.fit, 100) || existing.fit,
        visualMotif: sanitizeString(req.body.visualMotif, 32) || existing.visualMotif,
        status,
        featured: req.body.featured !== undefined ? Boolean(req.body.featured) : existing.featured,
        isNewArrival: req.body.isNewArrival !== undefined ? Boolean(req.body.isNewArrival) : existing.isNewArrival,
        isBestSeller: req.body.isBestSeller !== undefined ? Boolean(req.body.isBestSeller) : existing.isBestSeller,
        updatedAt: new Date(),
      })
      .where(eq(products.id, id))
      .returning();

    if (Array.isArray(req.body.images)) {
      await db.delete(productImages).where(eq(productImages.productId, id));
      const cleanImgs = req.body.images
        .filter((img): img is { url: string; altText?: string } => isPlainObject(img) && typeof img.url === 'string' && img.url.trim().length > 0)
        .slice(0, 10);
      for (let i = 0; i < cleanImgs.length; i++) {
        await db.insert(productImages).values({
          productId: id,
          url: cleanImgs[i].url.trim(),
          altText: sanitizeString(cleanImgs[i].altText, 120) || updated.name,
          sortOrder: i,
        });
      }
    }

    if (Array.isArray(req.body.variants)) {
      for (const rawVar of req.body.variants) {
        if (!isPlainObject(rawVar)) continue;
        const vSize = sanitizeString(rawVar.size, 20) || 'M';
        const vColor = sanitizeString(rawVar.color, 40) || 'Obsidian Black';
        const vColorHex = sanitizeString(rawVar.colorHex, 16) || '#111111';
        const vStock = Math.max(0, Math.round(Number(rawVar.stockQuantity) || 0));
        const vThreshold = Math.max(0, Math.round(Number(rawVar.lowStockThreshold) || 5));
        const vSku = sanitizeString(rawVar.sku, 50).toUpperCase() || `${updated.sku}-${vSize}-${vColor.slice(0, 3).toUpperCase()}`;

        if (rawVar.id && Number.isFinite(Number(rawVar.id)) && Number(rawVar.id) > 0) {
          await db
            .update(productVariants)
            .set({
              size: vSize,
              color: vColor,
              colorHex: vColorHex,
              sku: vSku,
              stockQuantity: vStock,
              lowStockThreshold: vThreshold,
              updatedAt: new Date(),
            })
            .where(eq(productVariants.id, Number(rawVar.id)));
        } else {
          await db.insert(productVariants).values({
            productId: id,
            sku: `${vSku}-${Math.floor(10 + Math.random() * 89)}`,
            size: vSize,
            color: vColor,
            colorHex: vColorHex,
            stockQuantity: vStock,
            lowStockThreshold: vThreshold,
          });
        }
      }
    }

    await logAudit(req, 'PRODUCT_UPDATED', 'product', String(id), `Updated ${updated.name} (₹${sellingPricePaise / 100})`);
    res.json({ product: updated });
  } catch (error) {
    console.error('Update product error:', error);
    res.status(500).json({ error: 'Could not update product.' });
  }
}

slAdminRouter.patch('/products/:id', handleFullProductUpdate);
slAdminRouter.put('/products/:id', handleFullProductUpdate);

// Delete or Archive Product
slAdminRouter.delete('/products/:id', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const permanent = req.query.permanent === 'true';
  try {
    if (permanent) {
      await db.delete(products).where(eq(products.id, id));
      await logAudit(req, 'PRODUCT_DELETED', 'product', String(id), `Permanently deleted product #${id}`);
    } else {
      await db.update(products).set({ status: 'archived', updatedAt: new Date() }).where(eq(products.id, id));
      await logAudit(req, 'PRODUCT_ARCHIVED', 'product', String(id), `Archived product #${id}`);
    }
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Product has existing order history and was archived instead or cannot be deleted.' });
  }
});

// Variant CRUD (Create / Stock / Delete)
slAdminRouter.post('/products/:id/variants', async (req: SLAuthRequest, res: Response) => {
  const productId = Number(req.params.id);
  const size = sanitizeString(req.body?.size, 20) || 'M';
  const color = sanitizeString(req.body?.color, 40) || 'Obsidian Black';
  const colorHex = sanitizeString(req.body?.colorHex, 16) || '#111111';
  const stockQuantity = Math.max(0, Math.round(Number(req.body?.stockQuantity) || 0));
  const sku = sanitizeString(req.body?.sku, 50).toUpperCase() || `VAR-${productId}-${size}-${Math.floor(100 + Math.random() * 899)}`;
  try {
    const [created] = await db
      .insert(productVariants)
      .values({ productId, sku, size, color, colorHex, stockQuantity })
      .returning();
    await logAudit(req, 'VARIANT_CREATED', 'variant', String(created.id), `Added ${sku} (${size}/${color})`);
    res.status(201).json({ variant: created });
  } catch {
    res.status(400).json({ error: 'Could not add variant (SKU must be unique).' });
  }
});

slAdminRouter.delete('/variants/:id', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  try {
    await db.delete(productVariants).where(eq(productVariants.id, id));
    await logAudit(req, 'VARIANT_DELETED', 'variant', String(id), `Deleted variant #${id}`);
    res.json({ ok: true });
  } catch {
    res.status(400).json({ error: 'Cannot delete variant linked to existing order items.' });
  }
});

// Adjust Variant Stock
slAdminRouter.post('/variants/:id/stock', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const delta = Math.round(Number(req.body?.delta) || 0);
  try {
    const [v] = await db.select().from(productVariants).where(eq(productVariants.id, id));
    if (!v) {
      res.status(404).json({ error: 'Variant not found.' });
      return;
    }
    const nextQty = Math.max(0, v.stockQuantity + delta);
    const [updated] = await db
      .update(productVariants)
      .set({ stockQuantity: nextQty, updatedAt: new Date() })
      .where(eq(productVariants.id, id))
      .returning();

    await logAudit(req, 'STOCK_ADJUSTED', 'variant', String(id), `${v.sku} stock -> ${nextQty}`);
    res.json({ variant: updated });
  } catch {
    res.status(500).json({ error: 'Stock update failed.' });
  }
});

// Create Category
slAdminRouter.post('/categories', async (req: SLAuthRequest, res: Response) => {
  const name = sanitizeString(req.body?.name, 60);
  const description = sanitizeString(req.body?.description, 200);
  if (name.length < 2) {
    res.status(400).json({ error: 'Category name required.' });
    return;
  }
  const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  try {
    const [cat] = await db.insert(categories).values({ name, slug, description: description || name }).returning();
    await logAudit(req, 'CATEGORY_CREATED', 'category', String(cat.id), `Created ${name}`);
    res.status(201).json({ category: cat });
  } catch {
    res.status(400).json({ error: 'Category already exists or invalid.' });
  }
});

// Verify / Reject / Refund UPI Payment
slAdminRouter.post('/payments/:id/verify', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const id = Number(req.params.id);
  const decision = sanitizeString(req.body.decision, 24); // 'verified' | 'failed' | 'refunded'
  const note = sanitizeString(req.body.note, 200) || 'Verified against merchant bank statement';

  if (!['verified', 'failed', 'refunded'].includes(decision)) {
    res.status(400).json({ error: 'Invalid payment verification decision.' });
    return;
  }

  try {
    const result = await db.transaction(async (tx) => {
      const [payment] = await tx.select().from(payments).where(eq(payments.id, id));
      if (!payment) throw new Error('Payment record not found.');

      const [order] = await tx.select().from(orders).where(eq(orders.id, payment.orderId));
      if (!order) throw new Error('Order not found.');

      const items = await tx.select().from(orderItems).where(eq(orderItems.orderId, order.id));
      const timeline = JSON.parse(order.timelineJson || '[]') as {
        status: string;
        note: string;
        timestamp: string;
      }[];

      if (decision === 'verified' && payment.status !== 'verified') {
        for (const item of items) {
          const [v] = await tx
            .select()
            .from(productVariants)
            .where(eq(productVariants.id, item.variantId));
          if (v) {
            await tx
              .update(productVariants)
              .set({
                reservedQuantity: Math.max(0, v.reservedQuantity - item.quantity),
                soldQuantity: v.soldQuantity + item.quantity,
                updatedAt: new Date(),
              })
              .where(eq(productVariants.id, v.id));
          }
        }
        timeline.push({
          status: 'Payment Verified & Order Confirmed',
          note: `UPI UTR ${payment.utrReference || 'Ref'} verified (${note}).`,
          timestamp: new Date().toISOString(),
        });
      } else if (decision === 'failed' && payment.status === 'pending') {
        for (const item of items) {
          const [v] = await tx
            .select()
            .from(productVariants)
            .where(eq(productVariants.id, item.variantId));
          if (v) {
            await tx
              .update(productVariants)
              .set({
                reservedQuantity: Math.max(0, v.reservedQuantity - item.quantity),
                stockQuantity: v.stockQuantity + item.quantity,
                updatedAt: new Date(),
              })
              .where(eq(productVariants.id, v.id));
          }
        }
        timeline.push({
          status: 'Payment Failed',
          note: `Payment rejected (${note}). Reserved stock restored.`,
          timestamp: new Date().toISOString(),
        });
      } else if (decision === 'refunded') {
        timeline.push({
          status: 'Refunded',
          note: `Refund processed (${note}).`,
          timestamp: new Date().toISOString(),
        });
      }

      const [updatedPay] = await tx
        .update(payments)
        .set({
          status: decision,
          verifiedBy: req.authUser?.email || 'admin',
          verificationNote: note,
          verifiedAt: new Date(),
        })
        .where(eq(payments.id, payment.id))
        .returning();

      const nextOrderStatus =
        decision === 'verified'
          ? 'confirmed'
          : decision === 'failed'
            ? 'cancelled'
            : 'returned';

      const [updatedOrd] = await tx
        .update(orders)
        .set({
          paymentStatus: decision,
          status: nextOrderStatus,
          timelineJson: JSON.stringify(timeline),
          updatedAt: new Date(),
        })
        .where(eq(orders.id, order.id))
        .returning();

      return { payment: updatedPay, order: updatedOrd };
    });

    await logAudit(
      req,
      'PAYMENT_VERIFICATION',
      'payment',
      String(id),
      `Order ${result.order.orderNumber} payment marked ${decision} (${note})`
    );
    res.json(result);
  } catch (error) {
    res.status(400).json({ error: error instanceof Error ? error.message : 'Verification error.' });
  }
});

// Update Order Fulfillment Status
slAdminRouter.patch('/orders/:id/status', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = sanitizeString(req.body?.status, 32);
  const carrier = sanitizeString(req.body?.carrier, 64);
  const trackingNumber = sanitizeString(req.body?.trackingNumber, 64);

  if (!['confirmed', 'packed', 'shipped', 'delivered', 'cancelled'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }

  try {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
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
      status: status.charAt(0).toUpperCase() + status.slice(1),
      note: trackingNumber
        ? `Dispatched via ${carrier || 'Courier'} (${trackingNumber})`
        : `Order status updated to ${status}.`,
      timestamp: new Date().toISOString(),
    });

    const [updated] = await db
      .update(orders)
      .set({
        status,
        carrier: carrier || order.carrier,
        trackingNumber: trackingNumber || order.trackingNumber,
        timelineJson: JSON.stringify(timeline),
        updatedAt: new Date(),
      })
      .where(eq(orders.id, id))
      .returning();

    await logAudit(req, 'ORDER_STATUS_UPDATED', 'order', String(id), `${order.orderNumber} -> ${status}`);
    res.json({ order: updated });
  } catch {
    res.status(500).json({ error: 'Could not update order status.' });
  }
});

// Update Store / UPI / Delivery / Banner Settings
slAdminRouter.patch('/settings', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  try {
    const [current] = await db.select().from(storeSettings);
    const [updated] = await db
      .update(storeSettings)
      .set({
        upiId: sanitizeString(req.body.upiId, 80) || current.upiId,
        merchantName: sanitizeString(req.body.merchantName, 80) || current.merchantName,
        whatsappNumber: sanitizeString(req.body.whatsappNumber, 24) || current.whatsappNumber,
        freeShippingThresholdPaise:
          req.body.freeShippingThresholdPaise !== undefined
            ? Math.max(0, Math.round(Number(req.body.freeShippingThresholdPaise)))
            : current.freeShippingThresholdPaise,
        shippingChargePaise:
          req.body.shippingChargePaise !== undefined
            ? Math.max(0, Math.round(Number(req.body.shippingChargePaise)))
            : current.shippingChargePaise,
        heroTitle: sanitizeString(req.body.heroTitle, 140) || current.heroTitle,
        heroSubtitle: sanitizeString(req.body.heroSubtitle, 280) || current.heroSubtitle,
        announcementText: sanitizeString(req.body.announcementText, 200) || current.announcementText,
        updatedAt: new Date(),
      })
      .where(eq(storeSettings.id, current.id))
      .returning();

    await logAudit(req, 'SETTINGS_UPDATED', 'store_settings', String(current.id), `Updated UPI (${updated.upiId}), delivery & banners.`);
    res.json({ settings: updated });
  } catch {
    res.status(500).json({ error: 'Could not save store settings.' });
  }
});

// Coupons CRUD
slAdminRouter.post('/coupons', async (req: SLAuthRequest, res: Response) => {
  const code = sanitizeString(req.body?.code, 24).toUpperCase().replace(/[^A-Z0-9_-]/g, '');
  const discountValue = Math.max(1, Math.round(Number(req.body?.discountValue) || 10));
  const minOrderPaise = Math.max(0, Math.round(Number(req.body?.minOrderPaise) || 0));
  if (code.length < 3) {
    res.status(400).json({ error: 'Coupon code required.' });
    return;
  }
  try {
    const [created] = await db
      .insert(coupons)
      .values({
        code,
        description: sanitizeString(req.body?.description, 160) || `${discountValue}% off`,
        discountType: req.body?.discountType === 'fixed' ? 'fixed' : 'percentage',
        discountValue,
        minOrderPaise,
        expiresAt: new Date(Date.now() + 60 * 86400 * 1000),
      })
      .returning();
    await logAudit(req, 'COUPON_CREATED', 'coupon', String(created.id), `Created ${code}`);
    res.status(201).json({ coupon: created });
  } catch {
    res.status(400).json({ error: 'Coupon code already exists.' });
  }
});

slAdminRouter.patch('/coupons/:id/toggle', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const [cpn] = await db.select().from(coupons).where(eq(coupons.id, id));
  if (!cpn) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  const [updated] = await db
    .update(coupons)
    .set({ active: !cpn.active })
    .where(eq(coupons.id, id))
    .returning();
  res.json({ coupon: updated });
});

// Returns & Reviews & Support Moderation
slAdminRouter.patch('/returns/:id', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = sanitizeString(req.body?.status, 24);
  if (!['approved', 'rejected', 'refunded'].includes(status)) {
    res.status(400).json({ error: 'Invalid status.' });
    return;
  }
  const [updated] = await db.update(returns).set({ status }).where(eq(returns.id, id)).returning();
  await logAudit(req, 'RETURN_UPDATED', 'return', String(id), `Return #${id} -> ${status}`);
  res.json({ returnRequest: updated });
});

slAdminRouter.patch('/reviews/:id/toggle', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const [rev] = await db.select().from(reviews).where(eq(reviews.id, id));
  if (!rev) {
    res.status(404).json({ error: 'Review not found.' });
    return;
  }
  const [updated] = await db
    .update(reviews)
    .set({ approved: !rev.approved })
    .where(eq(reviews.id, id))
    .returning();
  res.json({ review: updated });
});

slAdminRouter.patch('/support/:id', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  const status = sanitizeString(req.body?.status, 24) || 'resolved';
  const [updated] = await db
    .update(supportTickets)
    .set({ status })
    .where(eq(supportTickets.id, id))
    .returning();
  res.json({ ticket: updated });
});

// CSV Export with CSV formula injection protection
function csvSafe(val: unknown): string {
  const raw = String(val ?? '');
  const escaped = /^[=+\-@]/.test(raw) ? `'${raw}` : raw;
  return `"${escaped.replace(/"/g, '""')}"`;
}

slAdminRouter.get('/export/orders.csv', async (req: SLAuthRequest, res: Response) => {
  const list = await db.select().from(orders).orderBy(desc(orders.createdAt));
  await logAudit(req, 'EXPORT_ORDERS_CSV', 'report', 'orders', 'Exported SL Enterprises orders CSV.');
  const header = 'OrderNumber,Date,Customer,Email,Phone,Status,PaymentStatus,TotalINR,Coupon';
  const rows = list.map((o) =>
    [
      csvSafe(o.orderNumber),
      csvSafe(o.createdAt.toISOString()),
      csvSafe(o.customerName),
      csvSafe(o.customerEmail),
      csvSafe(o.customerPhone),
      csvSafe(o.status),
      csvSafe(o.paymentStatus),
      csvSafe((o.totalPaise / 100).toFixed(2)),
      csvSafe(o.couponCode || ''),
    ].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="sl-enterprises-orders.csv"');
  res.send([header, ...rows].join('\n'));
});

slAdminRouter.get('/export/source.pdf', async (req: SLAuthRequest, res: Response) => {
  const pdfPath = path.resolve(process.cwd(), 'SL_ENTERPRISES_All_Files.pdf');
  if (!fs.existsSync(pdfPath)) {
    res.status(404).json({ error: 'Source archive PDF not found.' });
    return;
  }
  await logAudit(req, 'EXPORT_SOURCE_PDF', 'report', 'source_pdf', 'Downloaded complete project source PDF.');
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="SL_ENTERPRISES_All_Files.pdf"');
  res.sendFile(pdfPath);
});

// Update About Us, Contact Us, Footer, or Banners CMS Content
slAdminRouter.put('/site-content', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  try {
    await ensureDatabaseSeeded();
    const [existing] = await db.select().from(siteContent);
    const nextAbout = isPlainObject(req.body.aboutContent)
      ? JSON.stringify(req.body.aboutContent)
      : existing.aboutJson;
    const nextContact = isPlainObject(req.body.contactContent)
      ? JSON.stringify(req.body.contactContent)
      : existing.contactJson;
    const nextFooter = isPlainObject(req.body.footerContent)
      ? JSON.stringify(req.body.footerContent)
      : existing.footerJson;
    const nextBanners = Array.isArray(req.body.bannersContent)
      ? JSON.stringify(req.body.bannersContent)
      : existing.bannersJson;

    if (nextAbout.length > 3_500_000 || nextContact.length > 200_000 || nextFooter.length > 1_500_000 || nextBanners.length > 2_000_000) {
      res.status(400).json({ error: 'CMS payload exceeds maximum upload size.' });
      return;
    }

    await db
      .update(siteContent)
      .set({
        aboutJson: nextAbout,
        contactJson: nextContact,
        footerJson: nextFooter,
        bannersJson: nextBanners,
        updatedAt: new Date(),
      })
      .where(eq(siteContent.id, existing.id));

    if (isPlainObject(req.body.contactContent)) {
      const [settingsRow] = await db.select().from(storeSettings);
      if (settingsRow) {
        const wa = sanitizeString(req.body.contactContent.whatsapp, 24);
        const em = sanitizeString(req.body.contactContent.email, 120);
        await db
          .update(storeSettings)
          .set({
            whatsappNumber: wa || settingsRow.whatsappNumber,
            supportEmail: em || settingsRow.supportEmail,
            updatedAt: new Date(),
          })
          .where(eq(storeSettings.id, settingsRow.id));
      }
    }

    await logAudit(
      req,
      'SITE_CONTENT_UPDATED',
      'site_content',
      String(existing.id),
      'Updated published storefront CMS content & banners.'
    );
    res.json({ ok: true });
  } catch (error) {
    console.error('Update site content error:', error);
    res.status(500).json({ error: 'Could not save website content.' });
  }
});

// Update Enquiry Status or Record Reply History
slAdminRouter.patch('/enquiries/:id', async (req: SLAuthRequest, res: Response) => {
  if (!isPlainObject(req.body)) {
    res.status(400).json({ error: 'Invalid payload.' });
    return;
  }
  const id = Number(req.params.id);
  const requestedStatus = sanitizeString(req.body.status, 24);
  const replyMessage = sanitizeString(req.body.replyMessage, 2000);
  const allowedStatuses = ['New', 'In Progress', 'Replied', 'Resolved'];

  try {
    const [existing] = await db.select().from(contactEnquiries).where(eq(contactEnquiries.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }

    const history = JSON.parse(existing.historyJson || '[]') as {
      type: string;
      actor: string;
      status?: string;
      note: string;
      timestamp: string;
    }[];

    let nextStatus = existing.status;
    if (allowedStatuses.includes(requestedStatus)) {
      nextStatus = requestedStatus;
    } else if (replyMessage) {
      nextStatus = 'Replied';
    }

    const actor = req.authUser?.email || 'admin@slenterprises.in';
    if (replyMessage) {
      history.push({
        type: 'reply',
        actor,
        status: nextStatus,
        note: replyMessage,
        timestamp: new Date().toISOString(),
      });
    } else if (nextStatus !== existing.status) {
      history.push({
        type: 'status',
        actor,
        status: nextStatus,
        note: `Status updated from ${existing.status} to ${nextStatus}.`,
        timestamp: new Date().toISOString(),
      });
    }

    const [updated] = await db
      .update(contactEnquiries)
      .set({
        status: nextStatus,
        historyJson: JSON.stringify(history),
        updatedAt: new Date(),
      })
      .where(eq(contactEnquiries.id, id))
      .returning();

    await logAudit(
      req,
      replyMessage ? 'ENQUIRY_REPLIED' : 'ENQUIRY_STATUS_UPDATED',
      'contact_enquiry',
      String(id),
      `${existing.enquiryNumber} -> ${nextStatus}`
    );
    res.json({ enquiry: updated });
  } catch (error) {
    console.error('Update enquiry error:', error);
    res.status(500).json({ error: 'Could not update enquiry.' });
  }
});

// Delete Spam Enquiry
slAdminRouter.delete('/enquiries/:id', async (req: SLAuthRequest, res: Response) => {
  const id = Number(req.params.id);
  try {
    const [existing] = await db.select().from(contactEnquiries).where(eq(contactEnquiries.id, id));
    if (!existing) {
      res.status(404).json({ error: 'Enquiry not found.' });
      return;
    }
    await db.delete(contactEnquiries).where(eq(contactEnquiries.id, id));
    await logAudit(
      req,
      'ENQUIRY_DELETED',
      'contact_enquiry',
      String(id),
      `Deleted spam/archived enquiry ${existing.enquiryNumber}`
    );
    res.json({ ok: true });
  } catch {
    res.status(500).json({ error: 'Could not delete enquiry.' });
  }
});

// Export Enquiries Report CSV
slAdminRouter.get('/export/enquiries.csv', async (req: SLAuthRequest, res: Response) => {
  const list = await db.select().from(contactEnquiries).orderBy(desc(contactEnquiries.createdAt));
  await logAudit(req, 'EXPORT_ENQUIRIES_CSV', 'report', 'enquiries', 'Exported SL Enterprises enquiries CSV.');
  const header = 'EnquiryNumber,Date,Name,Email,Phone,Subject,Status,Message';
  const rows = list.map((e) =>
    [
      csvSafe(e.enquiryNumber),
      csvSafe(e.createdAt.toISOString()),
      csvSafe(e.name),
      csvSafe(e.email),
      csvSafe(e.phone || ''),
      csvSafe(e.subject),
      csvSafe(e.status),
      csvSafe(e.message),
    ].join(',')
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="sl-enterprises-enquiries.csv"');
  res.send([header, ...rows].join('\n'));
});

// Owner Support Chat Reply & Status
slAdminRouter.post('/support-chats/:threadId/reply', async (req: SLAuthRequest, res: Response) => {
  const threadId = Number(req.params.threadId);
  const message = sanitizeString(req.body?.message, 1500);
  if (!Number.isFinite(threadId) || !message) {
    res.status(400).json({ error: 'Reply message required.' });
    return;
  }
  try {
    const [thread] = await db.select().from(supportChatThreads).where(eq(supportChatThreads.id, threadId));
    if (!thread) {
      res.status(404).json({ error: 'Chat thread not found.' });
      return;
    }
    const [msg] = await db
      .insert(supportChatMessages)
      .values({
        threadId,
        senderRole: 'owner',
        senderName: req.authUser?.name || 'Owner Concierge',
        message,
      })
      .returning();

    await db
      .update(supportChatThreads)
      .set({ status: 'active', updatedAt: new Date() })
      .where(eq(supportChatThreads.id, threadId));

    await logAudit(req, 'SUPPORT_CHAT_REPLIED', 'support_chat', String(threadId), `Replied to ${thread.customerEmail}`);
    res.status(201).json({ message: msg });
  } catch (error) {
    console.error('Owner chat reply error:', error);
    res.status(500).json({ error: 'Could not send chat reply.' });
  }
});

slAdminRouter.patch('/support-chats/:threadId', async (req: SLAuthRequest, res: Response) => {
  const threadId = Number(req.params.threadId);
  const status = sanitizeString(req.body?.status, 24);
  if (!['open', 'active', 'resolved'].includes(status)) {
    res.status(400).json({ error: 'Invalid chat status.' });
    return;
  }
  const [updated] = await db
    .update(supportChatThreads)
    .set({ status, updatedAt: new Date() })
    .where(eq(supportChatThreads.id, threadId))
    .returning();
  await logAudit(req, 'SUPPORT_CHAT_STATUS', 'support_chat', String(threadId), `Status -> ${status}`);
  res.json({ thread: updated });
});

// Owner Security Settings: Rotate Owner Passcode
slAdminRouter.post('/security/change-password', async (req: SLAuthRequest, res: Response) => {
  if (env.adminPasscode) {
    res.status(403).json({
      error: 'ADMIN_PASSCODE is currently locked by server environment secrets. Update ADMIN_PASSCODE in Settings -> Secrets.',
    });
    return;
  }
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New owner password must be at least 8 characters.' });
    return;
  }

  try {
    const [settings] = await db.select().from(storeSettings);
    if (settings?.adminPasscodeHash && !verifyPassword(currentPassword, settings.adminPasscodeHash)) {
      res.status(401).json({ error: 'Current owner password is incorrect.' });
      return;
    }
    await db
      .update(storeSettings)
      .set({ adminPasscodeHash: hashPassword(newPassword), updatedAt: new Date() })
      .where(eq(storeSettings.id, settings.id));

    await logAudit(req, 'OWNER_PASSWORD_ROTATED', 'security', 'store_settings', 'Owner rotated primary portal password.');
    res.json({ ok: true });
  } catch (error) {
    console.error('Owner password rotation error:', error);
    res.status(500).json({ error: 'Could not update owner password.' });
  }
});
