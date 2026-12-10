import { useState } from 'react';

interface SupportViewProps {
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function SupportView({ onNotify }: SupportViewProps) {
  const [tab, setTab] = useState<'concierge' | 'about' | 'privacy' | 'terms'>('concierge');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [orderNumber, setOrderNumber] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [ticketCreated, setTicketCreated] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, orderNumber, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not submit inquiry.', 'error');
      } else {
        setTicketCreated(data.ticket.ticketNumber);
        setName('');
        setEmail('');
        setOrderNumber('');
        setSubject('');
        setMessage('');
        onNotify(`Support ticket ${data.ticket.ticketNumber} created.`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">Concierge &amp; Policies</h1>
          <p className="text-sm text-stone-600 dark:text-stone-400 mt-1">
            Direct atelier assistance, material care guidance, returns, and legal disclosures.
          </p>
        </div>

        <div className="flex gap-1 p-1 bg-[#EFECE6] dark:bg-[#191C22] rounded-lg">
          {[
            { id: 'concierge' as const, label: 'Support' },
            { id: 'about' as const, label: 'Atelier' },
            { id: 'privacy' as const, label: 'Privacy' },
            { id: 'terms' as const, label: 'Terms' },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                tab === item.id ? 'bg-white dark:bg-[#262932] shadow-xs' : 'text-stone-500'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'concierge' && (
        <div className="grid md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-4 text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
            <h2 className="text-base font-semibold text-stone-900 dark:text-stone-100">
              Mumbai Flagship Desk
            </h2>
            <p>
              Kala Ghoda Design District, Fort, Mumbai 400001. Open Tuesday through Sunday, 11:00 – 19:30 IST.
            </p>
            <p>
              Concierge Email: <strong className="text-stone-900 dark:text-stone-100">concierge@vespera-atelier.in</strong>
            </p>
            <p>
              Every ticket submitted here enters our Operations Dashboard directly for guaranteed 24-hour resolution.
            </p>
          </div>

          <form
            onSubmit={handleSubmit}
            className="md:col-span-7 p-6 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-4"
          >
            {ticketCreated && (
              <div className="p-3 text-xs bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-300 rounded">
                Ticket <strong className="font-mono-tabular">{ticketCreated}</strong> logged successfully.
              </div>
            )}
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your Name"
                className="px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
              />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email Address"
                className="px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
              />
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <input
                value={orderNumber}
                onChange={(e) => setOrderNumber(e.target.value.toUpperCase())}
                placeholder="Order # (Optional)"
                className="px-3 py-2 text-sm font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
              />
              <input
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Subject"
                className="px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
              />
            </div>
            <textarea
              required
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="How can our atelier team assist you?"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded-md"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md cursor-pointer"
            >
              {submitting ? 'Submitting...' : 'Submit Inquiry'}
            </button>
          </form>
        </div>
      )}

      {tab === 'about' && (
        <div className="p-6 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-4 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
            About Vespera Atelier
          </h2>
          <p>
            Founded between Mumbai, Jaipur, and Bengaluru, Vespera Atelier collaborates with master stone lathes, precision CNC foundries, and small-batch ceramists to produce functional objects intended for generational permanence.
          </p>
          <p>
            Each edition is strictly serialized with real-time per-variant inventory tracking so collectors never face phantom stock or overselling.
          </p>
        </div>
      )}

      {tab === 'privacy' && (
        <div className="p-6 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
            Privacy &amp; Payment Security Policy
          </h2>
          <p>
            Vespera Atelier never stores raw credit card numbers, CVV codes, or UPI PINs. All payments are processed through Razorpay with server-side HMAC-SHA256 verification.
          </p>
          <p>
            Customer account credentials are protected using salted scrypt password hashing and in-memory signed Bearer tokens.
          </p>
        </div>
      )}

      {tab === 'terms' && (
        <div className="p-6 bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg space-y-3 text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
          <h2 className="font-display text-2xl font-semibold text-stone-900 dark:text-stone-100">
            Terms of Sale &amp; Returns
          </h2>
          <p>
            All prices are denominated in Indian Rupees (INR) inclusive of 18% GST. Orders preserve their exact verified purchase price regardless of subsequent promotional or catalog revisions.
          </p>
          <p>
            Unopened or defective pieces may be returned or exchanged within 14 days of delivery, with full or partial refunds processed directly back to the original payment instrument.
          </p>
        </div>
      )}
    </div>
  );
}
