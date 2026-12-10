import { signInWithPopup } from 'firebase/auth';
import {
  CheckCircle2,
  LayoutDashboard,
  LogOut,
  Mail,
  MapPin,
  ShieldCheck,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { auth, googleAuthProvider } from '../../lib/firebase';
import { SLOrder, SLProduct, SLUser } from '../../types/slStore';
import { formatDateTime, formatINR } from '../../utils/format';

interface SLAuthModalProps {
  open: boolean;
  onClose: () => void;
  user: SLUser | null;
  authToken: string | null;
  products: SLProduct[];
  onAuthSuccess: (token: string, user: SLUser) => void;
  onLogout: () => void;
  onOpenInvoice: (order: SLOrder) => void;
  onSelectProduct: (product: SLProduct) => void;
  onOpenAdmin: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SLAuthModal({
  open,
  onClose,
  user,
  authToken,
  products,
  onAuthSuccess,
  onLogout,
  onOpenInvoice,
  onSelectProduct,
  onOpenAdmin,
  onNotify,
}: SLAuthModalProps) {
  const [authMode, setAuthMode] = useState<'login' | 'register' | 'otp' | 'forgot'>('login');
  const [portalTab, setPortalTab] = useState<'orders' | 'wishlist' | 'addresses' | 'security'>('orders');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Manual OTP login/reset state
  const [otpTarget, setOtpTarget] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [previewOtp, setPreviewOtp] = useState<string | null>(null);
  const [otpSent, setOtpSent] = useState(false);

  // Manual Profile Phone & Email OTP states
  const [manualPhone, setManualPhone] = useState(user?.phone || '');
  const [phoneOtpCode, setPhoneOtpCode] = useState('');
  const [phonePreviewOtp, setPhonePreviewOtp] = useState<string | null>(null);
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);

  const [manualEmail, setManualEmail] = useState(user?.email || '');
  const [emailOtpCode, setEmailOtpCode] = useState('');
  const [emailPreviewOtp, setEmailPreviewOtp] = useState<string | null>(null);
  const [emailOtpSent, setEmailOtpSent] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const [orders, setOrders] = useState<SLOrder[]>([]);
  const [addrLine1, setAddrLine1] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPin, setAddrPin] = useState('');

  useEffect(() => {
    if (user) {
      setManualPhone(user.phone || '');
      setManualEmail(user.email || '');
    }
  }, [user]);

  useEffect(() => {
    if (open && authToken) {
      fetch('/api/orders', { headers: { Authorization: `Bearer ${authToken}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.orders) setOrders(data.orders);
        })
        .catch(() => undefined);
    }
  }, [open, authToken]);

  if (!open) return null;

  const handleGoogleLogin = async () => {
    setErrorMsg('');
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Google sign-in sync failed.');
        return;
      }
      onAuthSuccess(idToken, data.user);
      onNotify(`Signed in as ${data.user.name}.`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Google sign-in cancelled.');
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const body = authMode === 'login' ? { email, password } : { name, email, phone, password };
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed.');
        return;
      }
      onAuthSuccess(data.token, data.user);
      onNotify(`Welcome, ${data.user.name}.`);
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (
    target: string,
    purpose: 'phone_verify' | 'email_verify' | 'password_reset' | 'otp_login'
  ) => {
    setErrorMsg('');
    if (!target.trim()) {
      setErrorMsg('Please type a mobile number or email address first.');
      return;
    }
    const res = await fetch('/api/auth/send-otp', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ target: target.trim(), purpose }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Could not dispatch OTP via configured provider.');
      return;
    }
    if (purpose === 'phone_verify') {
      setPhoneOtpSent(true);
      setPhonePreviewOtp(null);
    } else if (purpose === 'email_verify') {
      setEmailOtpSent(true);
      setEmailPreviewOtp(null);
    } else {
      setOtpSent(true);
      setPreviewOtp(null);
    }
    onNotify(`Verification OTP sent via ${data.providerName || 'real provider'} (valid 10 minutes).`);
  };

  const handleVerifyOtp = async (
    target: string,
    purpose: 'phone_verify' | 'email_verify' | 'password_reset' | 'otp_login',
    codeToVerify: string,
    newPassword?: string
  ) => {
    setErrorMsg('');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (authToken) headers.Authorization = `Bearer ${authToken}`;

    const res = await fetch('/api/auth/verify-otp', {
      method: 'POST',
      headers,
      body: JSON.stringify({ target: target.trim(), purpose, code: codeToVerify.trim(), newPassword }),
    });
    const data = await res.json();
    if (!res.ok) {
      setErrorMsg(data.error || 'Invalid OTP.');
      return;
    }

    if (purpose === 'otp_login' && data.token && data.user) {
      setOtpSent(false);
      setOtpCode('');
      setPreviewOtp(null);
      onAuthSuccess(data.token, data.user);
      onNotify(`Signed in via OTP as ${data.user.name}.`);
      return;
    }

    if (purpose === 'password_reset') {
      setOtpSent(false);
      setOtpCode('');
      setPreviewOtp(null);
      setAuthMode('login');
      onNotify('Password reset successfully. Sign in now.');
      return;
    }

    if (purpose === 'phone_verify' && user && authToken) {
      setPhoneOtpSent(false);
      setPhoneOtpCode('');
      setPhonePreviewOtp(null);
      onAuthSuccess(authToken, {
        ...user,
        phone: data.phone || target.trim(),
        phoneVerified: true,
      });
      onNotify('Mobile number verified with OTP.');
      return;
    }

    if (purpose === 'email_verify' && user && authToken) {
      setEmailOtpSent(false);
      setEmailOtpCode('');
      setEmailPreviewOtp(null);
      onAuthSuccess(authToken, {
        ...user,
        email: data.email || target.trim().toLowerCase(),
        emailVerified: true,
      });
      onNotify('Email address verified with OTP.');
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authToken || !user) return;
    const res = await fetch('/api/auth/addresses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({
        label: 'Home',
        fullName: user.name,
        phone: user.phone || '+91 98201 00000',
        line1: addrLine1,
        city: addrCity,
        state: addrState,
        postalCode: addrPin,
        isDefault: true,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      onAuthSuccess(authToken, { ...user, addresses: data.addresses });
      setAddrLine1('');
      setAddrCity('');
      setAddrState('');
      setAddrPin('');
      onNotify('Address saved.');
    }
  };

  const handleRequestReturn = async (orderNumber: string) => {
    if (!authToken) return;
    const res = await fetch(`/api/orders/${orderNumber}/return`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${authToken}` },
      body: JSON.stringify({ reason: 'Size exchange or return requested via customer dashboard' }),
    });
    if (res.ok) onNotify(`Return request submitted for ${orderNumber}.`);
  };

  const wishlistItems = user ? products.filter((p) => user.wishlistProductIds.includes(p.id)) : [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-3xl glass-modal text-stone-900 dark:text-stone-100 rounded-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-stone-200/70 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-semibold">
              {user ? `Profile · ${user.name}` : 'SL Enterprises Profile & Sign In'}
            </h2>
            {user && (
              <div className="text-[11px] text-stone-500 dark:text-stone-400">
                {user.email} {user.phone ? `· ${user.phone}` : ''}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            {user && ['owner', 'admin'].includes(user.role) && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdmin();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-lg hover:opacity-90 cursor-pointer"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                Owner Admin Portal
              </button>
            )}
            {user && (
              <button
                type="button"
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs border border-stone-300/70 dark:border-white/15 bg-white/50 dark:bg-white/5 rounded-lg cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                Sign Out
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 max-h-[82vh] overflow-y-auto">
          {!user ? (
            <div className="max-w-md mx-auto space-y-5">
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={loading}
                className="w-full py-2.5 px-4 text-xs font-medium border border-stone-300/80 dark:border-white/15 bg-white/60 dark:bg-white/5 rounded-lg hover:bg-white/90 dark:hover:bg-white/10 flex items-center justify-center gap-2 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                Continue with Google
              </button>

              <div className="flex items-center gap-3 text-[11px] text-stone-500">
                <span className="flex-1 h-px bg-stone-300/60 dark:bg-white/10" />
                <span>OR PASSWORD / MANUAL OTP</span>
                <span className="flex-1 h-px bg-stone-300/60 dark:bg-white/10" />
              </div>

              <div className="grid grid-cols-4 gap-1 p-1 bg-stone-200/60 dark:bg-white/5 rounded-xl text-[11px]">
                {[
                  { id: 'login' as const, label: 'Sign In' },
                  { id: 'otp' as const, label: 'OTP Login' },
                  { id: 'register' as const, label: 'Register' },
                  { id: 'forgot' as const, label: 'Reset' },
                ].map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setAuthMode(m.id);
                      setErrorMsg('');
                      setOtpSent(false);
                      setPreviewOtp(null);
                    }}
                    className={`py-1.5 font-medium rounded-lg cursor-pointer transition-colors ${
                      authMode === m.id
                        ? 'bg-white/90 dark:bg-zinc-800/90 shadow-xs text-stone-950 dark:text-white'
                        : 'text-stone-600 dark:text-stone-400'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {errorMsg && (
                <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 rounded-lg">
                  {errorMsg}
                </div>
              )}

              {authMode === 'otp' ? (
                <div className="space-y-3 text-xs">
                  <p className="text-stone-600 dark:text-stone-400">
                    Type your mobile number (e.g. +91 98201 55210) or email address manually to sign in with a 6-digit OTP.
                  </p>
                  <input
                    value={otpTarget}
                    onChange={(e) => setOtpTarget(e.target.value)}
                    placeholder="Type Mobile Number or Email Address"
                    className="w-full px-3 py-2.5 text-sm glass-input rounded-lg"
                  />
                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={() => handleSendOtp(otpTarget, 'otp_login')}
                      className="w-full py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                    >
                      Send Verification OTP
                    </button>
                  ) : (
                    <>
                      {previewOtp && (
                        <div className="p-2.5 bg-white/60 dark:bg-white/10 border border-stone-300/60 dark:border-white/15 rounded-lg font-mono-tabular">
                          OTP Code: <strong>{previewOtp}</strong>
                        </div>
                      )}
                      <input
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="Enter 6-digit OTP"
                        className="w-full px-3 py-2.5 text-sm font-mono-tabular glass-input rounded-lg"
                      />
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => handleVerifyOtp(otpTarget, 'otp_login', otpCode)}
                          className="flex-1 py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                        >
                          Verify &amp; Sign In
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSendOtp(otpTarget, 'otp_login')}
                          className="px-3 py-2.5 border border-stone-300/70 dark:border-white/15 rounded-lg cursor-pointer"
                        >
                          Resend
                        </button>
                      </div>
                    </>
                  )}
                </div>
              ) : authMode === 'forgot' ? (
                <div className="space-y-3 text-xs">
                  <input
                    type="email"
                    value={otpTarget || email}
                    onChange={(e) => setOtpTarget(e.target.value)}
                    placeholder="Type Account Email"
                    className="w-full px-3 py-2.5 text-sm glass-input rounded-lg"
                  />
                  {!otpSent ? (
                    <button
                      type="button"
                      onClick={() => handleSendOtp(otpTarget || email, 'password_reset')}
                      className="w-full py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                    >
                      Send Password Reset OTP
                    </button>
                  ) : (
                    <>
                      {previewOtp && (
                        <div className="p-2.5 bg-white/60 dark:bg-white/10 border border-stone-300/60 dark:border-white/15 rounded-lg font-mono-tabular">
                          OTP Code: <strong>{previewOtp}</strong>
                        </div>
                      )}
                      <input
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="6-digit OTP"
                        className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
                      />
                      <input
                        type="password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="New Password (min 6 chars)"
                        className="w-full px-3 py-2 glass-input rounded-lg"
                      />
                      <button
                        type="button"
                        onClick={() => handleVerifyOtp(otpTarget || email, 'password_reset', otpCode, password)}
                        className="w-full py-2.5 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                      >
                        Verify OTP &amp; Reset Password
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <form onSubmit={handlePasswordAuth} className="space-y-3">
                  {authMode === 'register' && (
                    <>
                      <input
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Full Name"
                        className="w-full px-3 py-2.5 text-sm glass-input rounded-lg"
                      />
                      <input
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="Mobile Number (+91 ...)"
                        className="w-full px-3 py-2.5 text-sm glass-input rounded-lg"
                      />
                    </>
                  )}
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Email Address"
                    className="w-full px-3 py-2.5 text-sm glass-input rounded-lg"
                  />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password"
                    className="w-full px-3 py-2.5 text-sm glass-input rounded-lg"
                  />
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full py-2.5 text-sm font-medium bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg cursor-pointer"
                  >
                    {loading ? 'Please wait...' : authMode === 'login' ? 'Sign In' : 'Create Account'}
                  </button>
                </form>
              )}

              {authMode === 'login' && (
                <div className="pt-2 border-t border-stone-200/70 dark:border-white/10 flex items-center justify-between text-xs text-stone-500">
                  <span>Demo Customer Account:</span>
                  <button
                    type="button"
                    onClick={() => {
                      setEmail('zoya.khan@example.com');
                      setPassword('Shauq@2026');
                    }}
                    className="underline font-medium text-stone-900 dark:text-stone-100 cursor-pointer"
                  >
                    Fill Demo Credentials
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-6">
              {errorMsg && (
                <div className="p-3 text-xs bg-red-500/10 border border-red-500/30 text-red-700 dark:text-red-300 rounded-lg">
                  {errorMsg}
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1 p-1 bg-stone-200/60 dark:bg-white/5 rounded-xl w-fit">
                  {[
                    { id: 'orders' as const, label: `Orders (${orders.length})` },
                    { id: 'wishlist' as const, label: `Wishlist (${wishlistItems.length})` },
                    { id: 'addresses' as const, label: `Addresses (${user.addresses.length})` },
                    { id: 'security' as const, label: 'Mobile & Email OTP' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setPortalTab(t.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                        portalTab === t.id
                          ? 'bg-white/90 dark:bg-zinc-800/90 shadow-xs text-stone-950 dark:text-white'
                          : 'text-stone-600 dark:text-stone-400'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {portalTab === 'orders' && (
                <div className="space-y-3 text-xs">
                  {orders.length === 0 ? (
                    <p className="text-stone-500">No orders placed yet.</p>
                  ) : (
                    orders.map((ord) => (
                      <div key={ord.id} className="p-4 glass-panel rounded-xl space-y-2">
                        <div className="flex justify-between font-semibold">
                          <span className="font-mono-tabular">{ord.orderNumber}</span>
                          <span className="font-mono-tabular">{formatINR(ord.totalPaise)}</span>
                        </div>
                        <div className="text-stone-500">
                          {formatDateTime(ord.createdAt)} · Order: <strong className="capitalize">{ord.status}</strong> · Payment:{' '}
                          <strong className="capitalize">{ord.paymentStatus}</strong>
                        </div>
                        <div className="flex gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onOpenInvoice(ord)}
                            className="px-3 py-1.5 border border-stone-300/70 dark:border-white/15 rounded-lg cursor-pointer"
                          >
                            GST Invoice
                          </button>
                          {ord.status === 'delivered' && (
                            <button
                              type="button"
                              onClick={() => handleRequestReturn(ord.orderNumber)}
                              className="px-3 py-1.5 border border-stone-300/70 dark:border-white/15 rounded-lg cursor-pointer"
                            >
                              Request Return
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {portalTab === 'wishlist' && (
                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  {wishlistItems.length === 0 ? (
                    <p className="text-stone-500">Your wishlist is empty.</p>
                  ) : (
                    wishlistItems.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          onClose();
                          onSelectProduct(p);
                        }}
                        className="p-3 glass-panel rounded-xl text-left cursor-pointer"
                      >
                        <div className="font-semibold">{p.name}</div>
                        <div className="font-mono-tabular text-stone-500 mt-1">{formatINR(p.sellingPricePaise)}</div>
                      </button>
                    ))
                  )}
                </div>
              )}

              {portalTab === 'addresses' && (
                <div className="grid md:grid-cols-2 gap-6 text-xs">
                  <div className="space-y-2.5">
                    {user.addresses.map((a) => (
                      <div key={a.id} className="p-3 glass-panel rounded-xl">
                        <div className="font-semibold flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" /> {a.label}
                        </div>
                        <div className="text-stone-500 mt-1">
                          {a.line1}, {a.city}, {a.state} {a.postalCode}
                        </div>
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddAddress} className="space-y-2.5">
                    <input
                      required
                      value={addrLine1}
                      onChange={(e) => setAddrLine1(e.target.value)}
                      placeholder="Street Address"
                      className="w-full px-3 py-2 glass-input rounded-lg"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        required
                        value={addrCity}
                        onChange={(e) => setAddrCity(e.target.value)}
                        placeholder="City"
                        className="px-3 py-2 glass-input rounded-lg"
                      />
                      <input
                        required
                        value={addrState}
                        onChange={(e) => setAddrState(e.target.value)}
                        placeholder="State"
                        className="px-3 py-2 glass-input rounded-lg"
                      />
                    </div>
                    <input
                      required
                      value={addrPin}
                      onChange={(e) => setAddrPin(e.target.value)}
                      placeholder="PIN Code"
                      className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                    >
                      Save Address
                    </button>
                  </form>
                </div>
              )}

              {portalTab === 'security' && (
                <div className="grid md:grid-cols-2 gap-4 text-xs">
                  {/* Manual Mobile Number OTP Verification */}
                  <div className="p-4 glass-panel rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold flex items-center gap-1.5">
                        <Smartphone className="w-4 h-4" /> Mobile Number OTP
                      </span>
                      {user.phoneVerified && (
                        <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                    </div>
                    <input
                      value={manualPhone}
                      onChange={(e) => setManualPhone(e.target.value)}
                      placeholder="Type Mobile Number (e.g. +91 98201 55210)"
                      className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendOtp(manualPhone, 'phone_verify')}
                      className="w-full py-2 border border-stone-300/80 dark:border-white/15 bg-white/60 dark:bg-white/5 rounded-lg font-medium cursor-pointer"
                    >
                      {phoneOtpSent ? 'Resend Mobile OTP' : 'Send OTP to Number'}
                    </button>

                    {phoneOtpSent && (
                      <div className="space-y-2 pt-1">
                        {phonePreviewOtp && (
                          <div className="p-2 bg-white/70 dark:bg-white/10 rounded-lg font-mono-tabular">
                            Mobile OTP: <strong>{phonePreviewOtp}</strong>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            value={phoneOtpCode}
                            onChange={(e) => setPhoneOtpCode(e.target.value)}
                            placeholder="6-digit OTP"
                            className="flex-1 px-3 py-2 font-mono-tabular glass-input rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => handleVerifyOtp(manualPhone, 'phone_verify', phoneOtpCode)}
                            className="px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Manual Email OTP Verification */}
                  <div className="p-4 glass-panel rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold flex items-center gap-1.5">
                        <Mail className="w-4 h-4" /> Email Address OTP
                      </span>
                      {user.emailVerified && (
                        <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 font-medium">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Verified
                        </span>
                      )}
                    </div>
                    <input
                      type="email"
                      value={manualEmail}
                      onChange={(e) => setManualEmail(e.target.value)}
                      placeholder="Type Email Address"
                      className="w-full px-3 py-2 glass-input rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={() => handleSendOtp(manualEmail, 'email_verify')}
                      className="w-full py-2 border border-stone-300/80 dark:border-white/15 bg-white/60 dark:bg-white/5 rounded-lg font-medium cursor-pointer"
                    >
                      {emailOtpSent ? 'Resend Email OTP' : 'Send OTP to Email'}
                    </button>

                    {emailOtpSent && (
                      <div className="space-y-2 pt-1">
                        {emailPreviewOtp && (
                          <div className="p-2 bg-white/70 dark:bg-white/10 rounded-lg font-mono-tabular">
                            Email OTP: <strong>{emailPreviewOtp}</strong>
                          </div>
                        )}
                        <div className="flex gap-2">
                          <input
                            value={emailOtpCode}
                            onChange={(e) => setEmailOtpCode(e.target.value)}
                            placeholder="6-digit OTP"
                            className="flex-1 px-3 py-2 font-mono-tabular glass-input rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={() => handleVerifyOtp(manualEmail, 'email_verify', emailOtpCode)}
                            className="px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
                          >
                            Verify
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
