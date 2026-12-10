import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Facebook,
  Instagram,
  Linkedin,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  ShieldCheck,
  Twitter,
  Youtube,
} from 'lucide-react';
import { useState } from 'react';
import { SLContactContent, SLStoreSettings } from '../../types/slStore';

interface SLContactPageProps {
  contact: SLContactContent;
  settings: SLStoreSettings | null;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function safeHref(url?: string): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return trimmed;
  return '';
}

export function SLContactPage({ contact, settings, onNotify }: SLContactPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);

  const waDigits = (contact.whatsapp || settings?.whatsappNumber || '+919820144510').replace(/[^0-9]/g, '');
  const mapsHref =
    safeHref(contact.googleMapsUrl) ||
    `https://maps.google.com/?q=${encodeURIComponent(contact.googleMapsQuery || contact.address)}`;
  const mapsEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
    contact.googleMapsQuery || contact.address
  )}&output=embed`;

  const socialItems = [
    { label: 'Instagram', url: safeHref(contact.socialLinks.instagram), icon: Instagram },
    { label: 'Facebook', url: safeHref(contact.socialLinks.facebook), icon: Facebook },
    { label: 'X / Twitter', url: safeHref(contact.socialLinks.twitter), icon: Twitter },
    { label: 'YouTube', url: safeHref(contact.socialLinks.youtube), icon: Youtube },
    { label: 'LinkedIn', url: safeHref(contact.socialLinks.linkedin), icon: Linkedin },
  ].filter((s) => Boolean(s.url));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch('/api/enquiries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not submit enquiry.', 'error');
        return;
      }
      setSubmittedRef(data.enquiry.enquiryNumber);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
      onNotify(`Enquiry ${data.enquiry.enquiryNumber} sent. Our team has been notified.`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="border-b border-black/10 dark:border-white/10 pb-6">
        <div className="text-xs uppercase tracking-[0.18em] text-stone-500">Client Concierge &amp; Enquiries</div>
        <h1 className="font-display text-4xl sm:text-5xl font-semibold mt-1">Contact Us</h1>
        <p className="text-sm text-stone-500 dark:text-stone-400 mt-2 max-w-2xl">
          Reach {contact.businessName} for bespoke sizing, wholesale requests, UPI UTR assistance, or order tracking.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-10">
        {/* Left: Business Info + Google Maps */}
        <div className="lg:col-span-5 space-y-5 text-xs">
          <div className="p-6 glass-panel rounded-2xl space-y-4">
            <h2 className="font-display text-2xl font-semibold">{contact.businessName}</h2>

            <div className="space-y-3">
              <a href={`tel:${contact.phone.replace(/[^+0-9]/g, '')}`} className="flex items-start gap-3 hover:underline">
                <Phone className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="text-stone-500">Contact Phone</div>
                  <div className="font-mono-tabular font-medium text-sm">{contact.phone}</div>
                </div>
              </a>

              <a
                href={`https://wa.me/${waDigits}?text=${encodeURIComponent(
                  `Hello ${contact.businessName}, I would like to connect regarding your clothing collection.`
                )}`}
                target="_blank"
                rel="noreferrer"
                className="flex items-start gap-3 hover:underline"
              >
                <MessageCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="text-stone-500">WhatsApp Concierge</div>
                  <div className="font-mono-tabular font-medium text-sm">{contact.whatsapp}</div>
                </div>
              </a>

              <a href={`mailto:${contact.email}`} className="flex items-start gap-3 hover:underline">
                <Mail className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="text-stone-500">Business Email</div>
                  <div className="font-medium text-sm">{contact.email}</div>
                </div>
              </a>

              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="text-stone-500">Business Address</div>
                  <div className="text-stone-800 dark:text-stone-200 leading-relaxed">{contact.address}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Clock className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="text-stone-500">Working Hours</div>
                  <div className="text-stone-800 dark:text-stone-200">{contact.workingHours}</div>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0" />
                <div>
                  <div className="text-stone-500">Verified UPI Merchant ID</div>
                  <div className="font-mono-tabular font-medium">{settings?.upiId || 'bulkundeatharv@oksbi'}</div>
                </div>
              </div>
            </div>

            {socialItems.length > 0 && (
              <div className="pt-3 border-t border-black/10 dark:border-white/10 flex flex-wrap gap-2">
                {socialItems.map((s) => {
                  const Icon = s.icon;
                  return (
                    <a
                      key={s.label}
                      href={s.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 glass-subtle rounded-lg hover:bg-white/80 dark:hover:bg-white/10"
                    >
                      <Icon className="w-3.5 h-3.5" />
                      {s.label}
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Google Maps Location */}
          <div className="glass-panel rounded-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
              <span className="font-semibold flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5" /> Google Maps Location
              </span>
              <a
                href={mapsHref}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline"
              >
                Open Maps <ExternalLink className="w-3 h-3" />
              </a>
            </div>
            <iframe
              title="Business Location Map"
              src={mapsEmbedUrl}
              loading="lazy"
              className="w-full h-56 border-0 bg-stone-100 dark:bg-stone-900"
            />
          </div>
        </div>

        {/* Right: Contact Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="p-6 sm:p-8 glass-panel rounded-2xl space-y-5 text-xs"
          >
            <div>
              <h2 className="font-display text-3xl font-semibold">Send an Enquiry</h2>
              <p className="text-stone-500 mt-1">
                Enquiries are logged immediately in our database and tracked through New, In Progress, Replied, and Resolved stages.
              </p>
            </div>

            {submittedRef && (
              <div className="p-4 bg-emerald-500/10 border border-emerald-500/30 text-emerald-900 dark:text-emerald-200 rounded-xl flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold text-sm">Enquiry Received · {submittedRef}</div>
                  <p className="mt-0.5">
                    Thank you for contacting {contact.businessName}. Our concierge team has been notified and will reply to your email or WhatsApp shortly.
                  </p>
                </div>
              </div>
            )}

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="font-medium">Customer Name *</span>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name"
                  className="w-full px-3 py-2.5 text-sm glass-input rounded-xl"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-medium">Email Address *</span>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3 py-2.5 text-sm glass-input rounded-xl"
                />
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <label className="space-y-1.5">
                <span className="font-medium">Mobile Number</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-3 py-2.5 text-sm font-mono-tabular glass-input rounded-xl"
                />
              </label>

              <label className="space-y-1.5">
                <span className="font-medium">Subject *</span>
                <input
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Sizing, Order Help, Bulk Enquiry..."
                  className="w-full px-3 py-2.5 text-sm glass-input rounded-xl"
                />
              </label>
            </div>

            <label className="space-y-1.5 block">
              <span className="font-medium">Message *</span>
              <textarea
                required
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your full message, garment SKU, or order reference..."
                className="w-full px-3 py-2.5 text-sm glass-input rounded-xl"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-3 bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 text-sm font-medium rounded-xl hover:opacity-90 cursor-pointer shadow-sm"
            >
              {submitting ? 'Submitting Enquiry...' : 'Submit Enquiry'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
