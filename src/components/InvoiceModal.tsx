import { Printer, X } from 'lucide-react';
import { OrderRecord } from '../types/store';
import { formatDateTime, formatINR } from '../utils/format';

interface InvoiceModalProps {
  order: OrderRecord;
  onClose: () => void;
}

export function InvoiceModal({ order, onClose }: InvoiceModalProps) {
  const handleDownloadHtml = () => {
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>Invoice ${order.orderNumber}</title>
      <style>body{font-family:system-ui,sans-serif;max-width:780px;margin:40px auto;color:#141413;line-height:1.5}
      table{width:100%;border-collapse:collapse;margin:24px 0}th,td{border-bottom:1px solid #e5e5e5;padding:10px 8px;text-align:left}
      .num{text-align:right;font-variant-numeric:tabular-nums}.header{display:flex;justify-content:space-between;border-bottom:2px solid #141413;padding-bottom:16px}</style>
      </head><body>
      <div class="header"><div><h1 style="margin:0">Vespera Atelier</h1><p style="margin:4px 0">GSTIN: 27AABCV9021K1Z8 · Mumbai, India</p></div>
      <div style="text-align:right"><strong>TAX INVOICE</strong><br>Invoice #: INV-${order.orderNumber}<br>Date: ${formatDateTime(order.createdAt)}</div></div>
      <p><strong>Billed To:</strong> ${order.customerName} (${order.customerEmail})<br>
      ${order.shippingAddress.line1}, ${order.shippingAddress.city}, ${order.shippingAddress.state} ${order.shippingAddress.postalCode}</p>
      <table><thead><tr><th>SKU</th><th>Item</th><th>Qty</th><th class="num">Rate</th><th class="num">Amount</th></tr></thead><tbody>
      ${order.items.map((i) => `<tr><td>${i.sku}</td><td>${i.name} (${i.variantLabel})</td><td>${i.quantity}</td><td class="num">${formatINR(i.unitPricePaise)}</td><td class="num">${formatINR(i.lineTotalPaise)}</td></tr>`).join('')}
      </tbody></table>
      <p style="text-align:right">Subtotal: ${formatINR(order.subtotalPaise)}<br>
      Coupon Discount: -${formatINR(order.couponDiscountPaise)}<br>
      Included GST (18%): ${formatINR(order.taxPaise)}<br>
      Shipping: ${order.shippingPaise === 0 ? 'Complimentary' : formatINR(order.shippingPaise)}<br>
      <strong>Total Paid: ${formatINR(order.totalPaise)}</strong></p>
      <p style="font-size:12px;color:#555">Razorpay Order Ref: ${order.razorpayOrderId} · Payment Status: ${order.paymentStatus.toUpperCase()}</p>
      </body></html>`;
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Invoice-${order.orderNumber}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 overflow-y-auto">
      <div className="w-full max-w-2xl bg-white dark:bg-[#16181D] text-stone-900 dark:text-stone-100 border border-stone-200 dark:border-stone-800 rounded-xl shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-stone-200 dark:border-stone-800 no-print">
          <h3 className="font-display text-xl font-semibold">Tax Invoice · {order.orderNumber}</h3>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadHtml}
              className="px-3 py-1.5 text-xs font-medium bg-stone-900 dark:bg-stone-100 text-white dark:text-stone-900 rounded-md hover:opacity-90 transition-opacity whitespace-nowrap"
            >
              Download Invoice
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-stone-300 dark:border-stone-700 rounded-md hover:bg-stone-100 dark:hover:bg-stone-800 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              Print
            </button>
            <button
              onClick={onClose}
              aria-label="Close invoice"
              className="p-1.5 text-stone-500 hover:text-stone-900 dark:hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-8 space-y-6 text-sm">
          <div className="flex flex-wrap justify-between gap-4 pb-6 border-b border-stone-200 dark:border-stone-800">
            <div>
              <div className="font-display text-2xl font-semibold tracking-tight">Vespera Atelier</div>
              <p className="text-xs text-stone-500 dark:text-stone-400 mt-1">
                Kala Ghoda Design District, Mumbai 400001
              </p>
              <p className="text-xs font-mono-tabular text-stone-500 dark:text-stone-400">
                GSTIN: 27AABCV9021K1Z8
              </p>
            </div>
            <div className="text-right">
              <div className="text-xs font-medium text-stone-500 dark:text-stone-400">TAX INVOICE</div>
              <div className="font-mono-tabular font-medium mt-1">INV-{order.orderNumber}</div>
              <div className="text-xs text-stone-500 dark:text-stone-400 mt-0.5">
                {formatDateTime(order.createdAt)}
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="text-stone-500 dark:text-stone-400 mb-1">Billed &amp; Shipped To</div>
              <div className="font-semibold text-sm">{order.customerName}</div>
              <div className="text-stone-600 dark:text-stone-300">{order.shippingAddress.line1}</div>
              <div className="text-stone-600 dark:text-stone-300">
                {order.shippingAddress.city}, {order.shippingAddress.state}{' '}
                {order.shippingAddress.postalCode}
              </div>
              <div className="text-stone-500 dark:text-stone-400 mt-1">{order.customerEmail}</div>
            </div>
            <div className="sm:text-right">
              <div className="text-stone-500 dark:text-stone-400 mb-1">Payment Reference</div>
              <div className="font-mono-tabular">{order.razorpayOrderId}</div>
              <div className="text-stone-600 dark:text-stone-300 capitalize mt-0.5">
                Status: {order.paymentStatus.replace('_', ' ')}
              </div>
              {order.trackingNumber && (
                <div className="font-mono-tabular text-stone-500 dark:text-stone-400 mt-1">
                  AWB: {order.trackingNumber}
                </div>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-stone-200 dark:border-stone-800 text-xs text-stone-500 dark:text-stone-400">
                  <th className="py-2 font-medium">SKU</th>
                  <th className="py-2 font-medium">Description</th>
                  <th className="py-2 font-medium text-right">Qty</th>
                  <th className="py-2 font-medium text-right">Unit Price</th>
                  <th className="py-2 font-medium text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 dark:divide-stone-800/80">
                {order.items.map((item) => (
                  <tr key={item.variantId}>
                    <td className="py-3 font-mono-tabular text-xs text-stone-500">{item.sku}</td>
                    <td className="py-3">
                      <div className="font-medium">{item.name}</div>
                      <div className="text-xs text-stone-500 dark:text-stone-400">{item.variantLabel}</div>
                    </td>
                    <td className="py-3 text-right font-mono-tabular">{item.quantity}</td>
                    <td className="py-3 text-right font-mono-tabular">{formatINR(item.unitPricePaise)}</td>
                    <td className="py-3 text-right font-mono-tabular font-medium">
                      {formatINR(item.lineTotalPaise)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex justify-end pt-4 border-t border-stone-200 dark:border-stone-800">
            <div className="w-64 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Subtotal</span>
                <span className="font-mono-tabular">{formatINR(order.subtotalPaise)}</span>
              </div>
              {order.couponDiscountPaise > 0 && (
                <div className="flex justify-between text-emerald-700 dark:text-emerald-400">
                  <span>Coupon ({order.couponCode})</span>
                  <span className="font-mono-tabular">-{formatINR(order.couponDiscountPaise)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Included GST (18%)</span>
                <span className="font-mono-tabular">{formatINR(order.taxPaise)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 dark:text-stone-400">Insured Shipping</span>
                <span className="font-mono-tabular">
                  {order.shippingPaise === 0 ? 'Complimentary' : formatINR(order.shippingPaise)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-stone-200 dark:border-stone-800 text-sm font-semibold">
                <span>Grand Total</span>
                <span className="font-mono-tabular">{formatINR(order.totalPaise)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
