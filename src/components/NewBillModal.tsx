import React, { useMemo, useState } from 'react';
import { X, Plus, Trash2, Search } from 'lucide-react';
import type { Bill, BillItem, BillStatus, Party, Product } from '../types';
import { formatINR, getRemainingCases } from '../utils/inventory';

interface NewBillModalProps {
  products: Product[];
  parties: Party[];
  invoicePrefix: string;
  nextSequence: number;
  defaultGstPercent: number;
  onClose: () => void;
  onCreateBill: (bill: Bill) => void;
}

export const NewBillModal: React.FC<NewBillModalProps> = ({
  products,
  parties,
  invoicePrefix,
  nextSequence,
  defaultGstPercent,
  onClose,
  onCreateBill,
}) => {
  const [selectedPartyId, setSelectedPartyId] = useState(parties[0]?.id ?? 'custom');
  const [customPartyName, setCustomPartyName] = useState('');
  const [customPhone, setCustomPhone] = useState('');
  const [customRoute, setCustomRoute] = useState('');
  const [status, setStatus] = useState<BillStatus>('pickup');
  const [paymentMode, setPaymentMode] = useState<'Cash' | 'UPI' | 'Credit' | 'Bank'>('Credit');
  const [vehicleNo, setVehicleNo] = useState('Counter Pickup');
  const [discount, setDiscount] = useState('0');
  const [gstPercent, setGstPercent] = useState(String(defaultGstPercent));
  const [paidAmount, setPaidAmount] = useState('0');
  const [notes, setNotes] = useState('');
  const [itemSearch, setItemSearch] = useState('');
  const [items, setItems] = useState<BillItem[]>([]);

  const invoiceNo = `${invoicePrefix}-${nextSequence}`;

  const matchingProducts = useMemo(() => {
    const q = itemSearch.trim().toLowerCase();
    return products
      .filter((p) => p.category !== 'Misc / Charges')
      .filter((p) => (!q ? true : p.name.toLowerCase().includes(q)))
      .slice(0, 8);
  }, [products, itemSearch]);

  const addProduct = (p: Product) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.productId === p.id);
      if (idx >= 0) {
        const next = [...prev];
        const qty = next[idx].qtyCases + 1;
        next[idx] = { ...next[idx], qtyCases: qty, lineTotal: qty * next[idx].rate };
        return next;
      }
      return [
        ...prev,
        {
          productId: p.id,
          productName: p.name,
          conversion: p.conversion,
          qtyCases: 1,
          freeCases: 0,
          rate: p.salePrice,
          purchasePrice: p.purchasePrice,
          lineTotal: p.salePrice,
        },
      ];
    });
    setItemSearch('');
  };

  const updateItem = (idx: number, patch: Partial<BillItem>) => {
    setItems((prev) => {
      const next = [...prev];
      const merged = { ...next[idx], ...patch };
      merged.lineTotal = Math.max(0, merged.qtyCases) * Math.max(0, merged.rate);
      next[idx] = merged;
      return next;
    });
  };

  const removeItem = (idx: number) => {
    setItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = items.reduce((s, i) => s + i.lineTotal, 0);
  const discNum = Math.max(0, Number(discount) || 0);
  const gstNum = Math.max(0, Number(gstPercent) || 0);
  const taxable = Math.max(0, subtotal - discNum);
  const gstAmount = Number(((taxable * gstNum) / 100).toFixed(2));
  const grandTotal = Number((taxable + gstAmount).toFixed(2));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (items.length === 0) return;

    const party = parties.find((p) => p.id === selectedPartyId);
    const partyName = selectedPartyId === 'custom' ? customPartyName.trim() : party?.name ?? '';
    if (!partyName) return;

    const paid = paymentMode === 'Credit' ? Math.min(grandTotal, Math.max(0, Number(paidAmount) || 0)) : grandTotal;

    const bill: Bill = {
      id: `bill-${Date.now()}`,
      invoiceNo,
      date: new Date().toISOString(),
      partyId: party?.id ?? 'custom',
      partyName,
      partyPhone: party?.phone ?? customPhone.trim(),
      route: party?.route ?? customRoute.trim(),
      items,
      subtotal,
      discount: discNum,
      gstPercent: gstNum,
      gstAmount,
      grandTotal,
      paidAmount: paid,
      paymentMode,
      status,
      vehicleNo: vehicleNo.trim() || (status === 'pickup' ? 'Counter Pickup' : ''),
      notes: notes.trim(),
    };
    onCreateBill(bill);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 no-print">
      <div className="w-full max-w-2xl max-h-[94vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 animate-sheet-in overflow-hidden">
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">New Wholesale Bill</h2>
            <div className="font-mono text-xs text-slate-500 mt-0.5">{invoiceNo}</div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form id="new-bill-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {/* Party Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
              Shop / Party
              <select
                value={selectedPartyId}
                onChange={(e) => setSelectedPartyId(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {parties.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} {p.route ? `(${p.route})` : ''}
                  </option>
                ))}
                <option value="custom">+ Walk-in / New Party</option>
              </select>
            </label>

            {selectedPartyId === 'custom' && (
              <>
                <input
                  required
                  type="text"
                  placeholder="Party / Shop Name *"
                  value={customPartyName}
                  onChange={(e) => setCustomPartyName(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  type="tel"
                  placeholder="Mobile Number"
                  value={customPhone}
                  onChange={(e) => setCustomPhone(e.target.value)}
                  className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                />
                <input
                  type="text"
                  placeholder="Route / Area"
                  value={customRoute}
                  onChange={(e) => setCustomRoute(e.target.value)}
                  className="sm:col-span-2 min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm"
                />
              </>
            )}
          </div>

          {/* Add Products */}
          <div className="space-y-2">
            <div className="text-xs font-bold text-slate-900">Add Cool Drinks & Items</div>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
              <input
                type="search"
                value={itemSearch}
                onChange={(e) => setItemSearch(e.target.value)}
                placeholder="Search drink name to add..."
                className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm focus:bg-white focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-40 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50 p-2">
              {matchingProducts.map((p) => {
                const added = items.find((i) => i.productId === p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => addProduct(p)}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left transition ${
                      added
                        ? 'bg-blue-50 border-blue-300'
                        : 'bg-white border-slate-200 hover:border-blue-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{p.name}</div>
                      <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                        {formatINR(p.salePrice)} · {getRemainingCases(p)} rem
                      </div>
                    </div>
                    <span className="flex h-8 min-w-[32px] px-1.5 shrink-0 items-center justify-center gap-0.5 rounded-lg bg-blue-700 text-white text-xs font-bold font-mono tabular-nums">
                      {added ? `+${added.qtyCases}` : <Plus className="h-4 w-4" />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Added Line Items */}
          {items.length > 0 && (
            <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
              {items.map((item, idx) => (
                <div key={item.productId} className="p-3 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="text-sm font-semibold text-slate-900 leading-tight">
                      {item.productName}
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(idx)}
                      aria-label="Remove item"
                      className="text-slate-400 hover:text-rose-600 p-1"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="grid grid-cols-4 gap-2 items-end">
                    <label className="text-[11px] text-slate-500">
                      Cases
                      <input
                        type="number"
                        min="1"
                        inputMode="numeric"
                        value={item.qtyCases}
                        onChange={(e) => updateItem(idx, { qtyCases: Number(e.target.value) })}
                        className="mt-0.5 w-full min-h-[36px] rounded-lg border border-slate-300 px-2 font-mono text-xs font-semibold tabular-nums"
                      />
                    </label>
                    <label className="text-[11px] text-slate-500">
                      Free
                      <input
                        type="number"
                        min="0"
                        inputMode="numeric"
                        value={item.freeCases}
                        onChange={(e) => updateItem(idx, { freeCases: Number(e.target.value) })}
                        className="mt-0.5 w-full min-h-[36px] rounded-lg border border-slate-300 px-2 font-mono text-xs tabular-nums"
                      />
                    </label>
                    <label className="text-[11px] text-slate-500">
                      Rate (₹)
                      <input
                        type="number"
                        min="0"
                        step="any"
                        inputMode="decimal"
                        value={item.rate}
                        onChange={(e) => updateItem(idx, { rate: Number(e.target.value) })}
                        className="mt-0.5 w-full min-h-[36px] rounded-lg border border-slate-300 px-2 font-mono text-xs font-semibold tabular-nums"
                      />
                    </label>
                    <div className="text-right pb-2 font-mono text-xs font-bold text-slate-900 tabular-nums">
                      {formatINR(item.lineTotal)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Dispatch Status & Payment */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-2 border-t border-slate-100">
            <label className="text-xs font-semibold text-slate-600">
              Dispatch Status
              <select
                value={status}
                onChange={(e) => {
                  const st = e.target.value as BillStatus;
                  setStatus(st);
                  if (st === 'pickup') setVehicleNo('Counter Pickup');
                  else if (vehicleNo === 'Counter Pickup') setVehicleNo('AP 09 TE 4421');
                }}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-900"
              >
                <option value="pickup">Ready for Pickup</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="delivered">Delivered (Sold)</option>
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Vehicle / Counter
              <input
                type="text"
                value={vehicleNo}
                onChange={(e) => setVehicleNo(e.target.value)}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-xs text-slate-900"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600 col-span-2 sm:col-span-1">
              Payment Mode
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as 'Cash' | 'UPI' | 'Credit' | 'Bank')}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-900"
              >
                <option value="Credit">Credit (Khata)</option>
                <option value="Cash">Cash Paid</option>
                <option value="UPI">UPI Paid</option>
                <option value="Bank">Bank Transfer</option>
              </select>
            </label>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="text-xs font-semibold text-slate-600">
              Discount (₹)
              <input
                type="number"
                min="0"
                step="any"
                value={discount}
                onChange={(e) => setDiscount(e.target.value)}
                className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 px-3 font-mono text-xs tabular-nums"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              GST (%)
              <select
                value={gstPercent}
                onChange={(e) => setGstPercent(e.target.value)}
                className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 bg-white px-2.5 font-mono text-xs"
              >
                <option value="0">0% (No GST)</option>
                <option value="5">5%</option>
                <option value="12">12%</option>
                <option value="18">18%</option>
                <option value="28">28%</option>
              </select>
            </label>
            {paymentMode === 'Credit' ? (
              <label className="text-xs font-semibold text-slate-600">
                Advance Paid
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={paidAmount}
                  onChange={(e) => setPaidAmount(e.target.value)}
                  className="mt-1 w-full min-h-[40px] rounded-xl border border-slate-200 px-3 font-mono text-xs tabular-nums"
                />
              </label>
            ) : (
              <div className="flex flex-col justify-end pb-2 text-xs text-emerald-700 font-semibold">
                Full paid
              </div>
            )}
          </div>

          <input
            type="text"
            placeholder="Notes (optional)"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full min-h-[40px] rounded-xl border border-slate-200 px-3 text-sm"
          />
        </form>

        {/* Pinned Total & Save */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-4 pb-safe">
          <div>
            <div className="text-xs text-slate-500">Grand Total ({items.reduce((s, i) => s + i.qtyCases, 0)} cs)</div>
            <div className="font-mono text-xl font-bold text-slate-900 tabular-nums">
              {formatINR(grandTotal)}
            </div>
          </div>
          <button
            type="submit"
            form="new-bill-form"
            disabled={items.length === 0}
            className="min-h-[46px] rounded-xl bg-blue-700 px-6 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-40 disabled:cursor-not-allowed transition whitespace-nowrap"
          >
            Save Bill
          </button>
        </div>
      </div>
    </div>
  );
};
