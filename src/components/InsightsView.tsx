import React, { useMemo, useState } from 'react';
import { TrendingUp, TrendingDown, Clock, AlertTriangle } from 'lucide-react';
import type { Product } from '../types';
import {
  formatDateShort,
  formatINR,
  formatNumber,
  getDaysUntilExpiry,
  getExpiryStatus,
  getMarginPercent,
  getPriceAlertLabel,
  getProfitPerCase,
  hasPriceAlert,
} from '../utils/inventory';

interface InsightsViewProps {
  products: Product[];
  expiryAlertDays: number;
  onSelectProduct: (p: Product) => void;
}

type InsightTab = 'top' | 'low_demand' | 'expiry' | 'pricing';

export const InsightsView: React.FC<InsightsViewProps> = ({
  products,
  expiryAlertDays,
  onSelectProduct,
}) => {
  const [activeTab, setActiveTab] = useState<InsightTab>('top');

  const tradeProducts = useMemo(
    () => products.filter((p) => p.category !== 'Misc / Charges'),
    [products]
  );

  const topSellers = useMemo(
    () =>
      [...tradeProducts]
        .filter((p) => p.category !== 'Free / Scheme' && p.distributed > 0)
        .sort((a, b) => b.distributed - a.distributed)
        .slice(0, 15),
    [tradeProducts]
  );

  const lowDemand = useMemo(
    () =>
      [...tradeProducts]
        .filter((p) => p.category !== 'Free / Scheme' && p.distributed <= 8)
        .sort((a, b) => a.distributed - b.distributed || b.availableCases - a.availableCases),
    [tradeProducts]
  );

  const expiredItems = useMemo(
    () =>
      tradeProducts
        .filter((p) => getExpiryStatus(p.expiryDate, expiryAlertDays) === 'expired' && p.availableCases > 0)
        .sort((a, b) => (getDaysUntilExpiry(a.expiryDate) ?? 0) - (getDaysUntilExpiry(b.expiryDate) ?? 0)),
    [tradeProducts, expiryAlertDays]
  );

  const soonItems = useMemo(
    () =>
      tradeProducts
        .filter((p) => getExpiryStatus(p.expiryDate, expiryAlertDays) === 'soon' && p.availableCases > 0)
        .sort((a, b) => (getDaysUntilExpiry(a.expiryDate) ?? 999) - (getDaysUntilExpiry(b.expiryDate) ?? 999)),
    [tradeProducts, expiryAlertDays]
  );

  const watchItems = useMemo(
    () =>
      tradeProducts
        .filter((p) => getExpiryStatus(p.expiryDate, expiryAlertDays) === 'watch' && p.availableCases > 0)
        .sort((a, b) => (getDaysUntilExpiry(a.expiryDate) ?? 999) - (getDaysUntilExpiry(b.expiryDate) ?? 999)),
    [tradeProducts, expiryAlertDays]
  );

  const pricingAlerts = useMemo(
    () => tradeProducts.filter(hasPriceAlert),
    [tradeProducts]
  );

  const categorySummary = useMemo(() => {
    const map = new Map<string, { category: string; items: number; stockValue: number; soldValue: number; casesSold: number }>();
    for (const p of tradeProducts) {
      const existing = map.get(p.category) ?? {
        category: p.category,
        items: 0,
        stockValue: 0,
        soldValue: 0,
        casesSold: 0,
      };
      existing.items += 1;
      existing.stockValue += p.availableCases * p.purchasePrice;
      existing.soldValue += p.distributed * p.salePrice;
      existing.casesSold += p.distributed;
      map.set(p.category, existing);
    }
    return [...map.values()].sort((a, b) => b.soldValue - a.soldValue);
  }, [tradeProducts]);

  const expiryRiskValue = [...expiredItems, ...soonItems].reduce(
    (s, p) => s + p.availableCases * p.purchasePrice,
    0
  );

  const maxTopSold = topSellers[0]?.distributed || 1;
  const maxCatValue = categorySummary[0]?.soldValue || 1;

  return (
    <div className="space-y-5 pb-8">
      {/* KPI Overview */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Top Seller</div>
          <div className="mt-1 font-display text-sm font-bold text-slate-900 truncate">
            {topSellers[0]?.name || '—'}
          </div>
          <div className="mt-0.5 font-mono text-xs text-blue-700 tabular-nums">
            {formatNumber(topSellers[0]?.distributed || 0)} cases sold
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-amber-700">No / Low Demand</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {lowDemand.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">≤ 8 cases distributed</div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-rose-700">Stock at Expiry Risk</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-rose-700 tabular-nums">
            {formatINR(expiryRiskValue)}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">
            {expiredItems.length} expired · {soonItems.length} soon
          </div>
        </div>
        <div className="rounded-2xl bg-white border border-slate-200 p-4">
          <div className="text-xs text-slate-500">Cost / Margin Alerts</div>
          <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {pricingAlerts.length}
          </div>
          <div className="mt-0.5 text-xs text-slate-500">Needs price review</div>
        </div>
      </div>

      {/* Tab Bar */}
      <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl bg-white border border-slate-200 p-2">
        {[
          { id: 'top' as const, label: 'Top Selling', icon: TrendingUp },
          { id: 'low_demand' as const, label: `Low / No Demand (${lowDemand.length})`, icon: TrendingDown },
          { id: 'expiry' as const, label: `Expiry (${expiredItems.length + soonItems.length})`, icon: Clock },
          { id: 'pricing' as const, label: `Price Alerts (${pricingAlerts.length})`, icon: AlertTriangle },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`min-h-[40px] inline-flex items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition whitespace-nowrap shrink-0 ${
              activeTab === id
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </button>
        ))}
      </div>

      {/* Active Insight Section */}
      {activeTab === 'top' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
          <section className="xl:col-span-2 rounded-2xl bg-white border border-slate-200 p-5">
            <h2 className="font-display text-base font-bold text-slate-900">
              Top 15 Most Selling Products
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">
              Tap any drink to inspect stock, adjust prices, or reorder
            </p>
            <div className="divide-y divide-slate-100">
              {topSellers.map((p, idx) => {
                const width = Math.max(6, (p.distributed / maxTopSold) * 100);
                const rev = p.distributed * p.salePrice;
                const profit = p.distributed * getProfitPerCase(p);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectProduct(p)}
                    className="w-full py-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="text-sm font-semibold text-slate-900 truncate">
                          {idx + 1}. {p.name}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {p.category} · Sale {formatINR(p.salePrice)} · Margin {getMarginPercent(p)}%
                        </div>
                      </div>
                      <div className="text-right shrink-0 font-mono tabular-nums">
                        <div className="text-sm font-semibold text-slate-900">
                          {formatNumber(p.distributed)} cs
                        </div>
                        <div className="text-xs text-emerald-700">
                          {formatINR(rev)} · +{formatINR(profit)}
                        </div>
                      </div>
                    </div>
                    <div className="mt-2 h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-blue-700" style={{ width: `${width}%` }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-5">
            <h2 className="font-display text-base font-bold text-slate-900">Category Revenue</h2>
            <p className="text-xs text-slate-500 mt-0.5 mb-4">Sales & godown cost value</p>
            <div className="space-y-4">
              {categorySummary.map((c) => {
                const width = Math.max(4, (c.soldValue / maxCatValue) * 100);
                return (
                  <div key={c.category}>
                    <div className="flex items-center justify-between text-xs gap-2">
                      <span className="font-semibold text-slate-800 truncate">{c.category}</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums shrink-0">
                        {formatINR(c.soldValue)}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full rounded-full bg-slate-900" style={{ width: `${width}%` }} />
                    </div>
                    <div className="mt-1 text-[11px] text-slate-500 font-mono tabular-nums">
                      {c.items} SKUs · {formatNumber(c.casesSold)} cs sold · Stock {formatINR(c.stockValue)}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {activeTab === 'low_demand' && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5">
          <h2 className="font-display text-base font-bold text-slate-900">
            Slow-Moving & No-Demand Items
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Consider lowering wholesale rate, bundling free schemes, or pausing reorders
          </p>
          <div className="divide-y divide-slate-100">
            {lowDemand.map((p) => {
              const days = getDaysUntilExpiry(p.expiryDate);
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProduct(p)}
                  className="w-full py-3.5 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50 -mx-2 px-2 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                    <div className="text-xs text-slate-500 mt-0.5">
                      {p.category} · Sale {formatINR(p.salePrice)} · Value at cost{' '}
                      {formatINR(p.availableCases * p.purchasePrice)}
                    </div>
                  </div>
                  <div className="flex items-center gap-5 shrink-0 font-mono text-xs tabular-nums">
                    <div>
                      <span className="font-sans text-[11px] text-slate-400 block">Sold</span>
                      <span className={p.distributed === 0 ? 'font-bold text-rose-700' : 'font-semibold text-amber-700'}>
                        {p.distributed} cs
                      </span>
                    </div>
                    <div>
                      <span className="font-sans text-[11px] text-slate-400 block">Sitting</span>
                      <span className="font-semibold text-slate-900">{p.availableCases} cs</span>
                    </div>
                    <div>
                      <span className="font-sans text-[11px] text-slate-400 block">Expiry</span>
                      <span className={days !== null && days <= 30 ? 'font-semibold text-rose-700' : 'text-slate-600'}>
                        {days !== null ? `${days}d` : '—'}
                      </span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {activeTab === 'expiry' && (
        <div className="space-y-4">
          {expiredItems.length > 0 && (
            <section className="rounded-2xl bg-white border border-rose-200 p-5">
              <h2 className="font-display text-base font-bold text-rose-800">
                Expired Stock ({expiredItems.length})
              </h2>
              <p className="text-xs text-rose-700/80 mt-0.5 mb-3">
                Stop dispatch immediately and move to damage/return write-off
              </p>
              <div className="divide-y divide-rose-100">
                {expiredItems.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectProduct(p)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-rose-50/50 -mx-2 px-2 rounded-lg transition"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                      <div className="text-xs text-slate-600">
                        Batch {p.batchCode || '—'} · Expired {formatDateShort(p.expiryDate)}
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums shrink-0">
                      <div className="font-semibold text-rose-700">{p.availableCases} cs</div>
                      <div className="text-slate-500">{formatINR(p.availableCases * p.purchasePrice)}</div>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section className="rounded-2xl bg-white border border-amber-200 p-5">
            <h2 className="font-display text-base font-bold text-amber-900">
              Expiring Within {expiryAlertDays} Days ({soonItems.length})
            </h2>
            <p className="text-xs text-amber-800/80 mt-0.5 mb-3">
              Prioritize these batches on today&apos;s delivery routes
            </p>
            <div className="divide-y divide-slate-100">
              {soonItems.map((p) => {
                const days = getDaysUntilExpiry(p.expiryDate) ?? 0;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => onSelectProduct(p)}
                    className="w-full py-3 flex items-center justify-between gap-3 text-left hover:bg-amber-50/40 -mx-2 px-2 rounded-lg transition"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                      <div className="text-xs text-slate-600">
                        Batch {p.batchCode || '—'} · {formatDateShort(p.expiryDate)} · {p.supplier}
                      </div>
                    </div>
                    <div className="text-right font-mono text-xs tabular-nums shrink-0">
                      <div className="font-semibold text-amber-800">{days}d left · {p.availableCases} cs</div>
                      <div className="text-slate-500">{formatINR(p.availableCases * p.purchasePrice)}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {watchItems.length > 0 && (
            <section className="rounded-2xl bg-white border border-slate-200 p-5">
              <h2 className="font-display text-base font-bold text-slate-900">
                Watchlist: 31–60 Days ({watchItems.length})
              </h2>
              <div className="mt-3 divide-y divide-slate-100">
                {watchItems.map((p) => {
                  const days = getDaysUntilExpiry(p.expiryDate) ?? 0;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSelectProduct(p)}
                      className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                        <div className="text-xs text-slate-500">{formatDateShort(p.expiryDate)}</div>
                      </div>
                      <div className="font-mono text-xs text-slate-700 tabular-nums shrink-0">
                        {days}d left · {p.availableCases} cs
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      )}

      {activeTab === 'pricing' && (
        <section className="rounded-2xl bg-white border border-slate-200 p-5">
          <h2 className="font-display text-base font-bold text-slate-900">
            Pricing & Missing Cost Alerts
          </h2>
          <p className="text-xs text-slate-500 mt-0.5 mb-4">
            Detected straight from your uploaded Excel sheet. Tap any row to fix cost or sale rate.
          </p>
          {pricingAlerts.length === 0 ? (
            <div className="py-8 text-center text-sm text-emerald-700 font-medium">
              All products have healthy purchase costs and positive margins.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {pricingAlerts.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectProduct(p)}
                  className="w-full py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50 -mx-2 px-2 rounded-lg transition"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">{p.name}</div>
                    <div className="text-xs font-semibold text-rose-700 mt-0.5">
                      {getPriceAlertLabel(p)}
                    </div>
                  </div>
                  <div className="text-right font-mono text-xs tabular-nums shrink-0">
                    <div className="text-slate-900 font-semibold">Sale {formatINR(p.salePrice)}</div>
                    <div className="text-slate-500">Cost {formatINR(p.purchasePrice)}</div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
};
