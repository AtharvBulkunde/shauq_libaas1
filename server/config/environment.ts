import crypto from 'crypto';
import dotenv from 'dotenv';

dotenv.config();

const runtimeJwtSecret = crypto.randomBytes(32).toString('hex');
const runtimeSandboxRzpSecret = crypto.randomBytes(24).toString('hex');

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT || 3000),
  mongodbUri: (process.env.MONGODB_URI || '').trim(),
  jwtSecret: (process.env.JWT_SECRET || process.env.AUTH_SECRET || '').trim() || runtimeJwtSecret,
  razorpayKeyId: (process.env.RAZORPAY_KEY_ID || '').trim(),
  razorpayKeySecret: (process.env.RAZORPAY_KEY_SECRET || '').trim() || runtimeSandboxRzpSecret,
  razorpayWebhookSecret: (process.env.RAZORPAY_WEBHOOK_SECRET || '').trim() || runtimeSandboxRzpSecret,
  razorpayIsLiveConfigured: Boolean(
    (process.env.RAZORPAY_KEY_ID || '').trim() && (process.env.RAZORPAY_KEY_SECRET || '').trim()
  ),
  adminPasscode: (process.env.ADMIN_PASSCODE || '').trim(),
  appUrl: (process.env.APP_URL || 'http://localhost:3000').trim(),
};
