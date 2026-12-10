import { Lock, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';

interface AdminAuthGateProps {
  onAuthenticated: (token: string, admin: { email: string; role: string; name: string }) => void;
  onExit: () => void;
}

export function AdminAuthGate({ onAuthenticated, onExit }: AdminAuthGateProps) {
  const [setupRequired, setSetupRequired] = useState<boolean | null>(null);
  const [email, setEmail] = useState('admin@vespera-atelier.in');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetch('/api/admin/auth-status')
      .then((r) => r.json())
      .then((data) => setSetupRequired(Boolean(data.setupRequired)))
      .catch(() => setSetupRequired(false));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (setupRequired && password !== confirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const endpoint = setupRequired ? '/api/admin/claim' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Authentication failed.');
        return;
      }
      onAuthenticated(data.token, data.admin);
    } finally {
      setLoading(false);
    }
  };

  if (setupRequired === null) {
    return (
      <div className="max-w-md mx-auto my-20 p-8 border border-stone-200 dark:border-stone-800 rounded-lg text-center text-xs text-stone-500">
        Verifying operations security configuration...
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto my-16 px-4">
      <div className="p-8 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-xl space-y-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 text-xs font-medium text-amber-800 dark:text-amber-400">
            {setupRequired ? <ShieldCheck className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
            {setupRequired ? 'First-Run Operations Setup' : 'Protected Operations Console'}
          </div>
          <h1 className="font-display text-3xl font-semibold">
            {setupRequired ? 'Claim Administrator Access' : 'Administrator Sign In'}
          </h1>
          <p className="text-xs text-stone-500 leading-relaxed">
            {setupRequired
              ? 'No environment passcode is set yet. Create the primary administrator password now (stored securely via salted scrypt hashing on the server).'
              : 'Sign in with your administrator credentials to manage products, pricing, inventory, orders, and Razorpay refunds.'}
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 text-xs bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-700 dark:text-red-300 rounded-md">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium mb-1">Administrator Email</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
            />
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">
              {setupRequired ? 'Set Administrator Password (min 8 chars)' : 'Administrator Password'}
            </label>
            <input
              type="password"
              required
              minLength={setupRequired ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
            />
          </div>

          {setupRequired && (
            <div>
              <label className="block text-xs font-medium mb-1">Confirm Password</label>
              <input
                type="password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
              />
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-2">
            <button
              type="button"
              onClick={onExit}
              className="px-4 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-md cursor-pointer"
            >
              Return to Store
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md cursor-pointer"
            >
              {loading
                ? 'Verifying...'
                : setupRequired
                  ? 'Initialize Admin Account'
                  : 'Enter Dashboard'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
