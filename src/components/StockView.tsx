import React, { useMemo, useState } from 'react';
import {
  Search,
  Plus,
  Edit3,
  Check,
  X,
  ArrowUpDown,
  Lock,
} from 'lucide-react';
import type { Product, ProductCategory, StockFilter } from '../types';
import {
  formatDateShort,
  formatINR,
  formatNumber,
  getDaysUntilExpiry,
  getExpiryStatus,
  getMarginPercent,
  getPriceAlertLabel,
  getProfitPerCase,
  getRemainingCases,
  hasPriceAlert,
} from '../utils/inventory';

interface StockViewProps {
  products: Product[];
  filter: StockFilter;
  onChangeFilter: (f: StockFilter) => void;
  inlineEdit: boolean;
  onToggleInlineEdit: () => void;
  expiryAlertDays: number;
  canEditCosts: boolean;
  onRequestUnlock: () => void;
  onSelectProduct: (p: Product) => void;
  onAddProduct: () => void;
  onQuickAddCase: (p: Product) => void;
  onQuickCreateProduct: (name: string) => void;
  onQuickPriceSave: (id: string, updates: Partial<Pick<Product, 'mrp' | 'salePrice' | 'purchasePrice'>>) => void;
}

type SortKey = 'name' | 'available_desc' | 'remaining_desc' | 'expiry_asc' | 'sold_desc' | 'margin_asc' | 'price_desc';

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Carbonated Drinks',
  'Juices & Tetra',
  'Packaged Water',
  'Energy Drinks',
  'Dairy & Milk',
  'Snacks & Chips',
  'Free / Scheme',
  'Misc / Charges',
];

const FILTER_TABS: { id: StockFilter; label: string }[] = [
  { id: 'all', label: 'All Items' },
  { id: 'remaining', label: 'Remaining' },
  { id: 'pickup', label: 'Pickup' },
  { id: 'delivery', label: 'In Delivery' },
  { id: 'expiring', label: 'Expiring Soon' },
  { id: 'top', label: 'Top Selling' },
  { id: 'low_demand', label: 'No Demand' },
  { id: 'price_alert', label: 'Price Alerts' },
  { id: 'low_stock', label: 'Low Stock' },
];

export const StockView: React.FC<StockViewProps> = ({
  products,
  filter,
  onChangeFilter,
  inlineEdit,
  onToggleInlineEdit,
  expiryAlertDays,
  canEditCosts,
  onRequestUnlock,
  onSelectProduct,
  onAddProduct,
  onQuickAddCase,
  onQuickCreateProduct,
  onQuickPriceSave,
}) => {
  const [search, setSearch] = useState('');
  const [newItemName, setNewItemName] = useState('');
  const [category, setCategory] = useState<'All' | ProductCategory>('All');
  const [sortBy, setSortBy] = useState<SortKey>('name');
  const [draftPrices, setDraftPrices] = useState<Record<string, { mrp: string; sale: string; purchase: string }>>({});

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newItemName.trim();
    if (!trimmed) {
      onAddProduct();
      return;
    }
    onQuickCreateProduct(trimmed);
    setNewItemName('');
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = products.filter((p) => {
      if (category !== 'All' && p.category !== category) return false;
      if (q) {
        const hay = `${p.name} ${p.category} ${p.supplier} ${p.batchCode}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      switch (filter) {
        case 'remaining':
          return getRemainingCases(p) > 0;
        case 'pickup':
          return p.readyForPickup > 0;
        case 'delivery':
          return p.outForDelivery > 0;
        case 'expiring': {
          const st = getExpiryStatus(p.expiryDate, expiryAlertDays);
          return (st === 'expired' || st === 'soon') && p.availableCases > 0;
        }
        case 'top':
          return p.distributed >= 45 && p.category !== 'Free / Scheme' && p.category !== 'Misc / Charges';
        case 'low_demand':
          return p.distributed <= 4 && p.category !== 'Free / Scheme' && p.category !== 'Misc / Charges';
        case 'price_alert':
          return hasPriceAlert(p);
        case 'low_stock':
          return p.category !== 'Misc / Charges' && p.availableCases <= p.reorderLevel;
        default:
          return true;
      }
    });

    list = [...list].sort((a, b) => {
      switch (sortBy) {
        case 'available_desc':
          return b.availableCases - a.availableCases;
        case 'remaining_desc':
          return getRemainingCases(b) - getRemainingCases(a);
        case 'expiry_asc': {
          const da = getDaysUntilExpiry(a.expiryDate) ?? 99999;
          const db = getDaysUntilExpiry(b.expiryDate) ?? 99999;
          return da - db;
        }
        case 'sold_desc':
          return b.distributed - a.distributed;
        case 'margin_asc':
          return getMarginPercent(a) - getMarginPercent(b);
        case 'price_desc':
          return b.salePrice - a.salePrice;
        default:
          return a.name.localeCompare(b.name);
      }
    });

    return list;
  }, [products, search, category, filter, sortBy, expiryAlertDays]);

  const handleEditStart = () => {
    if (!canEditCosts) {
      onRequestUnlock();
      return;
    }
    onToggleInlineEdit();
    setDraftPrices({});
  };

  const getDraft = (p: Product) =>
    draftPrices[p.id] ?? {
      mrp: String(p.mrp),
      sale: String(p.salePrice),
      purchase: String(p.purchasePrice),
    };

  const updateDraftField = (p: Product, field: 'mrp' | 'sale' | 'purchase', value: string) => {
    setDraftPrices((prev) => ({
      ...prev,
      [p.id]: {
        ...(prev[p.id] ?? {
          mrp: String(p.mrp),
          sale: String(p.salePrice),
          purchase: String(p.purchasePrice),
        }),
        [field]: value,
      },
    }));
  };

  const saveRowDraft = (p: Product) => {
    const d = draftPrices[p.id];
    if (!d) return;
    const mrp = Number(d.mrp);
    const salePrice = Number(d.sale);
    const purchasePrice = Number(d.purchase);
    onQuickPriceSave(p.id, {
      mrp: Number.isFinite(mrp) && mrp >= 0 ? mrp : p.mrp,
      salePrice: Number.isFinite(salePrice) && salePrice >= 0 ? salePrice : p.salePrice,
      purchasePrice: Number.isFinite(purchasePrice) && purchasePrice >= 0 ? purchasePrice : p.purchasePrice,
    });
    setDraftPrices((prev) => {
      const next = { ...prev };
      delete next[p.id];
      return next;
    });
  };

  const totals = useMemo(
    () =>
      filtered.reduce(
        (acc, p) => {
          acc.avail += p.availableCases;
          acc.pickup += p.readyForPickup;
          acc.deliv += p.outForDelivery;
          acc.rem += getRemainingCases(p);
          acc.dist += p.distributed;
          return acc;
        },
        { avail: 0, pickup: 0, deliv: 0, rem: 0, dist: 0 }
      ),
    [filtered]
  );

  return (
    <div className="space-y-4 pb-8">
      {/* Toolbar */}
      <div className="rounded-2xl bg-white border border-slate-200 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400 pointer-events-none" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search drink, batch, supplier..."
              className="w-full min-h-[44px] rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
            />
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleEditStart}
              className={`min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 text-sm font-semibold transition whitespace-nowrap shrink-0 ${
                inlineEdit
                  ? 'bg-emerald-700 text-white hover:bg-emerald-800'
                  : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
              }`}
            >
              {!canEditCosts ? (
                <Lock className="h-4 w-4 text-amber-600" />
              ) : inlineEdit ? (
                <Check className="h-4 w-4" />
              ) : (
                <Edit3 className="h-4 w-4 text-blue-700" />
              )}
              <span>{inlineEdit ? 'Done Editing' : 'Quick Prices'}</span>
            </button>

            <button
              type="button"
              onClick={onAddProduct}
              className="min-h-[44px] inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 transition whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Add Item</span>
            </button>
          </div>
        </div>

        {/* Category + Sort row */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter by category"
            value={category}
            onChange={(e) => setCategory(e.target.value as 'All' | ProductCategory)}
            className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c === 'All' ? 'All Categories' : c}
              </option>
            ))}
          </select>

          <div className="relative inline-flex items-center">
            <ArrowUpDown className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
            <select
              aria-label="Sort products"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortKey)}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs font-semibold text-slate-700 focus:border-blue-600 focus:outline-none"
            >
              <option value="name">Sort: Name (A–Z)</option>
              <option value="sold_desc">Sort: Top Selling</option>
              <option value="expiry_asc">Sort: Expiry Soonest</option>
              <option value="available_desc">Sort: Stock High–Low</option>
              <option value="remaining_desc">Sort: Remaining High–Low</option>
              <option value="margin_asc">Sort: Lowest Margin</option>
              <option value="price_desc">Sort: Rate High–Low</option>
            </select>
          </div>

          <div className="ml-auto text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
            {filtered.length} shown · {formatNumber(totals.avail)} avail · {formatNumber(totals.rem)} rem
          </div>
        </div>

        {/* Scrollable filter tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
          {FILTER_TABS.map((t) => {
            const active = filter === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onChangeFilter(t.id)}
                className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Inline Price Edit Helper Banner */}
      {inlineEdit && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-emerald-900">
          <span>
            Quick price mode active: edit MRP, Sale Rate, or Purchase Cost directly and tap Save on any row.
          </span>
          <button
            type="button"
            onClick={onToggleInlineEdit}
            className="text-emerald-800 hover:text-emerald-950 font-semibold whitespace-nowrap"
          >
            Exit
          </button>
        </div>
      )}

      {/* Results List / Table */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-white border border-slate-200 py-12 px-6 text-center space-y-4">
          <div>
            <div className="font-display text-base font-bold text-slate-900">No matching products</div>
            <p className="mt-1 text-sm text-slate-500">
              {search.trim()
                ? `Tap + below to add "${search.trim()}" directly as a new product.`
                : 'Try clearing your search or switching the stock filter.'}
            </p>
          </div>
          {search.trim() && (
            <button
              type="button"
              onClick={() => {
                onQuickCreateProduct(search.trim());
                setSearch('');
              }}
              className="mx-auto min-h-[46px] inline-flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50 pl-4 pr-2 text-sm font-semibold text-blue-900 hover:bg-blue-100 transition"
            >
              <span className="truncate max-w-[220px]">Add &ldquo;{search.trim()}&rdquo;</span>
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-white">
                <Plus className="h-4 w-4" />
              </span>
            </button>
          )}
          <div>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('All');
                onChangeFilter('all');
              }}
              className="min-h-[42px] rounded-xl bg-slate-900 px-4 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Reset filters
            </button>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl bg-white border border-slate-200 overflow-hidden">
          {/* Desktop Table Header */}
          <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-5 py-3 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-500">
            <div className="col-span-3">Product & Batch</div>
            <div className="col-span-3 text-right">Avail / Pickup / Deliv / Rem / Dist</div>
            <div className="col-span-2 text-right">MRP · Cost · Sale</div>
            <div className="col-span-1 text-right">Margin</div>
            <div className="col-span-2 text-right">Expiry</div>
            <div className="col-span-1 text-right">Add</div>
          </div>

          <div className="divide-y divide-slate-100">
            {filtered.map((p) => {
              const rem = getRemainingCases(p);
              const profit = getProfitPerCase(p);
              const margin = getMarginPercent(p);
              const alertLabel = getPriceAlertLabel(p);
              const expStatus = getExpiryStatus(p.expiryDate, expiryAlertDays);
              const daysLeft = getDaysUntilExpiry(p.expiryDate);
              const hasDraft = Boolean(draftPrices[p.id]);
              const d = getDraft(p);

              return (
                <div
                  key={p.id}
                  className="px-4 py-3.5 lg:px-5 lg:py-3.5 hover:bg-slate-50/70 transition"
                >
                  <div className="lg:grid lg:grid-cols-12 lg:gap-3 lg:items-center">
                    {/* Name & Metadata */}
                    <button
                      type="button"
                      onClick={() => onSelectProduct(p)}
                      className="w-full text-left lg:col-span-3 min-w-0"
                    >
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {p.name}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500 truncate">
                        {p.category} · {p.conversion ? `${p.conversion}/cs` : 'no conv'}
                        {p.batchCode ? ` · ${p.batchCode}` : ''}
                      </div>
                      {alertLabel && (
                        <div className="mt-1 text-xs font-semibold text-rose-700">
                          {alertLabel}
                        </div>
                      )}
                    </button>

                    {/* Stock Breakdown */}
                    <button
                      type="button"
                      onClick={() => onSelectProduct(p)}
                      className="mt-2.5 lg:mt-0 w-full text-left lg:text-right lg:col-span-3"
                    >
                      <div className="grid grid-cols-5 gap-1.5 lg:inline-flex lg:items-center lg:gap-2.5 font-mono text-xs tabular-nums">
                        <div className="bg-slate-50 lg:bg-transparent rounded-md p-1.5 lg:p-0 text-center lg:text-right">
                          <div className="text-[10px] font-sans text-slate-400 lg:hidden">Avail</div>
                          <div className="font-semibold text-slate-900">{p.availableCases}</div>
                        </div>
                        <div className="bg-amber-50/70 lg:bg-transparent rounded-md p-1.5 lg:p-0 text-center lg:text-right">
                          <div className="text-[10px] font-sans text-amber-700 lg:hidden">Pickup</div>
                          <div className="font-semibold text-amber-800">{p.readyForPickup}</div>
                        </div>
                        <div className="bg-blue-50/70 lg:bg-transparent rounded-md p-1.5 lg:p-0 text-center lg:text-right">
                          <div className="text-[10px] font-sans text-blue-700 lg:hidden">Deliv</div>
                          <div className="font-semibold text-blue-800">{p.outForDelivery}</div>
                        </div>
                        <div className="bg-emerald-50/70 lg:bg-transparent rounded-md p-1.5 lg:p-0 text-center lg:text-right">
                          <div className="text-[10px] font-sans text-emerald-700 lg:hidden">Rem</div>
                          <div className="font-semibold text-emerald-800">{rem}</div>
                        </div>
                        <div className="bg-slate-50 lg:bg-transparent rounded-md p-1.5 lg:p-0 text-center lg:text-right">
                          <div className="text-[10px] font-sans text-slate-400 lg:hidden">Dist</div>
                          <div className="font-semibold text-slate-600">{p.distributed}</div>
                        </div>
                      </div>
                    </button>

                    {/* Prices (View or Inline Edit) */}
                    {inlineEdit ? (
                      <div className="mt-2.5 lg:mt-0 lg:col-span-3 flex flex-wrap items-center justify-end gap-1.5">
                        <label className="flex flex-col text-[10px] font-medium text-slate-500">
                          MRP
                          <input
                            type="number"
                            inputMode="decimal"
                            value={d.mrp}
                            onChange={(e) => updateDraftField(p, 'mrp', e.target.value)}
                            className="mt-0.5 w-16 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col text-[10px] font-medium text-slate-500">
                          Cost
                          <input
                            type="number"
                            inputMode="decimal"
                            value={d.purchase}
                            onChange={(e) => updateDraftField(p, 'purchase', e.target.value)}
                            className="mt-0.5 w-20 rounded-lg border border-slate-300 bg-white px-2 py-1.5 font-mono text-xs text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                          />
                        </label>
                        <label className="flex flex-col text-[10px] font-medium text-slate-500">
                          Sale
                          <input
                            type="number"
                            inputMode="decimal"
                            value={d.sale}
                            onChange={(e) => updateDraftField(p, 'sale', e.target.value)}
                            className="mt-0.5 w-20 rounded-lg border border-blue-400 bg-white px-2 py-1.5 font-mono text-xs font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                          />
                        </label>
                        {hasDraft && (
                          <div className="flex items-end gap-1 pt-3.5">
                            <button
                              type="button"
                              onClick={() => saveRowDraft(p)}
                              className="min-h-[34px] rounded-lg bg-emerald-700 px-2.5 text-xs font-semibold text-white hover:bg-emerald-800"
                            >
                              Save
                            </button>
                            <button
                              type="button"
                              aria-label="Cancel price edit"
                              onClick={() =>
                                setDraftPrices((prev) => {
                                  const next = { ...prev };
                                  delete next[p.id];
                                  return next;
                                })
                              }
                              className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectProduct(p)}
                          className="mt-2.5 lg:mt-0 w-full flex items-center justify-between lg:block lg:text-right lg:col-span-2 text-xs font-mono tabular-nums"
                        >
                          <span className="text-slate-500 lg:hidden">Sale / Cost / MRP</span>
                          <div>
                            <span className="font-semibold text-slate-900">{formatINR(p.salePrice)}</span>
                            <div className="text-slate-500">
                              Cost {formatINR(p.purchasePrice)} · MRP {p.mrp ? `₹${p.mrp}` : '—'}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectProduct(p)}
                          className="mt-1 lg:mt-0 w-full flex items-center justify-between lg:block lg:text-right lg:col-span-1 text-xs font-mono tabular-nums"
                        >
                          <span className="text-slate-500 lg:hidden">Margin</span>
                          <div>
                            <span
                              className={`font-semibold ${
                                profit < 0
                                  ? 'text-rose-700'
                                  : profit > 0
                                  ? 'text-emerald-700'
                                  : 'text-slate-400'
                              }`}
                            >
                              {profit > 0 ? `+${formatINR(profit)}` : formatINR(profit)}
                            </span>
                            <div className="text-slate-500">{margin}%</div>
                          </div>
                        </button>
                      </>
                    )}

                    {/* Expiry */}
                    <button
                      type="button"
                      onClick={() => onSelectProduct(p)}
                      className="mt-1 lg:mt-0 w-full flex items-center justify-between lg:block lg:text-right lg:col-span-2 text-xs"
                    >
                      <span className="text-slate-500 lg:hidden">Expiry</span>
                      <div>
                        <span
                          className={`font-semibold ${
                            expStatus === 'expired'
                              ? 'text-rose-700'
                              : expStatus === 'soon'
                              ? 'text-amber-800'
                              : 'text-slate-700'
                          }`}
                        >
                          {p.expiryDate ? formatDateShort(p.expiryDate) : 'No expiry'}
                        </span>
                        {daysLeft !== null && (
                          <div
                            className={`font-mono tabular-nums ${
                              expStatus === 'expired'
                                ? 'text-rose-600'
                                : expStatus === 'soon'
                                ? 'text-amber-700'
                                : 'text-slate-400'
                            }`}
                          >
                            {daysLeft < 0 ? `${Math.abs(daysLeft)}d expired` : `${daysLeft}d left`}
                          </div>
                        )}
                      </div>
                    </button>

                    {/* Quick + Button at End of Product Row */}
                    <div className="mt-2.5 lg:mt-0 lg:col-span-1 flex items-center justify-end">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onQuickAddCase(p);
                        }}
                        aria-label={`Add 1 case to ${p.name}`}
                        title="Add +1 case to stock"
                        className="min-h-[40px] w-full lg:w-10 inline-flex items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 text-blue-700 hover:bg-blue-700 hover:text-white hover:border-blue-700 active:scale-95 transition font-semibold text-xs"
                      >
                        <Plus className="h-4 w-4 shrink-0" />
                        <span className="lg:hidden">Add 1 case</span>
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Inline Quick Add New Product Row at End of List */}
            <form
              onSubmit={handleQuickAddSubmit}
              className="px-4 py-3.5 lg:px-5 bg-slate-50/70 flex items-center gap-2.5 border-t border-slate-200"
            >
              <input
                type="text"
                value={newItemName}
                onChange={(e) => setNewItemName(e.target.value)}
                placeholder="Type new product name to add..."
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
              />
              <button
                type="submit"
                aria-label="Add new product"
                title={newItemName.trim() ? `Add ${newItemName.trim()}` : 'Open new product form'}
                className="min-h-[44px] min-w-[44px] px-3 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 text-white hover:bg-blue-800 active:scale-95 transition shrink-0 font-semibold text-sm"
              >
                <Plus className="h-5 w-5" />
                <span className="hidden sm:inline">Add</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
