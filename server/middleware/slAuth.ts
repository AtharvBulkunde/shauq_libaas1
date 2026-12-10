import { eq } from 'drizzle-orm';
import type { NextFunction, Request, Response } from 'express';
import { db } from '../../src/db/index.ts';
import { users } from '../../src/db/schema.ts';
import { adminAuth } from '../../src/lib/firebase-admin.ts';
import { verifyAuthToken } from '../utils/crypto.ts';

export interface SLAuthUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: string;
}

export interface SLAuthRequest extends Request {
  authUser?: SLAuthUser;
}

async function resolveAuthHeader(authHeader?: string): Promise<SLAuthUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  // 1. Try custom server-signed JWT (used by email/password + OTP + admin login)
  const jwtPayload = verifyAuthToken(token);
  if (jwtPayload) {
    if (jwtPayload.sub === 'admin_primary') {
      return {
        id: 0,
        uid: 'admin_primary',
        email: jwtPayload.email,
        name: jwtPayload.name,
        role: jwtPayload.role,
      };
    }
    const numericId = Number(jwtPayload.sub);
    if (Number.isFinite(numericId) && numericId > 0) {
      const [u] = await db.select().from(users).where(eq(users.id, numericId));
      if (u) {
        return { id: u.id, uid: u.uid, email: u.email, name: u.name, role: u.role };
      }
    }
  }

  // 2. Try Firebase ID Token (Google Sign-In via Cloud SQL skill flow)
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    const email = (decoded.email || '').toLowerCase();
    const name = decoded.name || email.split('@')[0] || 'Customer';
    const ownerEmail = (process.env.OWNER_EMAIL || 'bulkundeatharv407@gmail.com').trim().toLowerCase();
    const isOwnerEmail = email === ownerEmail;
    const [existing] = await db.select().from(users).where(eq(users.uid, decoded.uid));
    if (existing) {
      if (isOwnerEmail && existing.role !== 'owner' && existing.role !== 'admin') {
        await db.update(users).set({ role: 'owner' }).where(eq(users.id, existing.id));
      }
      return {
        id: existing.id,
        uid: existing.uid,
        email: existing.email,
        name: existing.name,
        role: isOwnerEmail ? 'owner' : existing.role,
      };
    }
    const [upserted] = await db
      .insert(users)
      .values({
        uid: decoded.uid,
        email,
        name,
        emailVerified: Boolean(decoded.email_verified),
        role: isOwnerEmail ? 'owner' : 'customer',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, name },
      })
      .returning();

    return {
      id: upserted.id,
      uid: upserted.uid,
      email: upserted.email,
      name: upserted.name,
      role: upserted.role,
    };
  } catch {
    return null;
  }
}

export async function attachOptionalSLAuth(
  req: SLAuthRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await resolveAuthHeader(req.headers.authorization);
    if (user) req.authUser = user;
  } catch {
    // Ignore optional auth lookup failures
  }
  next();
}

export async function requireSLAuth(
  req: SLAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const user = await resolveAuthHeader(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }
  req.authUser = user;
  next();
}

export async function requireSLAdmin(
  req: SLAuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  const user = await resolveAuthHeader(req.headers.authorization);
  if (!user) {
    res.status(401).json({ error: 'Private owner authentication required.' });
    return;
  }
  if (!['owner', 'admin'].includes(user.role)) {
    res.status(403).json({ error: 'Owner permissions required. Customer accounts cannot access owner APIs.' });
    return;
  }
  req.authUser = user;
  next();
}
