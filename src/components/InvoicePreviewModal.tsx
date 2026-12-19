import React, { useState } from 'react';
import { X, Printer, Copy, Check } from 'lucide-react';
import type { Bill, BusinessSettings } from '../types';
import { buildWhatsAppBillText, formatDateShort, formatINR } from '../utils/inventory';
import { BrandLogo } from './BrandLogo';

interface InvoicePreviewModalProps {
  bill: Bill;
  settings: BusinessSettings;
  onClose: () => void;
  onToast: (text: string) => void;
}

export const InvoicePreviewModal: React.FC<InvoicePreviewModalProps> = ({
  bill,
  settings,
  onClose,
  onToast,
}) => {
  const [copied, setCopied] = useState(false);
  const balance = Math.max(0, bill.grandTotal - bill.paidAmount);

  const handleCopyShare = async () => {
    const text = buildWhatsAppBillText(bill, settings.businessName);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onToast('Bill text copied — paste in WhatsApp');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      onToast('Could not copy bill text');
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 animate-sheet-in overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-slate-200 no-print">
          <div className="font-display text-base font-bold text-slate-900">Invoice Preview</div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div id="printable-invoice" className="flex-1 overflow-y-auto p-6 space-y-5 bg-white">
          <div className="border-b border-slate-200 pb-4 flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <BrandLogo className="h-14 w-14 rounded-xl" />
              <div>
                <h2 className="font-display text-xl font-extrabold text-slate-900">
                  {settings.businessName}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{settings.tagline}</p>
                <p className="text-xs text-slate-600 mt-1">{settings.address}</p>
                <p className="text-xs text-slate-600">Ph: {settings.phone}</p>
                {settings.gstin && (
                  <p className="text-xs font-mono text-slate-700 mt-0.5">GSTIN: {settings.gstin}</p>
                )}
              </div>
            </div>
            <div className="text-right font-mono text-xs tabular-nums shrink-0">
              <div className="font-bold text-slate-900 text-sm">{bill.invoiceNo}</div>
              <div className="text-slate-500 mt-0.5">{formatDateShort(bill.date)}</div>
              <div className="mt-1 font-sans font-semibold text-blue-700">
                {bill.status === 'delivered'
                  ? 'Delivered'
                  : bill.status === 'out_for_delivery'
                  ? 'Out for Delivery'
                  : 'Ready for Pickup'}
              </div>
            </div>
          </div>

          <div className="text-sm flex justify-between gap-4">
            <div>
              <div className="text-xs text-slate-400">Bill To</div>
              <div className="font-bold text-slate-900">{bill.partyName}</div>
              <div className="text-xs text-slate-600">
                {bill.partyPhone} {bill.route ? `· ${bill.route}` : ''}
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-slate-400">Dispatch</div>
              <div className="text-xs font-semibold text-slate-800">{bill.vehicleNo || '—'}</div>
              <div className="text-xs text-slate-500">{bill.paymentMode}</div>
            </div>
          </div>

          <table className="w-full text-xs">
            <thead>
              <tr className="border-y border-slate-200 text-slate-500">
                <th className="py-2 text-left font-semibold">Item</th>
                <th className="py-2 text-right font-semibold">Qty</th>
                <th className="py-2 text-right font-semibold">Rate</th>
                <th className="py-2 text-right font-semibold">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {bill.items.map((item) => (
                <tr key={item.productId}>
                  <td className="py-2.5 pr-2 font-sans font-medium text-slate-900">
                    {item.productName}
                    {item.freeCases > 0 && (
                      <div className="text-[11px] text-emerald-700">+{item.freeCases} free scheme</div>
                    )}
                  </td>
                  <td className="py-2.5 text-right">{item.qtyCases} cs</td>
                  <td className="py-2.5 text-right">{formatINR(item.rate)}</td>
                  <td className="py-2.5 text-right font-semibold">{formatINR(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="border-t border-slate-200 pt-3 space-y-1.5 text-xs font-mono tabular-nums">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span>{formatINR(bill.subtotal)}</span>
            </div>
            {bill.discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-{formatINR(bill.discount)}</span>
              </div>
            )}
            {bill.gstAmount > 0 && (
              <div className="flex justify-between text-slate-600">
                <span>GST ({bill.gstPercent}%)</span>
                <span>{formatINR(bill.gstAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Grand Total</span>
              <span>{formatINR(bill.grandTotal)}</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Paid ({bill.paymentMode})</span>
              <span>{formatINR(bill.paidAmount)}</span>
            </div>
            <div className={`flex justify-between font-semibold ${balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
              <span>Balance Due</span>
              <span>{formatINR(balance)}</span>
            </div>
          </div>

          {bill.notes && (
            <div className="text-xs text-slate-500 pt-2 border-t border-slate-100">
              Note: {bill.notes}
            </div>
          )}

          <div className="pt-4 text-center text-[11px] text-slate-400">
            Thank you for your business with {settings.businessName}.
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex gap-2.5 no-print pb-safe">
          <button
            type="button"
            onClick={handleCopyShare}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-800 hover:bg-slate-100"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-700" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copied' : 'Copy for WhatsApp'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex-1 min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Printer className="h-4 w-4" />
            <span>Print Bill</span>
          </button>
        </div>
      </div>
    </div>
  );
};
