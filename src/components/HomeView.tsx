import React from 'react';
import {
  Plus,
  PackagePlus,
  Edit3,
  FileSpreadsheet,
  ArrowRight,
  AlertTriangle,
  Truck,
  Clock,
  TrendingDown,
  IndianRupee,
} from 'lucide-react';
import type { Bill, Product, StockFilter, TabId } from '../types';
import {
  formatDateShort,
  formatINR,
  formatNumber,
  getDaysUntilExpiry,
  getExpiryStatus,
  getRemainingCases,
  hasPriceAlert,
} from '../utils/inventory';
import { BrandLogo } from './BrandLogo';

interface HomeViewProps {
  businessName: string;
  tagline: string;
  products: Product[];
  bills: Bill[];
  expiryAlertDays: number;
  onNavigateTab: (tab: TabId) => void;
  onOpenStockFilter: (filter: StockFilter) => void;
  onNewBill: () => void;
  onOpenAddProduct: () => void;
  onOpenProduct: (product: Product) => void;
  onEnableInlinePriceEdit: () => void;
  onOpenBill: (bill: Bill) => void;
  onAdvanceBillStatus: (billId: string) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  businessName,
  tagline,
  products,
  bills,
  expiryAlertDays,
  onNavigateTab,
  onOpenStockFilter,
  onNewBill,
  onOpenAddProduct,
  onOpenProduct,
  onEnableInlinePriceEdit,
  onOpenBill,
  onAdvanceBillStatus,
}) => {
  const tradeProducts = products.filter((p) => p.category !== 'Misc / Charges');

  const totalAvailable = tradeProducts.reduce((s, p) => s + p.availableCases, 0);
  const totalPickup = tradeProducts.reduce((s, p) => s + p.readyForPickup, 0);
  const totalDelivery = tradeProducts.reduce((s, p) => s + p.outForDelivery, 0);
  const totalRemaining = tradeProducts.reduce((s, p) => s + getRemainingCases(p), 0);
  const totalDistributed = tradeProducts.reduce((s, p) => s + p.distributed, 0);

  const inventoryCostValue = tradeProducts.reduce(
    (s, p) => s + p.availableCases * p.purchasePrice,
    0
  );
  const salesRevenue = tradeProducts.reduce((s, p) => s + p.distributed * p.salePrice, 0);
  const totalPendingDues = bills.reduce((s, b) => s + Math.max(0, b.grandTotal - b.paidAmount), 0);

  const expiringItems = tradeProducts
    .filter((p) => {
      const st = getExpiryStatus(p.expiryDate, expiryAlertDays);
      return (st === 'expired' || st === 'soon') && p.availableCases > 0;
    })
    .sort((a, b) => {
      const da = getDaysUntilExpiry(a.expiryDate) ?? 9999;
      const db = getDaysUntilExpiry(b.expiryDate) ?? 9999;
      return da - db;
    });

  const expiredCount = expiringItems.filter(
    (p) => getExpiryStatus(p.expiryDate, expiryAlertDays) === 'expired'
  ).length;

  const lowDemandItems = tradeProducts.filter(
    (p) => p.category !== 'Free / Scheme' && p.distributed <= 4
  );

  const priceAlertItems = tradeProducts.filter(hasPriceAlert);

  const topSellers = [...tradeProducts]
    .filter((p) => p.category !== 'Free / Scheme' && p.distributed > 0)
    .sort((a, b) => b.distributed - a.distributed)
    .slice(0, 6);

  const maxSold = topSellers[0]?.distributed || 1;

  const activeBills = bills.filter((b) => b.status !== 'delivered').slice(0, 4);

  return (
    <div className="space-y-6 pb-8">
      {/* Compact Welcome & Stock Value Header */}
      <section className="rounded-2xl bg-slate-900 text-white p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <BrandLogo className="h-14 w-14 sm:h-16 sm:w-16 rounded-2xl border-slate-700" />
            <div className="min-w-0">
              <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-balance">
                {businessName}
              </h1>
              <p className="mt-1 text-sm text-slate-300">
                {tagline} · {formatNumber(tradeProducts.length)} active items
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-slate-800 pt-3 sm:border-t-0 sm:pt-0">
            <div>
              <div className="text-xs text-slate-400">Stock Value (Cost)</div>
              <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-white">
                {formatINR(inventoryCostValue)}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-400">Pending Collection</div>
              <div className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-amber-300">
                {formatINR(totalPendingDues)}
              </div>
            </div>
          </div>
        </div>

        {/* Remaining balance bar inside hero */}
        <div className="mt-5 pt-4 border-t border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-300 mb-2">
            <span>Godown Allocation Breakdown</span>
            <span className="font-mono tabular-nums">
              Remaining {formatNumber(totalRemaining)} / {formatNumber(totalAvailable)} cases
            </span>
          </div>
          <div className="h-2.5 w-full rounded-full bg-slate-800 overflow-hidden flex">
            <div
              className="bg-emerald-400 h-full"
              style={{ width: `${totalAvailable ? (totalRemaining / totalAvailable) * 100 : 0}%` }}
              title="Remaining in Godown"
            />
            <div
              className="bg-amber-400 h-full"
              style={{ width: `${totalAvailable ? (totalPickup / totalAvailable) * 100 : 0}%` }}
              title="Ready for Pickup"
            />
            <div
              className="bg-blue-400 h-full"
              style={{ width: `${totalAvailable ? (totalDelivery / totalAvailable) * 100 : 0}%` }}
              title="Out for Delivery"
            />
          </div>
          <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-xs text-slate-300">
            <span>Remaining: <strong className="font-mono text-white tabular-nums">{formatNumber(totalRemaining)}</strong></span>
            <span>Ready for Pickup: <strong className="font-mono text-amber-300 tabular-nums">{formatNumber(totalPickup)}</strong></span>
            <span>Out for Delivery: <strong className="font-mono text-blue-300 tabular-nums">{formatNumber(totalDelivery)}</strong></span>
          </div>
        </div>
      </section>

      {/* Primary Stock KPI Strip (All 5 user-requested quantities) */}
      <section className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onOpenStockFilter('all')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-4 hover:border-blue-300 transition active:scale-[0.99]"
        >
          <div className="text-xs font-medium text-slate-500">Available Stock</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatNumber(totalAvailable)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Total cases on hand</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenStockFilter('pickup')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-4 hover:border-amber-300 transition active:scale-[0.99]"
        >
          <div className="text-xs font-medium text-amber-700">Ready for Pickup</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatNumber(totalPickup)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Staged at counter</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenStockFilter('delivery')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-4 hover:border-blue-300 transition active:scale-[0.99]"
        >
          <div className="text-xs font-medium text-blue-700">Out for Delivery</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatNumber(totalDelivery)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Loaded on vans</div>
        </button>

        <button
          type="button"
          onClick={() => onOpenStockFilter('remaining')}
          className="text-left rounded-2xl bg-white border border-slate-200 p-4 hover:border-emerald-300 transition active:scale-[0.99]"
        >
          <div className="text-xs font-medium text-emerald-700">Remaining</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatNumber(totalRemaining)}
          </div>
          <div className="mt-1 text-xs text-slate-500">Unallocated balance</div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('insights')}
          className="col-span-2 md:col-span-1 xl:col-span-1 text-left rounded-2xl bg-white border border-slate-200 p-4 hover:border-slate-300 transition active:scale-[0.99]"
        >
          <div className="text-xs font-medium text-slate-500">Distributed</div>
          <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {formatNumber(totalDistributed)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono tabular-nums">
            {formatINR(salesRevenue)} sales
          </div>
        </button>
      </section>

      {/* Quick Actions Bar (MyBillBook workflow) */}
      <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          type="button"
          onClick={onNewBill}
          className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition whitespace-nowrap"
        >
          <Plus className="h-4 w-4 shrink-0" />
          <span>New Bill</span>
        </button>
        <button
          type="button"
          onClick={onOpenAddProduct}
          className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.99] transition whitespace-nowrap"
        >
          <PackagePlus className="h-4 w-4 shrink-0 text-blue-700" />
          <span>Add Item</span>
        </button>
        <button
          type="button"
          onClick={onEnableInlinePriceEdit}
          className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.99] transition whitespace-nowrap"
        >
          <Edit3 className="h-4 w-4 shrink-0 text-emerald-700" />
          <span>Update Prices</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigateTab('more')}
          className="min-h-[48px] flex items-center justify-center gap-2 rounded-xl bg-white border border-slate-200 px-4 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 active:scale-[0.99] transition whitespace-nowrap"
        >
          <FileSpreadsheet className="h-4 w-4 shrink-0 text-amber-700" />
          <span>Excel / APK</span>
        </button>
      </section>

      {/* Attention Alerts Row */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onOpenStockFilter('expiring')}
          className="text-left flex items-start gap-3.5 rounded-2xl bg-white border border-rose-200 p-4 hover:bg-rose-50/40 transition"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-700">
            <Clock className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-slate-900">Expiring Soon</span>
              <span className="font-mono text-base font-semibold text-rose-700 tabular-nums">
                {expiringItems.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              {expiredCount > 0 ? `${expiredCount} expired · ` : ''}
              {expiringItems.length - expiredCount} within {expiryAlertDays} days
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenStockFilter('low_demand')}
          className="text-left flex items-start gap-3.5 rounded-2xl bg-white border border-amber-200 p-4 hover:bg-amber-50/40 transition"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <TrendingDown className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-slate-900">No / Low Demand</span>
              <span className="font-mono text-base font-semibold text-amber-700 tabular-nums">
                {lowDemandItems.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Slow movers needing scheme or discount
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onOpenStockFilter('price_alert')}
          className="text-left flex items-start gap-3.5 rounded-2xl bg-white border border-slate-200 p-4 hover:bg-slate-50 transition"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-700">
            <IndianRupee className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-sm font-bold text-slate-900">Cost / Rate Alerts</span>
              <span className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                {priceAlertItems.length}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-slate-600">
              Missing purchase cost or below-cost rate
            </p>
          </div>
        </button>
      </section>

      {/* Main 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {/* Top Most Selling */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Top Most Selling
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Ranked by distributed cases</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('insights')}
              className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
            >
              <span>Full report</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {topSellers.map((item, idx) => {
              const pct = Math.max(6, (item.distributed / maxSold) * 100);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onOpenProduct(item)}
                  className="w-full py-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold text-slate-900 truncate">
                        {idx + 1}. {item.name}
                      </div>
                      <div className="text-xs text-slate-500 mt-0.5">
                        {item.category} · {item.conversion} pcs · Sale {formatINR(item.salePrice)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatNumber(item.distributed)} cs
                      </div>
                      <div className="text-xs text-emerald-700 font-mono tabular-nums">
                        {formatNumber(getRemainingCases(item))} rem
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div className="h-full rounded-full bg-blue-700" style={{ width: `${pct}%` }} />
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Dispatch Queue (Pickup & Out for Delivery) */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Active Pickup & Delivery
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Bills waiting at counter or on route
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('bills')}
              className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900 whitespace-nowrap shrink-0"
            >
              <span>All bills</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          {activeBills.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-500">
              All orders are delivered. Create a new bill to stage pickup or dispatch.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeBills.map((bill) => {
                const cases = bill.items.reduce((s, i) => s + i.qtyCases, 0);
                const isPickup = bill.status === 'pickup';
                return (
                  <div key={bill.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenBill(bill)}
                      className="flex-1 min-w-0 text-left"
                    >
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900 truncate">
                          {bill.partyName}
                        </span>
                      </div>
                      <div className="mt-0.5 text-xs text-slate-500">
                        {bill.invoiceNo} · {cases} cases ·{' '}
                        <span className={isPickup ? 'text-amber-700 font-semibold' : 'text-blue-700 font-semibold'}>
                          {isPickup ? 'Ready for Pickup' : 'Out for Delivery'}
                        </span>
                        {bill.vehicleNo ? ` · ${bill.vehicleNo}` : ''}
                      </div>
                    </button>
                    <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                      <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                        {formatINR(bill.grandTotal)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onAdvanceBillStatus(bill.id)}
                        className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-800 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-800 transition whitespace-nowrap"
                      >
                        <Truck className="h-3.5 w-3.5" />
                        <span>{isPickup ? 'Dispatch' : 'Mark Delivered'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Expiring Soon Strip */}
      <section className="rounded-2xl bg-white border border-slate-200 p-5">
        <div className="flex items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Expiry Watchlist
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Clear or run schemes on these batches first
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onOpenStockFilter('expiring')}
            className="inline-flex min-h-[40px] items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-900 whitespace-nowrap shrink-0"
          >
            <span>View all ({expiringItems.length})</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {expiringItems.slice(0, 4).map((item) => {
            const days = getDaysUntilExpiry(item.expiryDate) ?? 0;
            const expired = days < 0;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onOpenProduct(item)}
                className={`text-left rounded-xl border p-3.5 transition ${
                  expired
                    ? 'border-rose-200 bg-rose-50/60 hover:bg-rose-50'
                    : 'border-amber-200 bg-amber-50/50 hover:bg-amber-50'
                }`}
              >
                <div className="text-sm font-semibold text-slate-900 truncate">
                  {item.name}
                </div>
                <div className="mt-1 text-xs text-slate-600">
                  Batch {item.batchCode || '—'} · {formatDateShort(item.expiryDate)}
                </div>
                <div className="mt-2.5 flex items-center justify-between text-xs font-semibold">
                  <span className={expired ? 'text-rose-700' : 'text-amber-800'}>
                    {expired ? `Expired ${Math.abs(days)}d ago` : `${days} days left`}
                  </span>
                  <span className="font-mono text-slate-800 tabular-nums">
                    {item.availableCases} cs
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};
