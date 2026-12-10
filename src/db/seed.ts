import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  auditLogs,
  categories,
  contactEnquiries,
  coupons,
  notifications,
  productImages,
  productVariants,
  products,
  siteContent,
  storeSettings,
  supportTickets,
  users,
} from './schema.ts';
import { hashPassword } from '../../server/utils/crypto.ts';

export const SL_CLOTHING_LOGO_URL = '/assets/aistudio/Screenshot_2026-12-09_110534_9555fb37.png';

export const DEFAULT_ABOUT_CONTENT = {
  companyIntro: {
    heading: 'SL ENTERPRISES & SL Clothing',
    subtitle: 'Architectural Monochrome & Heavyweight Celestial Streetwear',
    description:
      'Founded with a dedication to heavyweight 240 GSM combed cotton, crisp drop-shoulder silhouettes, and understated monochrome craft, SL Enterprises brings limited-run streetwear tees under our signature label SL Clothing.',
    imageUrl: SL_CLOTHING_LOGO_URL,
    published: true,
  },
  ourStory: {
    heading: 'Our Story',
    body: 'What began as a studio dedicated to refined fabric weight and high-contrast celestial artwork evolved into SL Enterprises: a direct-to-consumer clothing house uniting small-batch garment dyeing, screen-printed atelier graphics, and nationwide fulfillment.',
    published: true,
  },
  mission: {
    heading: 'Our Mission',
    body: 'To craft breathable, heavyweight everyday streetwear using verified natural cotton—delivered at honest ₹799 studio pricing with direct UPI and online checkout.',
    published: true,
  },
  vision: {
    heading: 'Our Vision',
    body: 'To become India’s most trusted contemporary streetwear house where signature graphic design meets durable heavyweight textiles and accountable fulfillment.',
    published: true,
  },
  values: {
    heading: 'Our Core Values',
    items: [
      { id: 'v1', title: 'Heavyweight Cotton', description: '240 GSM bio-washed combed cotton engineered for structured drape and zero shrinkage.' },
      { id: 'v2', title: 'Measured Production', description: 'Small numbered garment runs that eliminate deadstock and preserve print precision.' },
      { id: 'v3', title: 'Transparent Commerce', description: 'Flat ₹799 inclusive INR pricing and verified UPI settlements with full tracking visibility.' },
    ],
    published: true,
  },
  whyChooseUs: {
    heading: 'Why Choose SL Clothing',
    items: [
      { id: 'w1', title: 'Drop-Shoulder Oversized Block', description: 'Graded on contemporary streetwear proportions for clean drape across every size.' },
      { id: 'w2', title: 'Verified Bank Reconciliation', description: 'Direct UPI payments to bulkundeatharv@oksbi reconciled strictly against merchant bank records.' },
      { id: 'w3', title: '14-Day Exchange Assurance', description: 'Hassle-free size exchanges and dedicated concierge support via phone, email, and WhatsApp.' },
    ],
    published: true,
  },
  productsServices: {
    heading: 'Our Products & Services',
    body: 'Signature SL Clothing Celestial Star oversized drop-shoulder tees in Espresso Brown, Charcoal Washed, Pure White, Pitch Black, Sand Cream, and Midnight Navy.',
    items: [
      { id: 'ps1', title: 'Oversized Drop-Shoulder Tees', description: 'High-density front crest & full back celestial graphic editions.' },
      { id: 'ps2', title: 'Small-Batch Washed Finishes', description: 'Enzyme-washed Charcoal and deep-dyed Espresso, Navy, Sand, White, and Black.' },
      { id: 'ps3', title: 'Direct Order Concierge', description: 'Live customer support chat and dispatch tracking via WhatsApp and Order Concierge.' },
    ],
    published: true,
  },
  achievements: {
    heading: 'Business Milestones',
    items: [
      { id: 'a1', metric: '12,500+', label: 'Garments Delivered Pan-India' },
      { id: 'a2', metric: '4.9 ★', label: 'Verified Customer Rating' },
      { id: 'a3', metric: '28+ Cities', label: 'Express Insured Dispatch' },
      { id: 'a4', metric: '240 GSM', label: 'Combed French Cotton' },
    ],
    published: true,
  },
  team: {
    heading: 'Leadership & Atelier Team',
    members: [
      {
        id: 't1',
        name: 'Atharv Bulkunde',
        role: 'Founder & Managing Director',
        bio: 'Leads textile sourcing, direct UPI financial operations, and brand strategy at SL Enterprises.',
        imageUrl: '',
      },
      {
        id: 't2',
        name: 'Zoya Siddiqui',
        role: 'Creative Director · SL Clothing',
        bio: 'Oversees silhouette architecture, monochrome palettes, and seasonal graphic capsules.',
        imageUrl: '',
      },
      {
        id: 't3',
        name: 'Imran Qureshi',
        role: 'Master Cutter & Quality Lead',
        bio: 'Brings 18 years of pattern grading, screen print curing, and fabric inspection expertise.',
        imageUrl: '',
      },
    ],
    published: true,
  },
  gallery: {
    heading: 'Atelier & Studio Gallery',
    items: [
      {
        id: 'g1',
        title: 'Celestial Star Screen Print Studio',
        caption: 'High-opacity puff & matte inks cured on 240 GSM oversized cotton tees.',
        imageUrl: '/assets/aistudio/Screenshot_2026-12-09_110548_739677d0.png',
      },
      {
        id: 'g2',
        title: 'Mineral Washed & Earth Tones',
        caption: 'Charcoal Washed, Espresso Brown, and Sand Cream enzyme-washed colorways.',
        imageUrl: '/assets/aistudio/Screenshot_2026-12-09_110610_13baae12.png',
      },
      {
        id: 'g3',
        title: 'SL Clothing Monogram',
        caption: 'Signature metallic emblem embroidered and stamped across studio packaging.',
        imageUrl: SL_CLOTHING_LOGO_URL,
      },
    ],
    published: true,
  },
  social: {
    heading: 'Connect With Us',
    links: {
      instagram: 'https://www.instagram.com/shauq_libaas/',
      facebook: 'https://www.facebook.com/',
      twitter: 'https://x.com/',
      youtube: 'https://www.youtube.com/',
      linkedin: 'https://www.linkedin.com/',
    },
    published: true,
  },
};

export const DEFAULT_CONTACT_CONTENT = {
  businessName: 'SL ENTERPRISES (SL Clothing)',
  phone: '+91 98201 44510',
  whatsapp: '+919820144510',
  email: 'care@slenterprises.in',
  address: 'Studio 14, Linking Road Apparel Enclave, Bandra West, Mumbai, Maharashtra 400050, India',
  googleMapsUrl: 'https://maps.google.com/?q=Bandra+West+Mumbai+400050',
  googleMapsQuery: 'Bandra West, Mumbai, Maharashtra 400050',
  workingHours: 'Monday – Saturday: 10:30 AM – 8:00 PM IST · Sunday: By Appointment',
  socialLinks: {
    instagram: 'https://www.instagram.com/shauq_libaas/',
    facebook: 'https://www.facebook.com/',
    twitter: 'https://x.com/',
    youtube: 'https://www.youtube.com/',
    linkedin: 'https://www.linkedin.com/',
  },
};

export const DEFAULT_FOOTER_CONTENT = {
  logoUrl: SL_CLOTHING_LOGO_URL,
  logoText: 'SL ENTERPRISES',
  description:
    'Contemporary oversized streetwear curated by SL Clothing & SL Enterprises. Verified UPI settlements and insured pan-India dispatch.',
  copyrightText: '© 2026 SL Enterprises. All rights reserved.',
  showAbout: true,
  showContact: true,
  showPrivacy: true,
  showTerms: true,
  showReturns: true,
  showShipping: true,
  socialLinks: {
    instagram: 'https://www.instagram.com/shauq_libaas/',
    facebook: 'https://www.facebook.com/',
    twitter: 'https://x.com/',
    youtube: 'https://www.youtube.com/',
    linkedin: 'https://www.linkedin.com/',
  },
  shippingPolicyHeading: 'Shipping & Dispatch Policy',
  shippingPolicyBody:
    'Orders confirmed after UPI verification are dispatched within 24–48 business hours via BlueDart Express or Delhivery Air. Pan-India delivery takes 2–5 business days. Orders above ₹2,999 qualify for complimentary insured shipping; orders below ₹2,999 carry a flat ₹149 shipping fee.',
};

let seedPromise: Promise<void> | null = null;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const [{ value: catCount }] = await db.select({ value: count() }).from(categories);
      const [{ value: prodCount }] = await db.select({ value: count() }).from(products);
      const [{ value: settingsCount }] = await db.select({ value: count() }).from(storeSettings);
      const [{ value: siteContentCount }] = await db.select({ value: count() }).from(siteContent);
      const [{ value: enquiryCount }] = await db.select({ value: count() }).from(contactEnquiries);

      if (Number(settingsCount) === 0) {
        await db.insert(storeSettings).values({
          storeName: 'SL ENTERPRISES',
          upiId: 'bulkundeatharv@oksbi',
          merchantName: 'SL Enterprises',
          whatsappNumber: '+919820144510',
          supportEmail: 'care@slenterprises.in',
          freeShippingThresholdPaise: 299900,
          shippingChargePaise: 14900,
          gstRatePercent: 12,
          heroTitle: 'Celestial Star Oversized Drop.',
          heroSubtitle:
            '240 GSM heavyweight drop-shoulder streetwear tees curated by SL Clothing · Flat ₹799 across all 6 studio colorways.',
          announcementText:
            'SL Clothing Drop · Every Oversized Tee ₹799 · Verified UPI (bulkundeatharv@oksbi)',
        });
      }

      if (Number(siteContentCount) === 0) {
        await db.insert(siteContent).values({
          aboutJson: JSON.stringify(DEFAULT_ABOUT_CONTENT),
          contactJson: JSON.stringify(DEFAULT_CONTACT_CONTENT),
          footerJson: JSON.stringify(DEFAULT_FOOTER_CONTENT),
          bannersJson: '[]',
        });
      }

      if (Number(enquiryCount) === 0) {
        await db.insert(contactEnquiries).values({
          enquiryNumber: 'ENQ-SL-1001',
          name: 'Aarav Deshmukh',
          email: 'aarav.deshmukh@example.com',
          phone: '+91 98220 11224',
          subject: 'Oversized Tee Bulk Studio Order',
          message:
            'Looking to order 6 SL Celestial Star Oversized Tees across Charcoal Washed and Espresso Brown in sizes M and L. Could you share dispatch lead time?',
          status: 'New',
          historyJson: JSON.stringify([
            {
              type: 'created',
              actor: 'Aarav Deshmukh',
              status: 'New',
              note: 'Enquiry submitted from Contact Us page.',
              timestamp: new Date(Date.now() - 3600 * 1000).toISOString(),
            },
          ]),
        });
      }

      if (Number(catCount) > 0 && Number(prodCount) > 0) return;

      let catBySlug: Record<string, number> = {};
      if (Number(catCount) === 0) {
        const insertedCats = await db
          .insert(categories)
          .values([
            {
              name: "Men's Clothing",
              slug: 'mens',
              description: 'Oversized drop-shoulder streetwear tees and heavyweight monochrome staples.',
            },
            {
              name: "Women's Clothing",
              slug: 'womens',
              description: 'Relaxed celestial graphic tees and studio earth-tone silhouettes.',
            },
            {
              name: "Kids' Clothing",
              slug: 'kids',
              description: 'Breathable organic cotton daily essentials.',
            },
          ])
          .returning();
        catBySlug = Object.fromEntries(insertedCats.map((c) => [c.slug, c.id]));
      } else {
        const existingCats = await db.select().from(categories);
        catBySlug = Object.fromEntries(existingCats.map((c) => [c.slug, c.id]));
      }

      await db
        .insert(users)
        .values({
          uid: 'demo_customer_sl_01',
          name: 'Zoya Khan',
          email: 'zoya.khan@example.com',
          phone: '+91 98201 55210',
          phoneVerified: true,
          emailVerified: true,
          passwordHash: hashPassword('Shauq@2026'),
          role: 'customer',
        })
        .onConflictDoNothing();

      const seedProducts = [
        {
          sku: 'SL-CL-001',
          slug: 'sl-celestial-tee-espresso-brown',
          name: 'SL Celestial Star Oversized Tee — Espresso Brown',
          description:
            '240 GSM combed cotton oversized drop-shoulder t-shirt in rich Espresso Brown featuring a crisp front celestial star crest and full ribbon-star back print.',
          categoryId: catBySlug.mens || catBySlug.womens,
          originalPricePaise: 99900,
          sellingPricePaise: 79900,
          discountPercent: 20,
          sizesJson: JSON.stringify(['S', 'M', 'L', 'XL']),
          colorsJson: JSON.stringify(['Espresso Brown']),
          fabric: '240 GSM Bio-Washed Combed Cotton',
          fit: 'Unisex Oversized Drop-Shoulder',
          visualMotif: 'shirt',
          status: 'published',
          featured: true,
          isNewArrival: true,
          isBestSeller: true,
          images: [
            { url: '/assets/aistudio/Screenshot_2026-12-09_110610_13baae12.png', altText: 'SL Celestial Espresso Brown Front', sortOrder: 0 },
            { url: '/assets/aistudio/Screenshot_2026-12-09_110620_1089591f.png', altText: 'SL Celestial Espresso Brown Back Print', sortOrder: 1 },
          ],
          variants: [
            { sku: 'SL-CL-001-ESP-S', size: 'S', color: 'Espresso Brown', colorHex: '#3B2820', stock: 12 },
            { sku: 'SL-CL-001-ESP-M', size: 'M', color: 'Espresso Brown', colorHex: '#3B2820', stock: 18 },
            { sku: 'SL-CL-001-ESP-L', size: 'L', color: 'Espresso Brown', colorHex: '#3B2820', stock: 15 },
            { sku: 'SL-CL-001-ESP-XL', size: 'XL', color: 'Espresso Brown', colorHex: '#3B2820', stock: 10 },
          ],
        },
        {
          sku: 'SL-CL-002',
          slug: 'sl-celestial-tee-charcoal-washed',
          name: 'SL Celestial Star Oversized Tee — Charcoal Washed',
          description:
            'Vintage acid-washed Charcoal oversized drop-shoulder tee detailed with our signature white celestial star chest emblem and bold spinal star artwork on the back.',
          categoryId: catBySlug.mens || catBySlug.womens,
          originalPricePaise: 99900,
          sellingPricePaise: 79900,
          discountPercent: 20,
          sizesJson: JSON.stringify(['S', 'M', 'L', 'XL']),
          colorsJson: JSON.stringify(['Charcoal Washed']),
          fabric: '240 GSM Mineral Washed Cotton',
          fit: 'Unisex Oversized Drop-Shoulder',
          visualMotif: 'shirt',
          status: 'published',
          featured: true,
          isNewArrival: true,
          isBestSeller: true,
          images: [
            { url: '/assets/aistudio/Screenshot_2026-12-09_110558_6bff22bd.png', altText: 'SL Celestial Charcoal Washed Front', sortOrder: 0 },
            { url: '/assets/aistudio/Screenshot_2026-12-09_110548_739677d0.png', altText: 'SL Celestial Charcoal Washed Back Print', sortOrder: 1 },
          ],
          variants: [
            { sku: 'SL-CL-002-CHR-S', size: 'S', color: 'Charcoal Washed', colorHex: '#3A3B3E', stock: 14 },
            { sku: 'SL-CL-002-CHR-M', size: 'M', color: 'Charcoal Washed', colorHex: '#3A3B3E', stock: 20 },
            { sku: 'SL-CL-002-CHR-L', size: 'L', color: 'Charcoal Washed', colorHex: '#3A3B3E', stock: 16 },
            { sku: 'SL-CL-002-CHR-XL', size: 'XL', color: 'Charcoal Washed', colorHex: '#3A3B3E', stock: 9 },
          ],
        },
        {
          sku: 'SL-CL-003',
          slug: 'sl-celestial-tee-pure-white',
          name: 'SL Celestial Star Oversized Tee — Pure White',
          description:
            'Crisp Pure White heavyweight drop-shoulder tee contrasted with matte black celestial chest insignia and full-length back ribbon illustration.',
          categoryId: catBySlug.womens || catBySlug.mens,
          originalPricePaise: 99900,
          sellingPricePaise: 79900,
          discountPercent: 20,
          sizesJson: JSON.stringify(['S', 'M', 'L', 'XL']),
          colorsJson: JSON.stringify(['Pure White']),
          fabric: '240 GSM Combed Ring-Spun Cotton',
          fit: 'Unisex Oversized Drop-Shoulder',
          visualMotif: 'shirt',
          status: 'published',
          featured: true,
          isNewArrival: true,
          isBestSeller: true,
          images: [
            { url: '/assets/aistudio/Screenshot_2026-12-09_110656_f47800c5.png', altText: 'SL Celestial Pure White Front', sortOrder: 0 },
            { url: '/assets/aistudio/Screenshot_2026-12-09_110630_708459e5.png', altText: 'SL Celestial Pure White Back Print', sortOrder: 1 },
          ],
          variants: [
            { sku: 'SL-CL-003-WHT-S', size: 'S', color: 'Pure White', colorHex: '#F5F5F4', stock: 15 },
            { sku: 'SL-CL-003-WHT-M', size: 'M', color: 'Pure White', colorHex: '#F5F5F4', stock: 22 },
            { sku: 'SL-CL-003-WHT-L', size: 'L', color: 'Pure White', colorHex: '#F5F5F4', stock: 14 },
            { sku: 'SL-CL-003-WHT-XL', size: 'XL', color: 'Pure White', colorHex: '#F5F5F4', stock: 8 },
          ],
        },
        {
          sku: 'SL-CL-004',
          slug: 'sl-celestial-tee-pitch-black',
          name: 'SL Celestial Star Oversized Tee — Pitch Black',
          description:
            'Deep Pitch Black oversized crewneck finished with high-contrast silver-white celestial star and flowing ribbon artwork across the back.',
          categoryId: catBySlug.mens || catBySlug.womens,
          originalPricePaise: 99900,
          sellingPricePaise: 79900,
          discountPercent: 20,
          sizesJson: JSON.stringify(['S', 'M', 'L', 'XL']),
          colorsJson: JSON.stringify(['Pitch Black']),
          fabric: '240 GSM Bio-Washed Combed Cotton',
          fit: 'Unisex Oversized Drop-Shoulder',
          visualMotif: 'shirt',
          status: 'published',
          featured: true,
          isNewArrival: true,
          isBestSeller: false,
          images: [
            { url: '/assets/aistudio/Screenshot_2026-12-09_110645_57bbc2b4.png', altText: 'SL Celestial Pitch Black Back Print', sortOrder: 0 },
          ],
          variants: [
            { sku: 'SL-CL-004-BLK-S', size: 'S', color: 'Pitch Black', colorHex: '#111113', stock: 16 },
            { sku: 'SL-CL-004-BLK-M', size: 'M', color: 'Pitch Black', colorHex: '#111113', stock: 24 },
            { sku: 'SL-CL-004-BLK-L', size: 'L', color: 'Pitch Black', colorHex: '#111113', stock: 18 },
            { sku: 'SL-CL-004-BLK-XL', size: 'XL', color: 'Pitch Black', colorHex: '#111113', stock: 11 },
          ],
        },
        {
          sku: 'SL-CL-005',
          slug: 'sl-celestial-tee-sand-cream',
          name: 'SL Celestial Star Oversized Tee — Sand Cream',
          description:
            'Warm Sand Cream drop-shoulder t-shirt printed with crisp ink-black celestial star and organic ribbon lines for clean neutral styling.',
          categoryId: catBySlug.womens || catBySlug.mens,
          originalPricePaise: 99900,
          sellingPricePaise: 79900,
          discountPercent: 20,
          sizesJson: JSON.stringify(['S', 'M', 'L', 'XL']),
          colorsJson: JSON.stringify(['Sand Cream']),
          fabric: '240 GSM Combed Cotton Jersey',
          fit: 'Unisex Oversized Drop-Shoulder',
          visualMotif: 'shirt',
          status: 'published',
          featured: false,
          isNewArrival: true,
          isBestSeller: true,
          images: [
            { url: '/assets/aistudio/Screenshot_2026-12-09_110709_53e94c33.png', altText: 'SL Celestial Sand Cream Back Print', sortOrder: 0 },
          ],
          variants: [
            { sku: 'SL-CL-005-SND-S', size: 'S', color: 'Sand Cream', colorHex: '#DED5C3', stock: 12 },
            { sku: 'SL-CL-005-SND-M', size: 'M', color: 'Sand Cream', colorHex: '#DED5C3', stock: 16 },
            { sku: 'SL-CL-005-SND-L', size: 'L', color: 'Sand Cream', colorHex: '#DED5C3', stock: 12 },
            { sku: 'SL-CL-005-SND-XL', size: 'XL', color: 'Sand Cream', colorHex: '#DED5C3', stock: 8 },
          ],
        },
        {
          sku: 'SL-CL-006',
          slug: 'sl-celestial-tee-midnight-navy',
          name: 'SL Celestial Star Oversized Tee — Midnight Navy',
          description:
            'Washed Midnight Navy oversized t-shirt anchored by bright white celestial star iconography down the back.',
          categoryId: catBySlug.mens || catBySlug.womens,
          originalPricePaise: 99900,
          sellingPricePaise: 79900,
          discountPercent: 20,
          sizesJson: JSON.stringify(['S', 'M', 'L', 'XL']),
          colorsJson: JSON.stringify(['Midnight Navy']),
          fabric: '240 GSM Bio-Washed Combed Cotton',
          fit: 'Unisex Oversized Drop-Shoulder',
          visualMotif: 'shirt',
          status: 'published',
          featured: false,
          isNewArrival: true,
          isBestSeller: false,
          images: [
            { url: '/assets/aistudio/Screenshot_2026-12-09_110724_efa900e5.png', altText: 'SL Celestial Midnight Navy Back Print', sortOrder: 0 },
          ],
          variants: [
            { sku: 'SL-CL-006-NVY-S', size: 'S', color: 'Midnight Navy', colorHex: '#1D2538', stock: 11 },
            { sku: 'SL-CL-006-NVY-M', size: 'M', color: 'Midnight Navy', colorHex: '#1D2538', stock: 19 },
            { sku: 'SL-CL-006-NVY-L', size: 'L', color: 'Midnight Navy', colorHex: '#1D2538', stock: 15 },
            { sku: 'SL-CL-006-NVY-XL', size: 'XL', color: 'Midnight Navy', colorHex: '#1D2538', stock: 9 },
          ],
        },
      ];

      for (const sp of seedProducts) {
        const [insertedProd] = await db
          .insert(products)
          .values({
            sku: sp.sku,
            slug: sp.slug,
            name: sp.name,
            description: sp.description,
            categoryId: sp.categoryId,
            originalPricePaise: sp.originalPricePaise,
            sellingPricePaise: sp.sellingPricePaise,
            discountPercent: sp.discountPercent,
            sizesJson: sp.sizesJson,
            colorsJson: sp.colorsJson,
            fabric: sp.fabric,
            fit: sp.fit,
            visualMotif: sp.visualMotif,
            status: sp.status,
            featured: sp.featured,
            isNewArrival: sp.isNewArrival,
            isBestSeller: sp.isBestSeller,
          })
          .returning();

        for (const img of sp.images) {
          await db.insert(productImages).values({
            productId: insertedProd.id,
            url: img.url,
            altText: img.altText,
            sortOrder: img.sortOrder,
          });
        }

        for (const v of sp.variants) {
          await db.insert(productVariants).values({
            productId: insertedProd.id,
            sku: v.sku,
            size: v.size,
            color: v.color,
            colorHex: v.colorHex,
            stockQuantity: v.stock,
            reservedQuantity: 0,
            soldQuantity: 0,
            lowStockThreshold: 5,
          });
        }
      }

      const [{ value: couponCount }] = await db.select({ value: count() }).from(coupons);
      if (Number(couponCount) === 0) {
        await db.insert(coupons).values([
          {
            code: 'SHAUQ15',
            description: '15% off sitewide on SL Clothing drops',
            discountType: 'percentage',
            discountValue: 15,
            minOrderPaise: 70000,
            maxDiscountPaise: 250000,
            expiresAt: new Date(Date.now() + 60 * 86400 * 1000),
            active: true,
          },
          {
            code: 'SL500',
            description: 'Flat ₹500 off orders above ₹2,999',
            discountType: 'fixed',
            discountValue: 50000,
            minOrderPaise: 299900,
            expiresAt: new Date(Date.now() + 90 * 86400 * 1000),
            active: true,
          },
        ]);
      }

      await db.insert(notifications).values({
        type: 'catalog_updated',
        title: 'SL Clothing ₹799 Drop Active',
        message: '6 Celestial Star Oversized Tees published at ₹799 across S, M, L, XL.',
      });

      await db
        .insert(supportTickets)
        .values({
          ticketNumber: 'TKT-SL-201',
          name: 'Kabir Mehta',
          email: 'kabir.mehta@example.com',
          phone: '+91 98190 33112',
          orderNumber: 'SL-2026-1001',
          subject: 'Custom sizing inquiry',
          message: 'Do you offer relaxed sizing fit measurements for XL oversized tees?',
          status: 'open',
        })
        .onConflictDoNothing();

      await db.insert(auditLogs).values({
        actorEmail: 'system@slenterprises.in',
        actorRole: 'system',
        action: 'CATALOG_INITIALIZED',
        entityType: 'system',
        entityId: 'seed',
        details: 'Initialized SL Enterprises PostgreSQL catalog and UPI configuration (bulkundeatharv@oksbi).',
      });
    } catch (error) {
      seedPromise = null;
      console.error('Database seed error:', error);
      throw new Error('Database initialization failed.', { cause: error });
    }
  })();

  return seedPromise;
}
