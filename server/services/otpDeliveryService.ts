export interface OtpDeliveryResult {
  delivered: boolean;
  providerConfigured: boolean;
  channel: 'email' | 'sms';
  providerName: string;
  error?: string;
}

export function getProviderReadiness() {
  const resendConfigured = Boolean((process.env.RESEND_API_KEY || '').trim());
  const twilioConfigured = Boolean(
    (process.env.TWILIO_ACCOUNT_SID || '').trim() &&
      (process.env.TWILIO_AUTH_TOKEN || '').trim() &&
      (process.env.TWILIO_FROM_NUMBER || process.env.TWILIO_MESSAGING_SERVICE_SID || '').trim()
  );
  const fast2SmsConfigured = Boolean((process.env.FAST2SMS_API_KEY || '').trim());
  const razorpayConfigured = Boolean(
    (process.env.RAZORPAY_KEY_ID || '').trim() && (process.env.RAZORPAY_KEY_SECRET || '').trim()
  );

  return {
    emailConfigured: resendConfigured,
    emailProvider: resendConfigured ? 'Resend' : 'Unconfigured',
    smsConfigured: twilioConfigured || fast2SmsConfigured,
    smsProvider: twilioConfigured ? 'Twilio' : fast2SmsConfigured ? 'Fast2SMS' : 'Unconfigured',
    razorpayConfigured,
    upiMerchantId: 'bulkundeatharv@oksbi',
  };
}

export async function deliverEmailOtp(toEmail: string, code: string, purpose: string): Promise<OtpDeliveryResult> {
  const apiKey = (process.env.RESEND_API_KEY || '').trim();
  const fromEmail = (process.env.RESEND_FROM_EMAIL || 'ATHENS & SL Enterprises <onboarding@resend.dev>').trim();

  if (!apiKey) {
    return {
      delivered: false,
      providerConfigured: false,
      channel: 'email',
      providerName: 'Resend',
      error: 'Email OTP provider is not configured. Set RESEND_API_KEY in server Secrets to send real verification emails.',
    };
  }

  const subject =
    purpose === 'password_reset'
      ? 'ATHENS · Password Reset Verification Code'
      : 'ATHENS · Your Email Verification Code';

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; border: 1px solid #e5e5e5; border-radius: 12px;">
      <p style="font-size: 11px; letter-spacing: 0.16em; text-transform: uppercase; color: #71717a;">ATHENS · SL ENTERPRISES</p>
      <h2 style="font-size: 20px; margin: 8px 0 12px; color: #111111;">Email Verification Code</h2>
      <p style="font-size: 14px; color: #3f3f46; line-height: 1.5;">Use the 6-digit security code below to verify your email address. This code expires in 10 minutes.</p>
      <div style="margin: 20px 0; padding: 16px; background: #f4f4f5; border-radius: 8px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 0.22em; font-family: monospace; color: #111111;">
        ${code}
      </div>
      <p style="font-size: 12px; color: #71717a;">If you did not request this verification, you can safely ignore this message.</p>
    </div>
  `;

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [toEmail],
        subject,
        html,
      }),
    });

    if (!response.ok) {
      const errData = (await response.json().catch(() => ({}))) as { message?: string };
      return {
        delivered: false,
        providerConfigured: true,
        channel: 'email',
        providerName: 'Resend',
        error: errData.message || `Email provider rejected delivery (HTTP ${response.status}).`,
      };
    }

    return {
      delivered: true,
      providerConfigured: true,
      channel: 'email',
      providerName: 'Resend',
    };
  } catch (err) {
    return {
      delivered: false,
      providerConfigured: true,
      channel: 'email',
      providerName: 'Resend',
      error: err instanceof Error ? err.message : 'Network error reaching Resend Email API.',
    };
  }
}

export async function deliverSmsOtp(toPhone: string, code: string): Promise<OtpDeliveryResult> {
  const sid = (process.env.TWILIO_ACCOUNT_SID || '').trim();
  const token = (process.env.TWILIO_AUTH_TOKEN || '').trim();
  const fromPhone = (process.env.TWILIO_FROM_NUMBER || '').trim();
  const messagingServiceSid = (process.env.TWILIO_MESSAGING_SERVICE_SID || '').trim();
  const fast2SmsKey = (process.env.FAST2SMS_API_KEY || '').trim();

  const normalizedE164 = toPhone.startsWith('+')
    ? `+${toPhone.replace(/[^0-9]/g, '')}`
    : toPhone.replace(/[^0-9]/g, '').length === 10
      ? `+91${toPhone.replace(/[^0-9]/g, '')}`
      : `+${toPhone.replace(/[^0-9]/g, '')}`;

  if (sid && token && (fromPhone || messagingServiceSid)) {
    try {
      const params = new URLSearchParams();
      params.set('To', normalizedE164);
      if (messagingServiceSid) {
        params.set('MessagingServiceSid', messagingServiceSid);
      } else {
        params.set('From', fromPhone);
      }
      params.set('Body', `ATHENS (SL Enterprises): Your verification OTP is ${code}. Valid for 10 minutes. Do not share this code.`);

      const authHeader = Buffer.from(`${sid}:${token}`).toString('base64');
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${encodeURIComponent(sid)}/Messages.json`, {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
      });

      if (!response.ok) {
        const errData = (await response.json().catch(() => ({}))) as { message?: string };
        return {
          delivered: false,
          providerConfigured: true,
          channel: 'sms',
          providerName: 'Twilio',
          error: errData.message || `Twilio SMS failed (HTTP ${response.status}).`,
        };
      }

      return {
        delivered: true,
        providerConfigured: true,
        channel: 'sms',
        providerName: 'Twilio',
      };
    } catch (err) {
      return {
        delivered: false,
        providerConfigured: true,
        channel: 'sms',
        providerName: 'Twilio',
        error: err instanceof Error ? err.message : 'Network error reaching Twilio SMS API.',
      };
    }
  }

  if (fast2SmsKey) {
    try {
      const digits10 = normalizedE164.replace(/[^0-9]/g, '').slice(-10);
      const response = await fetch('https://www.fast2sms.com/dev/bulkV2', {
        method: 'POST',
        headers: {
          authorization: fast2SmsKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          route: 'otp',
          variables_values: code,
          numbers: digits10,
        }),
      });
      if (!response.ok) {
        return {
          delivered: false,
          providerConfigured: true,
          channel: 'sms',
          providerName: 'Fast2SMS',
          error: `Fast2SMS failed (HTTP ${response.status}).`,
        };
      }
      return {
        delivered: true,
        providerConfigured: true,
        channel: 'sms',
        providerName: 'Fast2SMS',
      };
    } catch (err) {
      return {
        delivered: false,
        providerConfigured: true,
        channel: 'sms',
        providerName: 'Fast2SMS',
        error: err instanceof Error ? err.message : 'Network error reaching Fast2SMS API.',
      };
    }
  }

  return {
    delivered: false,
    providerConfigured: false,
    channel: 'sms',
    providerName: 'Twilio / Fast2SMS',
    error:
      'Mobile SMS OTP provider is not configured. Set TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM_NUMBER (or FAST2SMS_API_KEY) in server Secrets.',
  };
}
