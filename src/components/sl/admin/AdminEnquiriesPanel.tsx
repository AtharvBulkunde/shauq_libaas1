import { Download, Mail, MessageCircle, Save, Search, Send, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  SLContactContent,
  SLContactEnquiry,
  SLEnquiryHistoryItem,
  SLEnquiryStatus,
} from '../../../types/slStore';
import { formatDateTime } from '../../../utils/format';

interface AdminEnquiriesPanelProps {
  enquiries: SLContactEnquiry[];
  initialContact: SLContactContent;
  onUpdateEnquiry: (id: number, payload: { status?: SLEnquiryStatus; replyMessage?: string }) => Promise<void>;
  onDeleteEnquiry: (id: number) => Promise<void>;
  onExportCsv: () => Promise<void>;
  onSaveContact: (next: SLContactContent) => Promise<void>;
}

const STATUSES: SLEnquiryStatus[] = ['New', 'In Progress', 'Replied', 'Resolved'];

export function AdminEnquiriesPanel({
  enquiries,
  initialContact,
  onUpdateEnquiry,
  onDeleteEnquiry,
  onExportCsv,
  onSaveContact,
}: AdminEnquiriesPanelProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | SLEnquiryStatus>('All');
  const [selectedId, setSelectedId] = useState<number>(enquiries[0]?.id || 0);
  const [replyText, setReplyText] = useState('');

  const [contact, setContact] = useState<SLContactContent>(initialContact);
  const [savingContact, setSavingContact] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return enquiries.filter((e) => {
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      if (q) {
        const hay = `${e.name} ${e.email} ${e.subject} ${e.enquiryNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enquiries, search, statusFilter]);

  const activeEnquiry = filtered.find((e) => e.id === selectedId) || filtered[0] || null;

  let history: SLEnquiryHistoryItem[] = [];
  if (activeEnquiry) {
    try {
      history = JSON.parse(activeEnquiry.historyJson || '[]') as SLEnquiryHistoryItem[];
    } catch {
      history = [];
    }
  }

  const handleSaveContactInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingContact(true);
    try {
      await onSaveContact(contact);
    } finally {
      setSavingContact(false);
    }
  };

  return (
    <div className="space-y-8 text-xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 p-4 glass-panel rounded-2xl">
        <div>
          <h2 className="font-display text-2xl font-semibold">23. Contact &amp; Enquiries</h2>
          <p className="text-stone-500">
            Search enquiries, reply via email or WhatsApp, track status transitions, delete spam, export CSV, and edit Contact Us details.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void onExportCsv()}
          className="inline-flex items-center gap-1.5 px-4 py-2 border border-stone-300 dark:border-stone-700 rounded-md font-medium cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Export Enquiries CSV
        </button>
      </div>

      {/* Enquiries Workspace */}
      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left List */}
        <div className="lg:col-span-5 p-4 glass-panel rounded-2xl space-y-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search customer name or email..."
                className="w-full pl-8 pr-3 py-2 glass-input rounded-lg"
              />
            </div>
            <select
              aria-label="Filter by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'All' | SLEnquiryStatus)}
              className="px-2.5 py-2 glass-input rounded-lg"
            >
              <option value="All">All Statuses</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="py-8 text-center text-stone-500">No enquiries match this filter.</p>
            ) : (
              filtered.map((enq) => (
                <button
                  key={enq.id}
                  type="button"
                  onClick={() => setSelectedId(enq.id)}
                  className={`w-full p-3 text-left border rounded-lg cursor-pointer transition-colors ${
                    activeEnquiry?.id === enq.id
                      ? 'border-stone-950 dark:border-stone-100 glass-subtle'
                      : 'border-stone-200 dark:border-stone-800 hover:border-stone-400'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tabular font-semibold">{enq.enquiryNumber}</span>
                    <span className="px-2 py-0.5 text-[10px] font-medium uppercase border border-stone-300 dark:border-stone-700 rounded">
                      {enq.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm mt-1 truncate">{enq.subject}</div>
                  <div className="text-stone-500 truncate">
                    {enq.name} · {enq.email}
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Right Detail & Reply History */}
        <div className="lg:col-span-7 p-5 glass-panel rounded-2xl space-y-5">
          {!activeEnquiry ? (
            <div className="py-16 text-center text-stone-500">Select an enquiry to read and reply.</div>
          ) : (
            <>
              <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-200 dark:border-stone-800 pb-4">
                <div>
                  <div className="font-mono-tabular text-stone-500">
                    {activeEnquiry.enquiryNumber} · {formatDateTime(activeEnquiry.createdAt)}
                  </div>
                  <h3 className="font-display text-2xl font-semibold mt-0.5">{activeEnquiry.subject}</h3>
                  <div className="text-stone-600 dark:text-stone-400 mt-1">
                    From <strong>{activeEnquiry.name}</strong> ({activeEnquiry.email})
                    {activeEnquiry.phone ? ` · ${activeEnquiry.phone}` : ''}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Update enquiry status"
                    value={activeEnquiry.status}
                    onChange={(e) =>
                      void onUpdateEnquiry(activeEnquiry.id, { status: e.target.value as SLEnquiryStatus })
                    }
                    className="px-2.5 py-1.5 glass-input rounded-lg font-medium"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() => void onDeleteEnquiry(activeEnquiry.id)}
                    title="Delete spam enquiry"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 border border-red-300 text-red-700 dark:text-red-400 rounded cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Delete Spam
                  </button>
                </div>
              </div>

              <div className="p-4 glass-subtle border border-stone-200 dark:border-stone-800 rounded-lg text-sm leading-relaxed whitespace-pre-line">
                {activeEnquiry.message}
              </div>

              {/* Quick Email & WhatsApp Handoff */}
              <div className="flex flex-wrap gap-2">
                <a
                  href={`mailto:${activeEnquiry.email}?subject=${encodeURIComponent(
                    `Re: ${activeEnquiry.subject} (${activeEnquiry.enquiryNumber})`
                  )}`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-50 dark:hover:bg-stone-800"
                >
                  <Mail className="w-3.5 h-3.5" /> Reply via Email Client
                </a>
                {activeEnquiry.phone && (
                  <a
                    href={`https://wa.me/${activeEnquiry.phone.replace(/[^0-9]/g, '')}?text=${encodeURIComponent(
                      `Hello ${activeEnquiry.name}, regarding your SL Enterprises enquiry (${activeEnquiry.enquiryNumber}): `
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-2 border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-50 dark:hover:bg-stone-800"
                  >
                    <MessageCircle className="w-3.5 h-3.5" /> Contact via WhatsApp
                  </a>
                )}
              </div>

              {/* Log Admin Reply */}
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  if (!replyText.trim()) return;
                  await onUpdateEnquiry(activeEnquiry.id, {
                    status: 'Replied',
                    replyMessage: replyText.trim(),
                  });
                  setReplyText('');
                }}
                className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800"
              >
                <div className="font-semibold">Record Email / Concierge Reply in Enquiry History</div>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Write reply message to log in enquiry history and mark status as Replied..."
                  className="w-full px-3 py-2 glass-input rounded-lg"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded font-medium cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" /> Save Reply &amp; Mark Replied
                </button>
              </form>

              {/* History Log */}
              <div className="space-y-2 pt-2 border-t border-stone-200 dark:border-stone-800">
                <div className="font-semibold">Enquiry Audit History ({history.length})</div>
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  {history.map((h, i) => (
                    <div key={i} className="p-2.5 glass-subtle rounded">
                      <div className="flex justify-between font-mono-tabular text-[11px] text-stone-500">
                        <span>
                          {h.actor} · {h.type.toUpperCase()}
                        </span>
                        <span>{formatDateTime(h.timestamp)}</span>
                      </div>
                      <div className="mt-1">{h.note}</div>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* Contact Page Information Editor */}
      <form
        onSubmit={handleSaveContactInfo}
        className="p-5 glass-panel rounded-2xl space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-2xl font-semibold">Contact Us Page Business Information</h3>
            <p className="text-stone-500">Updates live business phone, WhatsApp, email, address, Google Maps link, and hours.</p>
          </div>
          <button
            type="submit"
            disabled={savingContact}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded font-medium cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            {savingContact ? 'Saving...' : 'Save Contact Page Info'}
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="space-y-1">
            <span className="text-stone-500">Business Name</span>
            <input
              value={contact.businessName}
              onChange={(e) => setContact({ ...contact, businessName: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="text-stone-500">Contact Phone</span>
            <input
              value={contact.phone}
              onChange={(e) => setContact({ ...contact, phone: e.target.value })}
              className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="text-stone-500">WhatsApp Number</span>
            <input
              value={contact.whatsapp}
              onChange={(e) => setContact({ ...contact, whatsapp: e.target.value })}
              className="w-full px-3 py-2 font-mono-tabular glass-input rounded-lg"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-stone-500">Business Email</span>
            <input
              type="email"
              value={contact.email}
              onChange={(e) => setContact({ ...contact, email: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="text-stone-500">Working Hours</span>
            <input
              value={contact.workingHours}
              onChange={(e) => setContact({ ...contact, workingHours: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>
        </div>

        <label className="space-y-1 block">
          <span className="text-stone-500">Complete Business Address</span>
          <input
            value={contact.address}
            onChange={(e) => setContact({ ...contact, address: e.target.value })}
            className="w-full px-3 py-2 glass-input rounded-lg"
          />
        </label>

        <div className="grid sm:grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-stone-500">Google Maps Link</span>
            <input
              value={contact.googleMapsUrl}
              onChange={(e) => setContact({ ...contact, googleMapsUrl: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>
          <label className="space-y-1">
            <span className="text-stone-500">Google Maps Pin Search Query</span>
            <input
              value={contact.googleMapsQuery}
              onChange={(e) => setContact({ ...contact, googleMapsQuery: e.target.value })}
              className="w-full px-3 py-2 glass-input rounded-lg"
            />
          </label>
        </div>

        <div className="grid sm:grid-cols-5 gap-2">
          {(['instagram', 'facebook', 'twitter', 'youtube', 'linkedin'] as const).map((k) => (
            <label key={k} className="space-y-1">
              <span className="capitalize text-stone-500">{k}</span>
              <input
                value={contact.socialLinks[k]}
                onChange={(e) =>
                  setContact({
                    ...contact,
                    socialLinks: { ...contact.socialLinks, [k]: e.target.value },
                  })
                }
                className="w-full px-2.5 py-1.5 glass-input rounded-lg"
              />
            </label>
          ))}
        </div>
      </form>
    </div>
  );
}
