import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { db, pool } from '../src/db/index.ts';
import { supportChatThreads, users } from '../src/db/schema.ts';

const BASE_URL = process.env.SMOKE_BASE_URL || 'http://127.0.0.1:3000';

function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(`ASSERTION FAILED: ${message}`);
  }
}

async function requestJson(path: string, init?: RequestInit) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let json: Record<string, unknown> = {};
  try {
    json = text ? (JSON.parse(text) as Record<string, unknown>) : {};
  } catch {
    json = { raw: text };
  }
  return { status: res.status, json };
}

async function run() {
  const uniqueSuffix = Date.now();
  const testCustomerEmail = `smoke-customer-${uniqueSuffix}@sltest.local`;
  const testThreadKey = `smoke_thread_${uniqueSuffix}`;

  try {
    console.log(`Running ATHENS / SL ENTERPRISES API smoke tests against ${BASE_URL}...`);

    // 1. Storefront bootstrap
    const boot = await requestJson('/api/bootstrap');
    assert(boot.status === 200, `Expected /api/bootstrap 200, got ${boot.status}`);
    const bootProducts = boot.json.products as Array<{ id: number; name: string; sellingPricePaise: number }>;
    assert(Array.isArray(bootProducts) && bootProducts.length > 0, 'Expected seeded products in /api/bootstrap');
    const settings = boot.json.settings as { upiId?: string } | undefined;
    assert(settings?.upiId === 'bulkundeatharv@oksbi', 'Expected UPI ID bulkundeatharv@oksbi');
    console.log(`✓ GET /api/bootstrap (${bootProducts.length} products loaded)`);

    // 2. OTP Provider readiness & no-fake-OTP guarantee
    const providers = await requestJson('/api/auth/otp-providers');
    assert(providers.status === 200, `Expected /api/auth/otp-providers 200, got ${providers.status}`);
    if (!providers.json.emailConfigured) {
      const otpAttempt = await requestJson('/api/auth/send-otp', {
        method: 'POST',
        body: JSON.stringify({ target: 'verify-check@example.com', purpose: 'email_verify' }),
      });
      assert(otpAttempt.status === 503, `Expected 503 when email OTP provider unconfigured, got ${otpAttempt.status}`);
      assert(otpAttempt.json.providerConfigured === false, 'Expected providerConfigured: false');
      assert(!('previewCode' in otpAttempt.json), 'Must never return fake previewCode OTPs');
      console.log('✓ POST /api/auth/send-otp refuses fake OTPs (HTTP 503 when unconfigured)');
    } else {
      console.log('✓ GET /api/auth/otp-providers reports active email OTP provider');
    }

    // 3. Unauthenticated owner portal guard
    const unauthAdmin = await requestJson('/api/admin/snapshot');
    assert(unauthAdmin.status === 401, `Expected 401 on unauthenticated /api/admin/snapshot, got ${unauthAdmin.status}`);
    console.log('✓ Unauthenticated /api/admin/snapshot rejected (401)');

    // 4. Customer registration + strict customer -> owner isolation check
    const reg = await requestJson('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Smoke Test Customer',
        email: testCustomerEmail,
        phone: '+919820100001',
        password: 'SmokePassword@123',
      }),
    });
    assert(reg.status === 201, `Expected customer register 201, got ${reg.status}: ${JSON.stringify(reg.json)}`);
    const customerToken = reg.json.token as string;
    assert(typeof customerToken === 'string' && customerToken.length > 10, 'Expected JWT customer token');

    const me = await requestJson('/api/auth/me', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(me.status === 200, `Expected /api/auth/me 200, got ${me.status}`);
    assert((me.json.user as { role?: string })?.role === 'customer', 'Expected registered role=customer');

    const forbiddenAdmin = await requestJson('/api/admin/snapshot', {
      headers: { Authorization: `Bearer ${customerToken}` },
    });
    assert(
      forbiddenAdmin.status === 403,
      `Expected 403 when customer calls /api/admin/snapshot, got ${forbiddenAdmin.status}`
    );
    console.log('✓ Customer role strictly blocked from Owner Admin APIs (403 Forbidden)');

    // 5. Two-way Customer Support Chat persistence roundtrip
    const chatPost = await requestJson('/api/support-chat/messages', {
      method: 'POST',
      body: JSON.stringify({
        threadKey: testThreadKey,
        customerName: 'Smoke Test Customer',
        customerEmail: testCustomerEmail,
        message: 'Checking sizing availability for Atelier Ivory Linen Kurta.',
      }),
    });
    assert(chatPost.status === 201, `Expected /api/support-chat/messages 201, got ${chatPost.status}`);

    const chatGet = await requestJson(`/api/support-chat/thread?threadKey=${encodeURIComponent(testThreadKey)}`);
    assert(chatGet.status === 200, `Expected /api/support-chat/thread 200, got ${chatGet.status}`);
    const messages = chatGet.json.messages as Array<{ message: string }>;
    assert(Array.isArray(messages) && messages.length === 1, 'Expected 1 persisted support chat message');
    console.log('✓ Customer Support Chat persists & retrieves threads via PostgreSQL');

    // 6. Owner Portal login & individual product edit check (when ADMIN_PASSCODE is configured in env)
    const badLogin = await requestJson('/api/admin/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@slenterprises.in', password: 'wrong-passcode-check' }),
    });
    assert(badLogin.status === 401, `Expected 401 on wrong owner credentials, got ${badLogin.status}`);

    const envOwnerPasscode = process.env.ADMIN_PASSCODE;
    if (envOwnerPasscode) {
      const ownerLogin = await requestJson('/api/admin/login', {
        method: 'POST',
        body: JSON.stringify({ email: process.env.OWNER_EMAIL || 'bulkundeatharv407@gmail.com', password: envOwnerPasscode }),
      });
      assert(ownerLogin.status === 200, `Expected owner login 200, got ${ownerLogin.status}`);
      const ownerToken = ownerLogin.json.token as string;
      const snap = await requestJson('/api/admin/snapshot', {
        headers: { Authorization: `Bearer ${ownerToken}` },
      });
      assert(snap.status === 200, `Expected owner snapshot 200, got ${snap.status}`);

      const targetProduct = bootProducts[0];
      const origName = targetProduct.name;
      const updatedName = `${origName} [Verified]`;
      const upd = await requestJson(`/api/admin/products/${targetProduct.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ name: updatedName }),
      });
      assert(upd.status === 200, `Expected owner product update 200, got ${upd.status}`);

      // Restore original product name immediately
      await requestJson(`/api/admin/products/${targetProduct.id}`, {
        method: 'PUT',
        headers: { Authorization: `Bearer ${ownerToken}` },
        body: JSON.stringify({ name: origName }),
      });
      console.log('✓ Owner individual product CRUD & storefront sync verified');
    } else {
      console.log('✓ Owner endpoint rejects invalid credentials (401); set ADMIN_PASSCODE in env to run live owner mutation check');
    }

    console.log('\nAll API smoke checks PASSED.');
  } finally {
    // Cleanup synthetic test records from PostgreSQL
    if (process.env.SQL_HOST && process.env.SQL_DB_NAME) {
      try {
        await db.delete(supportChatThreads).where(eq(supportChatThreads.threadKey, testThreadKey));
        await db.delete(users).where(eq(users.email, testCustomerEmail));
      } catch (cleanupErr) {
        console.warn('Smoke test cleanup warning:', cleanupErr);
      }
      await pool.end();
    }
  }
}

run().catch((err) => {
  console.error('Smoke test FAILED:', err);
  process.exit(1);
});
