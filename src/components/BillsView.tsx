import React, { useState } from 'react';
import {
  Plus,
  Search,
  Truck,
  CheckCircle2,
  IndianRupee,
  Printer,
  UserPlus,
} from 'lucide-react';
import type { Bill, BillStatus, Party } from '../types';
import { formatDateTime, formatINR, formatNumber } from '../utils/inventory';

interface BillsViewProps {
  bills: Bill[];
  parties: Party[];
  onNewBill: () => void;
  onOpenBill: (bill: Bill) => void;
  onAdvanceBillStatus: (billId: string) => void;
  onRecordPayment: (billId: string, amount: number) => void;
  onAddParty: (party: Omit<Party, 'id' | 'balanceDue' | 'totalBusiness'>) => void;
}

type BillsTab = 'all' | BillStatus | 'parties';

export const BillsView: React.FC<BillsViewProps> = ({
  bills,
  parties,
  onNewBill,
  onOpenBill,
  onAdvanceBillStatus,
  onRecordPayment,
  onAddParty,
}) => {
  const [tab, setTab] = useState<BillsTab>('all');
  const [search, setSearch] = useState('');
  const [paymentModalBill, setPaymentModalBill] = useState<Bill | null>(null);
  const [paymentAmount, setPaymentAmount] = useState('');
  const [showAddParty, setShowAddParty] = useState(false);
  const [newParty, setNewParty] = useState({ name: '', phone: '', route: '', address: '', gstin: '' });

  const q = search.trim().toLowerCase();

  const filteredBills = bills.filter((b) => {
    if (tab !== 'all' && tab !== 'parties' && b.status !== tab) return false;
    if (q) {
      return `${b.invoiceNo} ${b.partyName} ${b.route} ${b.vehicleNo}`.toLowerCase().includes(q);
    }
    return true;
  });

  const filteredParties = parties.filter((p) => {
    if (!q) return true;
    return `${p.name} ${p.phone} ${p.route} ${p.address}`.toLowerCase().includes(q);
  });

  const totalSales = bills.reduce((s, b) => s + b.grandTotal, 0);
  const totalCollected = bills.reduce((s, b) => s + b.paidAmount, 0);
  const totalDue = bills.reduce((s, b) => s + Math.max(0, b.grandTotal - b.paidAmount), 0);

  const pickupCount = bills.filter((b) => b.status === 'pickup').length;
  const deliveryCount = bills.filter((b) => b.status === 'out_for_delivery').length;
  const deliveredCount = bills.filter((b) => b.status === 'delivered').length;

  const submitPayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalBill) return;
    const amt = Number(paymentAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    onRecordPayment(paymentModalBill.id, amt);
    setPaymentModalBill(null);
    setPaymentAmount('');
  };

  const submitParty = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newParty.name.trim()) return;
    onAddParty({
      name: newParty.name.trim(),
      phone: newParty.phone.trim(),
      route: newParty.route.trim(),
      address: newParty.address.trim(),
      gstin: newParty.gstin.trim(),
    });
    setNewParty({ name: '', phone: '', route: '', address: '', gstin: '' });
    setShowAddParty(false);
  };

  return (
    <div className="space-y-4 pb-8">
      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Total Billed</div>
          <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
            {formatINR(totalSales)}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-emerald-700">Collected</div>
          <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-slate-900 tabular-nums">
            {formatINR(totalCollected)}
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-amber-700">Balance Due</div>
          <div className="mt-1 font-mono text-lg sm:text-xl font-semibold text-amber-800 tabular-nums">
            {formatINR(totalDue)}
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tab === 'parties' ? 'Search shop name, phone, route...' : 'Search invoice, party, vehicle...'}
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>
          {tab === 'parties' ? (
            <button
              type="button"
              onClick={() => setShowAddParty((v) => !v)}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 transition whitespace-nowrap shrink-0"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Party</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onNewBill}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 transition whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Create Bill</span>
            </button>
          )}
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
          {[
            { id: 'all' as const, label: `All (${bills.length})` },
            { id: 'pickup' as const, label: `Pickup (${pickupCount})` },
            { id: 'out_for_delivery' as const, label: `Out for Delivery (${deliveryCount})` },
            { id: 'delivered' as const, label: `Delivered (${deliveredCount})` },
            { id: 'parties' as const, label: `Parties (${parties.length})` },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add Party Form */}
      {tab === 'parties' && showAddParty && (
        <form onSubmit={submitParty} className="rounded-2xl bg-white border border-blue-200 p-4 space-y-3">
          <div className="font-display text-sm font-bold text-slate-900">New Shop / Party</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              type="text"
              placeholder="Shop / Party Name *"
              value={newParty.name}
              onChange={(e) => setNewParty({ ...newParty, name: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
            />
            <input
              type="tel"
              placeholder="Mobile Number"
              value={newParty.phone}
              onChange={(e) => setNewParty({ ...newParty, phone: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Delivery Route (e.g. Station Road)"
              value={newParty.route}
              onChange={(e) => setNewParty({ ...newParty, route: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
            />
            <input
              type="text"
              placeholder="Shop Address"
              value={newParty.address}
              onChange={(e) => setNewParty({ ...newParty, address: e.target.value })}
              className="min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddParty(false)}
              className="min-h-[40px] rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[40px] rounded-xl bg-blue-700 px-4 text-xs font-semibold text-white hover:bg-blue-800"
            >
              Save Party
            </button>
          </div>
        </form>
      )}

      {/* Parties Ledger */}
      {tab === 'parties' ? (
        <div className="rounded-2xl bg-white border border-slate-200 divide-y divide-slate-100">
          {filteredParties.map((party) => {
            const partyBills = bills.filter((b) => b.partyId === party.id || b.partyName === party.name);
            const partyDue = partyBills.reduce((s, b) => s + Math.max(0, b.grandTotal - b.paidAmount), 0);
            const partyBiz = partyBills.reduce((s, b) => s + b.grandTotal, 0);
            return (
              <div key={party.id} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-900 truncate">{party.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    {party.phone || 'No phone'}
                    {party.route ? ` · ${party.route}` : ''}
                    {party.address ? ` · ${party.address}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-5 shrink-0 font-mono text-xs tabular-nums">
                  <div className="text-left sm:text-right">
                    <div className="font-sans text-[11px] text-slate-400">Total Bills</div>
                    <div className="font-semibold text-slate-800">{formatINR(partyBiz || party.totalBusiness)}</div>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="font-sans text-[11px] text-slate-400">Balance Due</div>
                    <div className={`font-semibold ${partyDue > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {partyDue > 0 ? formatINR(partyDue) : 'Settled'}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : filteredBills.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 py-12 text-center text-sm text-slate-500">
          No bills found for this filter.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredBills.map((bill) => {
            const totalCases = bill.items.reduce((s, i) => s + i.qtyCases, 0);
            const balance = Math.max(0, bill.grandTotal - bill.paidAmount);
            return (
              <div
                key={bill.id}
                className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => onOpenBill(bill)}
                    className="text-left min-w-0 flex-1"
                  >
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="font-display text-sm font-bold text-slate-900">
                        {bill.partyName}
                      </span>
                      <span className="font-mono text-xs text-slate-500">{bill.invoiceNo}</span>
                    </div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {formatDateTime(bill.date)} · {formatNumber(totalCases)} cases
                      {bill.route ? ` · ${bill.route}` : ''}
                      {bill.vehicleNo ? ` · ${bill.vehicleNo}` : ''}
                    </div>
                  </button>

                  <div className="text-right shrink-0 font-mono tabular-nums">
                    <div className="text-base font-semibold text-slate-900">
                      {formatINR(bill.grandTotal)}
                    </div>
                    <div className={`text-xs font-semibold ${balance > 0 ? 'text-amber-700' : 'text-emerald-700'}`}>
                      {balance > 0 ? `Due ${formatINR(balance)}` : `Paid (${bill.paymentMode})`}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-slate-100">
                  <span
                    className={`text-xs font-semibold ${
                      bill.status === 'delivered'
                        ? 'text-emerald-700'
                        : bill.status === 'out_for_delivery'
                        ? 'text-blue-700'
                        : 'text-amber-800'
                    }`}
                  >
                    {bill.status === 'delivered'
                      ? 'Delivered (Distributed)'
                      : bill.status === 'out_for_delivery'
                      ? 'Out for Delivery'
                      : 'Ready for Pickup'}
                  </span>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onOpenBill(bill)}
                      className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition whitespace-nowrap"
                    >
                      <Printer className="h-3.5 w-3.5" />
                      <span>Invoice</span>
                    </button>

                    {balance > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          setPaymentModalBill(bill);
                          setPaymentAmount(String(balance));
                        }}
                        className="min-h-[38px] inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition whitespace-nowrap"
                      >
                        <IndianRupee className="h-3.5 w-3.5" />
                        <span>Collect</span>
                      </button>
                    )}

                    {bill.status !== 'delivered' && (
                      <button
                        type="button"
                        onClick={() => onAdvanceBillStatus(bill.id)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white hover:bg-slate-800 transition whitespace-nowrap"
                      >
                        {bill.status === 'pickup' ? (
                          <>
                            <Truck className="h-3.5 w-3.5" />
                            <span>Dispatch</span>
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Delivered</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Payment In Modal */}
      {paymentModalBill && (
        <div className="fixed inset-0 z-[70] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4">
          <form
            onSubmit={submitPayment}
            className="w-full max-w-sm rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-sheet-in space-y-4"
          >
            <div>
              <h3 className="font-display text-lg font-bold text-slate-900">Record Payment In</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {paymentModalBill.invoiceNo} · {paymentModalBill.partyName}
              </p>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                Amount Received (INR)
              </label>
              <input
                type="number"
                inputMode="decimal"
                required
                min="1"
                max={paymentModalBill.grandTotal - paymentModalBill.paidAmount}
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full min-h-[46px] rounded-xl border border-slate-300 px-3.5 font-mono text-base font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setPaymentModalBill(null)}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-emerald-700 text-sm font-semibold text-white hover:bg-emerald-800"
              >
                Save Payment
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
