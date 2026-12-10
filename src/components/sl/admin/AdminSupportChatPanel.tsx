import { CheckCircle2, MessageSquare, Send } from 'lucide-react';
import { useState } from 'react';
import { SLSupportChatThread } from '../../../types/slStore';
import { formatDateTime } from '../../../utils/format';

interface AdminSupportChatPanelProps {
  threads: SLSupportChatThread[];
  onReply: (threadId: number, message: string) => Promise<void>;
  onUpdateStatus: (threadId: number, status: 'open' | 'active' | 'resolved') => Promise<void>;
}

export function AdminSupportChatPanel({ threads, onReply, onUpdateStatus }: AdminSupportChatPanelProps) {
  const [selectedId, setSelectedId] = useState<number>(threads[0]?.id || 0);
  const [replyText, setReplyText] = useState('');

  const activeThread = threads.find((t) => t.id === selectedId) || threads[0] || null;

  return (
    <div className="grid lg:grid-cols-12 gap-6 text-xs">
      <div className="lg:col-span-4 p-4 glass-panel rounded-2xl space-y-2">
        <h2 className="font-display text-2xl font-semibold">Live Support Chats ({threads.length})</h2>
        {threads.length === 0 ? (
          <p className="text-stone-500">No live customer support chat conversations yet.</p>
        ) : (
          <div className="space-y-2 max-h-[520px] overflow-y-auto">
            {threads.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setSelectedId(t.id)}
                className={`w-full p-3 rounded-xl text-left cursor-pointer transition-colors ${
                  activeThread?.id === t.id
                    ? 'bg-stone-950 text-white dark:bg-stone-50 dark:text-stone-950'
                    : 'glass-subtle hover:bg-white/75 dark:hover:bg-white/10'
                }`}
              >
                <div className="flex items-center justify-between font-semibold">
                  <span className="truncate">{t.customerName}</span>
                  <span className="uppercase text-[10px] font-mono-tabular">{t.status}</span>
                </div>
                <div className="opacity-75 truncate mt-0.5">{t.customerEmail}</div>
                {t.orderNumber && <div className="font-mono-tabular text-[10px] opacity-75 mt-0.5">Order: {t.orderNumber}</div>}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="lg:col-span-8 p-5 glass-panel rounded-2xl flex flex-col min-h-[460px]">
        {!activeThread ? (
          <div className="flex-1 flex flex-col items-center justify-center text-stone-500 gap-2">
            <MessageSquare className="w-7 h-7" />
            <span>Select a customer support thread to respond.</span>
          </div>
        ) : (
          <>
            <div className="pb-3 border-b border-black/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="font-semibold text-sm">
                  {activeThread.customerName} · {activeThread.customerEmail}
                </div>
                <div className="text-stone-500">
                  Status: <strong className="uppercase">{activeThread.status}</strong>
                  {activeThread.orderNumber ? ` · Order ${activeThread.orderNumber}` : ''}
                </div>
              </div>
              <div className="flex gap-2">
                {(['open', 'active', 'resolved'] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => void onUpdateStatus(activeThread.id, st)}
                    className={`px-2.5 py-1 rounded-lg border capitalize cursor-pointer ${
                      activeThread.status === st
                        ? 'bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 border-stone-950'
                        : 'border-stone-300 dark:border-stone-700'
                    }`}
                  >
                    {st === 'resolved' && <CheckCircle2 className="w-3 h-3 inline mr-1" />}
                    {st}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 py-4 space-y-2.5 max-h-[340px] overflow-y-auto">
              {activeThread.messages.map((m) => (
                <div
                  key={m.id}
                  className={`p-3 rounded-xl max-w-[82%] space-y-1 ${
                    m.senderRole === 'owner'
                      ? 'ml-auto bg-stone-950 text-white dark:bg-stone-50 dark:text-stone-950'
                      : 'mr-auto glass-subtle'
                  }`}
                >
                  <div className="text-[10px] opacity-70 flex justify-between gap-4">
                    <span>{m.senderName}</span>
                    <span className="font-mono-tabular">{formatDateTime(m.createdAt)}</span>
                  </div>
                  <div className="whitespace-pre-line">{m.message}</div>
                </div>
              ))}
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!replyText.trim()) return;
                await onReply(activeThread.id, replyText.trim());
                setReplyText('');
              }}
              className="pt-3 border-t border-black/10 dark:border-white/10 flex gap-2"
            >
              <input
                required
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                placeholder="Type official store reply..."
                className="flex-1 px-3 py-2 glass-input rounded-lg"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-950 dark:bg-stone-50 text-white dark:text-stone-950 rounded-lg font-medium cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" /> Reply
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
