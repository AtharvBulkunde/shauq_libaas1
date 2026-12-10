import { Download, Printer, X } from 'lucide-react';
import { SLOrder } from '../../types/slStore';
import { formatDateTime, formatINR } from '../../utils/format';

interface SLInvoiceModalProps {
  order: SLOrder;
  onClose: () => void;
}

export function SLInvoiceModal({ order, onClose }: SLInvoiceModalProps) {
  let addr: Record<string, string> = {};
  try {
    addr = JSON.parse(order.shippingAddressJson || '{}') as Record<string, string>;
  } catch {
    addr = {};
  }

  const halfTax = Math.round(order.taxPaise / 2);

  const handleDownloadHtml = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>GST Invoice ${order.orderNumber}</title>
<style>body{font-family:system-ui,sans-serif;max-width:780px;margin:40px auto;color:#141413;line-height:1.5}
table{width:100%;border-collapse:collapse;margin:20px 0}th,td{border-bottom:1px solid #ddd;padding:10px;text-align:left}
.right{text-align:right}</style></head><body>
<h1>SL ENTERPRISES · Shauq Libaas</h1>
<p><strong>Tax Invoice / Order Summary:</strong> ${order.orderNumber}<br>
Date: ${formatDateTime(order.createdAt)}<br>
UPI Merchant ID: bulkundeatharv@oksbi | Payment Status: ${order.paymentStatus.toUpperCase()}</p>
<p><strong>Billed To:</strong> ${order.customerName} (${order.customerEmail})<br>
${addr.line1 || ''}, ${addr.city || ''}, ${addr.state || ''} ${addr.postalCode || ''}</p>
<table><thead><tr><th>Item</th><th>Variant</th><th class="right">Qty</th><th class="right">Amount</th></tr></thead><tbody>
${(order.items || [])
  .map(
    (i) =>
      `<tr><td>${i.productName}</td><td>${i.size} / ${i.color}</td><td class="right">${i.quantity}</td><td class="right">${formatINR(i.lineTotalPaise)}</td></tr>`
  )
  .join('')}
</tbody></table>
<p class="right">Subtotal: ${formatINR(order.subtotalPaise)}<br>
Discount: -${formatINR(order.discountPaise)}<br>
CGST (6%): ${formatINR(halfTax)} | SGST (6%): ${formatINR(order.taxPaise - halfTax)}<br>
Shipping: ${formatINR(order.shippingPaise)}<br>
<strong>Grand Total: ${formatINR(order.totalPaise)}</strong></p>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SL-Enterprises-Invoice-${order.orderNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl glass-modal text-stone-900 dark:text-stone-100 rounded-2xl overflow-hidden my-auto">
        <div className="px-6 py-4 border-b border-black/10 dark:border-white/10 flex items-center justify-between no-print">
          <h2 className="font-display text-2xl font-semibold">GST Tax Invoice · {order.orderNumber}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs glass-subtle rounded-lg cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" /> Print
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs bg-stone-950/90 dark:bg-white/90 text-white dark:text-stone-950 rounded-lg cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Download
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6 text-xs">
          <div className="flex flex-wrap justify-between gap-4 border-b border-black/10 dark:border-white/10 pb-4">
            <div>
              <div className="font-display text-2xl font-semibold">SL ENTERPRISES</div>
              <div className="text-stone-500">Shauq Libaas Apparel Studio · Mumbai, India</div>
              <div className="font-mono-tabular text-stone-500 mt-1">UPI Merchant: bulkundeatharv@oksbi</div>
            </div>
            <div className="text-right font-mono-tabular">
              <div className="font-semibold text-sm">{order.orderNumber}</div>
              <div className="text-stone-500">{formatDateTime(order.createdAt)}</div>
              <div className="mt-1 uppercase font-semibold">
                Payment: {order.paymentStatus}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <div className="text-stone-500 uppercase tracking-wider text-[10px]">Billed &amp; Shipped To</div>
              <div className="font-semibold mt-1">{order.customerName}</div>
              <div className="text-stone-600 dark:text-stone-400">
                {addr.line1}
                {addr.city ? `, ${addr.city}` : ''}
                {addr.state ? `, ${addr.state}` : ''} {addr.postalCode || ''}
              </div>
              <div className="text-stone-500 mt-0.5">
                {order.customerEmail} · {order.customerPhone}
              </div>
            </div>
            {order.payment?.utrReference && (
              <div className="sm:text-right">
                <div className="text-stone-500 uppercase tracking-wider text-[10px]">UPI Settlement</div>
                <div className="font-mono-tabular font-semibold mt-1">UTR: {order.payment.utrReference}</div>
                <div className="text-stone-500">{order.payment.verificationNote || 'Pending reconciliation'}</div>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-black/10 dark:border-white/10 text-stone-500">
                  <th className="py-2 font-medium">Garment</th>
                  <th className="py-2 font-medium">Variant</th>
                  <th className="py-2 font-medium text-right">Qty</th>
                  <th className="py-2 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {(order.items || []).map((item) => (
                  <tr key={item.id} className="border-b border-black/5 dark:border-white/10">
                    <td className="py-2.5 font-medium">{item.productName}</td>
                    <td className="py-2.5 text-stone-500">
                      {item.size} · {item.color}
                    </td>
                    <td className="py-2.5 text-right font-mono-tabular">{item.quantity}</td>
                    <td className="py-2.5 text-right font-mono-tabular">{formatINR(item.lineTotalPaise)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="ml-auto max-w-xs space-y-1.5">
            <div className="flex justify-between text-stone-500">
              <span>Subtotal</span>
              <span className="font-mono-tabular">{formatINR(order.subtotalPaise)}</span>
            </div>
            {order.discountPaise > 0 && (
              <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                <span>Discount ({order.couponCode || 'Promo'})</span>
                <span className="font-mono-tabular">-{formatINR(order.discountPaise)}</span>
              </div>
            )}
            <div className="flex justify-between text-stone-500">
              <span>CGST + SGST (Included)</span>
              <span className="font-mono-tabular">
                {formatINR(halfTax)} + {formatINR(order.taxPaise - halfTax)}
              </span>
            </div>
            <div className="flex justify-between text-stone-500">
              <span>Shipping</span>
              <span className="font-mono-tabular">{order.shippingPaise === 0 ? 'Free' : formatINR(order.shippingPaise)}</span>
            </div>
            <div className="flex justify-between text-sm font-semibold pt-2 border-t border-black/10 dark:border-white/10">
              <span>Grand Total</span>
              <span className="font-mono-tabular">{formatINR(order.totalPaise)}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
