import { Download, X } from 'lucide-react';
import { useState } from 'react';
import { OrderRecord } from '../../types/store';
import { formatDateTime, formatINR } from '../../utils/format';

export interface PaymentEntry {
  id: string;
  orderId: string;
  orderNumber: string;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  method: string;
  amountPaise: number;
  refundedPaise: number;
  status: string;
  webhookVerified: boolean;
  createdAt: string;
}

export interface RefundEntry {
  id: string;
  orderNumber: string;
  razorpayRefundId: string;
  amountPaise: number;
  type: string;
  reason: string;
  processedBy: string;
  createdAt: string;
}

export interface CustomerSummaryEntry {
  id: string;
  name: string;
  email: string;
  phone?: string;
  ordersCount: number;
  lifetimeSpendPaise: number;
  createdAt: string;
}

export interface SupportTicketEntry {
  id: string;
  ticketNumber: string;
  name: string;
  email: string;
  orderNumber?: string;
  subject: string;
  message: string;
  status: 'open' | 'in_progress' | 'resolved';
  createdAt: string;
}

export interface AuditLogEntry {
  id: string;
  actorEmail: string;
  action: string;
  entityType: string;
  details: string;
  createdAt: string;
}

interface AdminOrdersAuditTabsProps {
  activeTab: 'orders' | 'payments' | 'audit';
  authToken: string;
  orders: OrderRecord[];
  payments: PaymentEntry[];
  refunds: RefundEntry[];
  customers: CustomerSummaryEntry[];
  supportTickets: SupportTicketEntry[];
  auditLogs: AuditLogEntry[];
  onRefresh: () => void;
  onNotify: (msg: string, type?: 'success' | 'error') => void;
}

export function AdminOrdersAuditTabs({
  activeTab,
  authToken,
  orders,
  payments,
  refunds,
  customers,
  supportTickets,
  auditLogs,
  onRefresh,
  onNotify,
}: AdminOrdersAuditTabsProps) {
  const [refundOrder, setRefundOrder] = useState<OrderRecord | null>(null);
  const [refundRupees, setRefundRupees] = useState('');
  const [refundReason, setRefundReason] = useState('');
  const [restoreStock, setRestoreStock] = useState(true);

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    const body: Record<string, string> = { status };
    if (status === 'shipped') {
      body.carrier = 'BlueDart Priority Air';
      body.trackingNumber = `BD-IND-${Math.floor(100000 + Math.random() * 900000)}`;
    }
    const res = await fetch(`/api/admin/orders/${orderId}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify(body),
    });
    if (res.ok) {
      onNotify(`Order status updated to ${status}.`);
      onRefresh();
    }
  };

  const handleIssueRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundOrder) return;
    const res = await fetch('/api/admin/refunds', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({
        orderId: refundOrder.id,
        amountPaise: Math.round(Number(refundRupees) * 100),
        reason: refundReason,
        restoreInventory: restoreStock,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      onNotify(data.error || 'Refund failed.', 'error');
      return;
    }
    setRefundOrder(null);
    setRefundReason('');
    onNotify(`Refund ${data.refund.razorpayRefundId} processed.`);
    onRefresh();
  };

  const handleDownloadCsv = async () => {
    const res = await fetch('/api/admin/export/orders.csv', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    const csv = await res.text();
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'vespera-orders-report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResolveTicket = async (id: string) => {
    const res = await fetch(`/api/admin/support/${id}/status`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${authToken}`,
      },
      body: JSON.stringify({ status: 'resolved' }),
    });
    if (res.ok) {
      onNotify('Support ticket marked resolved.');
      onRefresh();
    }
  };

  if (activeTab === 'orders') {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Order Fulfillment &amp; Dispatch</h2>
            <p className="text-xs text-stone-500">
              Advance orders from Confirmed → Packed → Shipped (generates tracking AWB) → Delivered.
            </p>
          </div>
          <button
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Export Orders CSV
          </button>
        </div>

        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <th className="py-3 px-4 font-medium">Order</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium">Payment</th>
                <th className="py-3 px-4 font-medium text-right">Total</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {orders.map((o) => (
                <tr key={o.id} className="hover:bg-stone-50 dark:hover:bg-stone-800/40">
                  <td className="py-3 px-4">
                    <div className="font-mono-tabular font-semibold">{o.orderNumber}</div>
                    <div className="text-[11px] text-stone-500">{formatDateTime(o.createdAt)}</div>
                  </td>
                  <td className="py-3 px-4">
                    <div>{o.customerName}</div>
                    <div className="text-[11px] text-stone-500">{o.customerEmail}</div>
                  </td>
                  <td className="py-3 px-4 capitalize">{o.status.replace('_', ' ')}</td>
                  <td className="py-3 px-4 capitalize">{o.paymentStatus.replace('_', ' ')}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular font-semibold">
                    {formatINR(o.totalPaise)}
                  </td>
                  <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                    {o.status === 'confirmed' && (
                      <button onClick={() => handleUpdateOrderStatus(o.id, 'packed')} className="underline cursor-pointer">
                        Mark Packed
                      </button>
                    )}
                    {o.status === 'packed' && (
                      <button onClick={() => handleUpdateOrderStatus(o.id, 'shipped')} className="underline cursor-pointer">
                        Ship + AWB
                      </button>
                    )}
                    {o.status === 'shipped' && (
                      <button onClick={() => handleUpdateOrderStatus(o.id, 'delivered')} className="underline text-emerald-700 cursor-pointer">
                        Mark Delivered
                      </button>
                    )}
                    {(o.paymentStatus === 'captured' || o.paymentStatus === 'partially_refunded') && (
                      <button
                        onClick={() => {
                          setRefundOrder(o);
                          setRefundRupees(String(o.totalPaise / 100));
                        }}
                        className="underline text-amber-800 dark:text-amber-400 cursor-pointer"
                      >
                        Refund
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {refundOrder && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
            <form
              onSubmit={handleIssueRefund}
              className="w-full max-w-md bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-xl p-6 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold">Process Refund · {refundOrder.orderNumber}</h3>
                <button type="button" onClick={() => setRefundOrder(null)}>
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block mb-1">Refund Amount (INR ₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  max={refundOrder.totalPaise / 100}
                  value={refundRupees}
                  onChange={(e) => setRefundRupees(e.target.value)}
                  className="w-full px-3 py-2 font-mono-tabular bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
                />
              </div>
              <input
                required
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
                placeholder="Reason (e.g. Damaged on transit / Customer return)"
                className="w-full px-3 py-2 bg-white dark:bg-[#101216] border border-stone-300 dark:border-stone-700 rounded"
              />
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={restoreStock}
                  onChange={(e) => setRestoreStock(e.target.checked)}
                />
                <span>Restore returned units back to available inventory</span>
              </label>
              <button
                type="submit"
                className="w-full py-2.5 bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded font-medium cursor-pointer"
              >
                Execute Razorpay Refund
              </button>
            </form>
          </div>
        )}
      </div>
    );
  }

  if (activeTab === 'payments') {
    return (
      <div className="space-y-8">
        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg overflow-x-auto">
          <div className="px-4 py-3 border-b border-stone-200 dark:border-stone-800 text-sm font-semibold">
            Razorpay Payment Transactions
          </div>
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-stone-200 dark:border-stone-800 text-stone-500">
                <th className="py-3 px-4 font-medium">Order</th>
                <th className="py-3 px-4 font-medium">Razorpay Ref</th>
                <th className="py-3 px-4 font-medium">Method</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Captured</th>
                <th className="py-3 px-4 font-medium text-right">Refunded</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 dark:divide-stone-800">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-mono-tabular font-medium">{p.orderNumber}</td>
                  <td className="py-3 px-4 font-mono-tabular text-stone-500">
                    {p.razorpayPaymentId || p.razorpayOrderId}
                  </td>
                  <td className="py-3 px-4 uppercase">{p.method}</td>
                  <td className="py-3 px-4 capitalize">{p.status.replace('_', ' ')}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular">{formatINR(p.amountPaise)}</td>
                  <td className="py-3 px-4 text-right font-mono-tabular text-amber-700 dark:text-amber-400">
                    {formatINR(p.refundedPaise)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Refund Ledger ({refunds.length})</h3>
          {refunds.length === 0 ? (
            <p className="text-stone-500">No refunds issued yet.</p>
          ) : (
            <div className="divide-y divide-stone-100 dark:divide-stone-800">
              {refunds.map((r) => (
                <div key={r.id} className="py-2.5 flex justify-between gap-4">
                  <div>
                    <span className="font-mono-tabular font-medium">{r.orderNumber}</span> ·{' '}
                    <span className="font-mono-tabular text-stone-500">{r.razorpayRefundId}</span> · {r.reason}
                  </div>
                  <div className="font-mono-tabular font-semibold">{formatINR(r.amountPaise)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Customers ({customers.length})</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {customers.map((c) => (
              <div key={c.id} className="py-2.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-medium">{c.name}</div>
                  <div className="text-stone-500">{c.email}</div>
                </div>
                <div className="text-right font-mono-tabular">
                  <div>{c.ordersCount} orders</div>
                  <div className="font-semibold">{formatINR(c.lifetimeSpendPaise)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Support Tickets ({supportTickets.length})</h3>
          <div className="divide-y divide-stone-100 dark:divide-stone-800">
            {supportTickets.map((t) => (
              <div key={t.id} className="py-2.5 flex items-start justify-between gap-3">
                <div className="space-y-0.5">
                  <div className="font-medium">
                    <span className="font-mono-tabular text-stone-500">{t.ticketNumber}</span> · {t.subject}
                  </div>
                  <div className="text-stone-500">{t.email}</div>
                </div>
                {t.status !== 'resolved' ? (
                  <button
                    onClick={() => handleResolveTicket(t.id)}
                    className="px-2.5 py-1 border border-stone-300 dark:border-stone-700 rounded cursor-pointer whitespace-nowrap"
                  >
                    Resolve
                  </button>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400">Resolved</span>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#16181D] border border-stone-200 dark:border-stone-800 rounded-lg p-5 space-y-3 text-xs">
        <h3 className="text-sm font-semibold">Immutable Administrative Audit Logs</h3>
        <div className="divide-y divide-stone-100 dark:divide-stone-800">
          {auditLogs.slice(0, 25).map((log) => (
            <div key={log.id} className="py-2.5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="font-mono-tabular font-semibold">{log.action}</span> · {log.details}
              </div>
              <div className="font-mono-tabular text-stone-500">
                {log.actorEmail} · {formatDateTime(log.createdAt)}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
