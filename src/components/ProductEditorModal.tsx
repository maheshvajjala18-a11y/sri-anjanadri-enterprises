import React, { useState } from 'react';
import { X, Trash2, ArrowRight, PackagePlus, Truck, CheckCircle2, Lock, Plus } from 'lucide-react';
import type { Product, ProductCategory } from '../types';
import {
  formatINR,
  getDaysUntilExpiry,
  getMarginPercent,
  getProfitPerCase,
  getRemainingCases,
} from '../utils/inventory';

interface ProductEditorModalProps {
  product: Product | null; // null means Add New Product
  canEditCosts: boolean;
  onRequestUnlock: () => void;
  onClose: () => void;
  onSave: (product: Product, isNew: boolean) => void;
  onDelete: (id: string) => void;
  onQuickMove: (
    id: string,
    action: 'receive' | 'pickup' | 'dispatch' | 'deliver',
    qty: number
  ) => void;
}

const CATEGORIES: ProductCategory[] = [
  'Carbonated Drinks',
  'Juices & Tetra',
  'Packaged Water',
  'Energy Drinks',
  'Dairy & Milk',
  'Snacks & Chips',
  'Free / Scheme',
  'Misc / Charges',
];

export const ProductEditorModal: React.FC<ProductEditorModalProps> = ({
  product,
  canEditCosts,
  onRequestUnlock,
  onClose,
  onSave,
  onDelete,
  onQuickMove,
}) => {
  const isNew = !product;
  const [form, setForm] = useState<Product>(
    product ?? {
      id: `sku-${Date.now()}`,
      name: '',
      category: 'Carbonated Drinks',
      conversion: 24,
      mrp: 20,
      salePrice: 480,
      purchasePrice: 440,
      availableCases: 0,
      readyForPickup: 0,
      outForDelivery: 0,
      distributed: 0,
      reorderLevel: 10,
      batchCode: '',
      expiryDate: '',
      supplier: '',
      notes: '',
      updatedAt: new Date().toISOString(),
    }
  );
  const [moveQty, setMoveQty] = useState('5');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const rem = getRemainingCases(form);
  const profit = getProfitPerCase(form);
  const margin = getMarginPercent(form);
  const daysLeft = getDaysUntilExpiry(form.expiryDate);
  const perUnitCost = form.conversion > 0 ? form.purchasePrice / form.conversion : 0;
  const perUnitSale = form.conversion > 0 ? form.salePrice / form.conversion : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const avail = Math.max(0, Number(form.availableCases) || 0);
    const pickup = Math.min(avail, Math.max(0, Number(form.readyForPickup) || 0));
    const deliv = Math.min(avail - pickup, Math.max(0, Number(form.outForDelivery) || 0));
    onSave(
      {
        ...form,
        name: form.name.trim(),
        conversion: Math.max(0, Number(form.conversion) || 0),
        mrp: Math.max(0, Number(form.mrp) || 0),
        salePrice: Math.max(0, Number(form.salePrice) || 0),
        purchasePrice: Math.max(0, Number(form.purchasePrice) || 0),
        availableCases: avail,
        readyForPickup: pickup,
        outForDelivery: deliv,
        distributed: Math.max(0, Number(form.distributed) || 0),
        reorderLevel: Math.max(0, Number(form.reorderLevel) || 0),
        updatedAt: new Date().toISOString(),
      },
      isNew
    );
    onClose();
  };

  const applyQuickMove = (action: 'receive' | 'pickup' | 'dispatch' | 'deliver') => {
    const qty = Math.max(1, Math.floor(Number(moveQty) || 0));
    if (!product) return;
    onQuickMove(product.id, action, qty);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 no-print">
      <div className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl border border-slate-200 animate-sheet-in overflow-hidden">
        {/* Grab handle on mobile */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center">
          <div className="h-1.5 w-10 rounded-full bg-slate-300" />
        </div>

        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-3.5 border-b border-slate-200">
          <div className="min-w-0">
            <h2 className="font-display text-lg font-bold text-slate-900 truncate">
              {isNew ? 'Add New Product' : form.name}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isNew ? 'Add a new drink or snack SKU to your catalog' : `${form.category} · Update stock, prices & expiry`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close editor"
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form id="product-editor-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {/* Quick Stock Movement Panel (for existing items) */}
          {!isNew && product && (
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-xs font-semibold text-slate-700">Quick Stock Movement</div>
                <label className="inline-flex items-center gap-2 text-xs text-slate-600">
                  Cases:
                  <input
                    type="number"
                    min="1"
                    inputMode="numeric"
                    value={moveQty}
                    onChange={(e) => setMoveQty(e.target.value)}
                    className="w-16 min-h-[34px] rounded-lg border border-slate-300 bg-white px-2 text-center font-mono font-semibold text-slate-900 tabular-nums"
                  />
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => applyQuickMove('receive')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-2.5 text-xs font-semibold text-white hover:bg-emerald-800 transition whitespace-nowrap"
                >
                  <PackagePlus className="h-3.5 w-3.5" />
                  <span>+ Receive</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickMove('pickup')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-2.5 text-xs font-semibold text-white hover:bg-amber-700 transition whitespace-nowrap"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  <span>To Pickup</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickMove('dispatch')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-2.5 text-xs font-semibold text-white hover:bg-blue-800 transition whitespace-nowrap"
                >
                  <Truck className="h-3.5 w-3.5" />
                  <span>Dispatch</span>
                </button>
                <button
                  type="button"
                  onClick={() => applyQuickMove('deliver')}
                  className="min-h-[40px] inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-900 px-2.5 text-xs font-semibold text-white hover:bg-slate-800 transition whitespace-nowrap"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Delivered</span>
                </button>
              </div>
            </div>
          )}

          {/* Core Identity */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
              Item Name *
              <div className="mt-1 flex items-center gap-2">
                <input
                  required
                  type="text"
                  placeholder="Enter product name (e.g. Pepsi 500ML)"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="flex-1 min-h-[44px] rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
                />
                {isNew && (
                  <button
                    type="submit"
                    aria-label="Add product"
                    title="Click + to add this product"
                    className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl bg-blue-700 text-white hover:bg-blue-800 active:scale-95 transition shrink-0"
                  >
                    <Plus className="h-5 w-5" />
                  </button>
                )}
              </div>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Category
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value as ProductCategory })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Supplier / Company
              <input
                type="text"
                value={form.supplier}
                onChange={(e) => setForm({ ...form, supplier: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>

          {/* Pricing Section (PIN-aware) */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-900">Cost, MRP & Wholesale Rate</div>
              {!canEditCosts && (
                <button
                  type="button"
                  onClick={onRequestUnlock}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:text-amber-900"
                >
                  <Lock className="h-3.5 w-3.5" />
                  <span>Unlock to edit</span>
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="text-xs font-semibold text-slate-600">
                Conv (pcs/cs)
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.conversion}
                  onChange={(e) => setForm({ ...form, conversion: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                MRP / Unit (₹)
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  disabled={!canEditCosts}
                  value={form.mrp}
                  onChange={(e) => setForm({ ...form, mrp: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums disabled:bg-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Purchase Cost (₹)
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  disabled={!canEditCosts}
                  value={form.purchasePrice}
                  onChange={(e) => setForm({ ...form, purchasePrice: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums disabled:bg-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Sale Price (₹)
                <input
                  type="number"
                  min="0"
                  step="any"
                  inputMode="decimal"
                  disabled={!canEditCosts}
                  value={form.salePrice}
                  onChange={(e) => setForm({ ...form, salePrice: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-blue-300 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums disabled:bg-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-600">
              <span>
                Profit/cs:{' '}
                <strong className={profit < 0 ? 'text-rose-700' : 'text-emerald-700'}>
                  {formatINR(profit, true)} ({margin}%)
                </strong>
              </span>
              {form.conversion > 0 && (
                <span>
                  Per pc: Cost {formatINR(perUnitCost, true)} · Sale {formatINR(perUnitSale, true)}
                </span>
              )}
            </div>
          </div>

          {/* Exact Stock Quantities */}
          <div className="space-y-2.5 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <div className="text-xs font-bold text-slate-900">Stock & Dispatch Quantities (Cases)</div>
              <div className="text-xs font-mono tabular-nums text-emerald-700 font-semibold">
                Remaining: {rem} cs
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <label className="text-xs font-semibold text-slate-600">
                Available
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.availableCases}
                  onChange={(e) => setForm({ ...form, availableCases: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-amber-700">
                Pickup Ready
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.readyForPickup}
                  onChange={(e) => setForm({ ...form, readyForPickup: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-amber-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-amber-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-blue-700">
                Out Delivery
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.outForDelivery}
                  onChange={(e) => setForm({ ...form, outForDelivery: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-blue-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Distributed
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.distributed}
                  onChange={(e) => setForm({ ...form, distributed: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Reorder At
                <input
                  type="number"
                  min="0"
                  inputMode="numeric"
                  value={form.reorderLevel}
                  onChange={(e) => setForm({ ...form, reorderLevel: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>
          </div>

          {/* Batch & Expiry */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-2 border-t border-slate-100">
            <label className="text-xs font-semibold text-slate-600">
              Batch Code
              <input
                type="text"
                value={form.batchCode}
                onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
                placeholder="e.g. PEP-DC412"
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600">
              Expiry Date{' '}
              {daysLeft !== null && (
                <span className={daysLeft < 0 ? 'text-rose-700' : daysLeft <= 30 ? 'text-amber-700' : 'text-emerald-700'}>
                  ({daysLeft < 0 ? `${Math.abs(daysLeft)}d expired` : `${daysLeft}d left`})
                </span>
              )}
              <input
                type="date"
                value={form.expiryDate}
                onChange={(e) => setForm({ ...form, expiryDate: e.target.value })}
                className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
            <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
              Notes
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Scheme offer, godown rack, or damage notes..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </label>
          </div>
        </form>

        {/* Pinned Footer */}
        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between gap-3 pb-safe">
          {!isNew && product ? (
            confirmDelete ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onDelete(product.id);
                    onClose();
                  }}
                  className="min-h-[42px] rounded-xl bg-rose-700 px-3 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Confirm Delete
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[42px] inline-flex items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition"
              >
                <Trash2 className="h-4 w-4" />
                <span>Delete</span>
              </button>
            )
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-100"
            >
              Cancel
            </button>
            <button
              type="submit"
              form="product-editor-form"
              className="min-h-[44px] rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 transition"
            >
              {isNew ? 'Add Product' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
