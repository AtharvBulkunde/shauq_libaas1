import { MessageSquare, Send, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SLSupportChatMessage, SLSupportChatThread, SLUser } from '../../types/slStore';
import { formatDateTime } from '../../utils/format';

interface SLSupportChatWidgetProps {
  user: SLUser | null;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

function getOrCreateThreadKey(): string {
  try {
    const existing = localStorage.getItem('athens_support_thread_key');
    if (existing) return existing;
    const next = `chat_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    localStorage.setItem('athens_support_thread_key', next);
    return next;
  } catch {
    return `chat_${Date.now().toString(36)}`;
  }
}

export function SLSupportChatWidget({ user, onNotify }: SLSupportChatWidgetProps) {
  const [open, setOpen] = useState(false);
  const [threadKey] = useState<string>(getOrCreateThreadKey);
  const [thread, setThread] = useState<SLSupportChatThread | null>(null);
  const [messages, setMessages] = useState<SLSupportChatMessage[]>([]);
  const [customerName, setCustomerName] = useState(user?.name || '');
  const [customerEmail, setCustomerEmail] = useState(user?.email || '');
  const [orderNumber, setOrderNumber] = useState('');
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (user) {
      setCustomerName((prev) => prev || user.name);
      setCustomerEmail((prev) => prev || user.email);
    }
  }, [user]);

  const fetchThread = useCallback(async () => {
    try {
      const res = await fetch(`/api/support-chat/thread?threadKey=${encodeURIComponent(threadKey)}`);
      if (!res.ok) return;
      const data = await res.json();
      setThread(data.thread || null);
      setMessages(data.messages || []);
    } catch {
      // ignore transient polling failure
    }
  }, [threadKey]);

  useEffect(() => {
    if (!open) return;
    void fetchThread();
    const id = setInterval(() => void fetchThread(), 4000);
    return () => clearInterval(id);
  }, [open, fetchThread]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, open]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    setSending(true);
    try {
      const res = await fetch('/api/support-chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          threadKey,
          customerName: customerName.trim(),
          customerEmail: customerEmail.trim(),
          orderNumber: orderNumber.trim(),
          message: draft.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        onNotify(data.error || 'Could not send message.', 'error');
        return;
      }
      setThread(data.thread);
      setMessages(data.messages || []);
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-5 left-5 z-40 no-print">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 glass-modal rounded-full text-xs font-medium text-stone-950 dark:text-stone-50 hover:scale-[1.02] transition-transform cursor-pointer shadow-lg"
        >
          <MessageSquare className="w-4 h-4" />
          Customer Support Chat
        </button>
      ) : (
        <div className="w-[340px] sm:w-[380px] glass-modal rounded-2xl overflow-hidden flex flex-col max-h-[520px] shadow-2xl">
          <div className="px-4 py-3 border-b border-black/10 dark:border-white/10 flex items-center justify-between">
            <div>
              <div className="text-sm font-semibold">Live Customer Concierge</div>
              <div className="text-[11px] text-stone-500">
                {thread ? `Status: ${thread.status.toUpperCase()}` : 'Direct message our store team'}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close support chat"
              className="p-1 text-stone-500 hover:text-stone-950 dark:hover:text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="p-3 flex-1 overflow-y-auto space-y-2.5 text-xs min-h-[200px]">
            {messages.length === 0 ? (
              <div className="p-3 glass-subtle rounded-xl text-stone-500 leading-relaxed">
                Welcome to SL Enterprises &amp; ATHENS support. Share your question or order number below and the store team will respond here.
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-2.5 rounded-xl max-w-[85%] space-y-1 ${
                    m.senderRole === 'customer'
                      ? 'ml-auto bg-stone-950 text-white dark:bg-white dark:text-stone-950'
                      : 'mr-auto glass-subtle text-stone-900 dark:text-stone-100'
                  }`}
                >
                  <div className="text-[10px] opacity-70 flex justify-between gap-3">
                    <span>{m.senderName}</span>
                    <span className="font-mono-tabular">{formatDateTime(m.createdAt)}</span>
                  </div>
                  <div className="leading-relaxed whitespace-pre-line">{m.message}</div>
                </div>
              ))
            )}
            <div ref={endRef} />
          </div>

          <form onSubmit={handleSend} className="p-3 border-t border-black/10 dark:border-white/10 space-y-2 text-xs">
            {!thread && (
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Your Name"
                  className="px-2.5 py-1.5 glass-input rounded-lg"
                />
                <input
                  type="email"
                  required
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="Email Address"
                  className="px-2.5 py-1.5 glass-input rounded-lg"
                />
                <input
                  value={orderNumber}
                  onChange={(e) => setOrderNumber(e.target.value)}
                  placeholder="Order # (optional)"
                  className="col-span-2 px-2.5 py-1.5 font-mono-tabular glass-input rounded-lg"
                />
              </div>
            )}
            <div className="flex gap-2">
              <input
                required
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Type your message..."
                className="flex-1 px-3 py-2 glass-input rounded-lg"
              />
              <button
                type="submit"
                disabled={sending}
                aria-label="Send support message"
                className="px-3 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg cursor-pointer inline-flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
