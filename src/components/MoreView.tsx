import React, { useRef, useState } from 'react';
import {
  FileSpreadsheet,
  Download,
  Upload,
  Smartphone,
  Shield,
  Percent,
  Building2,
  RotateCcw,
  History,
  Copy,
  Check,
} from 'lucide-react';
import type { Bill, BusinessSettings, Product, ProductCategory, StockMovementLog } from '../types';
import {
  exportBillsToXlsx,
  exportProductsToCsv,
  exportProductsToXlsx,
  formatDateTime,
  parseSpreadsheetFile,
} from '../utils/inventory';
import { PWAInstallButton } from './PWAInstallButton';

interface MoreViewProps {
  settings: BusinessSettings;
  products: Product[];
  bills: Bill[];
  logs: StockMovementLog[];
  canEditCosts: boolean;
  onRequestUnlock: () => void;
  onUpdateSettings: (next: BusinessSettings) => void;
  onImportProducts: (rows: Partial<Product>[]) => { added: number; updated: number };
  onBulkPriceUpdate: (opts: {
    category: 'All' | ProductCategory;
    target: 'salePrice' | 'purchasePrice' | 'both';
    mode: 'percent' | 'flat';
    value: number;
  }) => number;
  onResetAllData: () => void;
  onToast: (text: string, tone?: 'success' | 'error' | 'info') => void;
}

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Carbonated Drinks',
  'Juices & Tetra',
  'Packaged Water',
  'Energy Drinks',
  'Dairy & Milk',
  'Snacks & Chips',
];

export const MoreView: React.FC<MoreViewProps> = ({
  settings,
  products,
  bills,
  logs,
  canEditCosts,
  onRequestUnlock,
  onUpdateSettings,
  onImportProducts,
  onBulkPriceUpdate,
  onResetAllData,
  onToast,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profile, setProfile] = useState(settings);
  const [bulkCategory, setBulkCategory] = useState<'All' | ProductCategory>('All');
  const [bulkTarget, setBulkTarget] = useState<'salePrice' | 'purchasePrice' | 'both'>('salePrice');
  const [bulkMode, setBulkMode] = useState<'percent' | 'flat'>('percent');
  const [bulkValue, setBulkValue] = useState('5');
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [pinDraft, setPinDraft] = useState(settings.ownerPin);

  const appUrl = typeof window !== 'undefined' ? window.location.origin : '';

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSettings({
      ...settings,
      businessName: profile.businessName.trim() || settings.businessName,
      tagline: profile.tagline.trim(),
      phone: profile.phone.trim(),
      address: profile.address.trim(),
      gstin: profile.gstin.trim(),
      invoicePrefix: profile.invoicePrefix.trim() || 'SAE',
      defaultGstPercent: Number(profile.defaultGstPercent) || 0,
      expiryAlertDays: Math.max(1, Number(profile.expiryAlertDays) || 30),
    });
    onToast('Business profile saved');
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { products: parsed, rowCount } = await parseSpreadsheetFile(file);
      if (rowCount === 0) {
        onToast('No valid rows found in spreadsheet', 'error');
        return;
      }
      const { added, updated } = onImportProducts(parsed);
      onToast(`Imported ${rowCount} rows (${updated} updated, ${added} added)`);
    } catch {
      onToast('Could not read file. Upload a .xlsx or .csv file.', 'error');
    } finally {
      e.target.value = '';
    }
  };

  const handleBulkSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditCosts) {
      onRequestUnlock();
      return;
    }
    const val = Number(bulkValue);
    if (!Number.isFinite(val) || val === 0) {
      onToast('Enter a non-zero price adjustment', 'error');
      return;
    }
    const count = onBulkPriceUpdate({
      category: bulkCategory,
      target: bulkTarget,
      mode: bulkMode,
      value: val,
    });
    onToast(`Updated prices for ${count} products`);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(appUrl);
      setCopiedUrl(true);
      onToast('App URL copied for PWABuilder / APK packaging');
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      onToast('Copy failed — copy the address bar URL manually', 'error');
    }
  };

  return (
    <div className="space-y-5 pb-10">
      {/* Mobile App & Android APK Packaging */}
      <section className="rounded-2xl bg-slate-900 text-white p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Smartphone className="h-5 w-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="font-display text-base sm:text-lg font-bold">
              Install on Android & Create APK
            </h2>
            <p className="mt-1 text-sm text-slate-300 leading-relaxed">
              This app is configured as a standalone offline-ready mobile app (PWA). Install it directly on Android phones in one tap, or package this URL into a signed <span className="font-mono text-white">.apk</span> file with PWABuilder.
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <PWAInstallButton variant="card" />
          <button
            type="button"
            onClick={handleCopyUrl}
            className="min-h-[44px] inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-800 px-4 text-sm font-semibold text-white hover:bg-slate-700 transition whitespace-nowrap"
          >
            {copiedUrl ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copiedUrl ? 'URL Copied' : 'Copy App URL'}</span>
          </button>
        </div>

        <ol className="mt-5 pt-4 border-t border-slate-800 space-y-2 text-xs sm:text-sm text-slate-300 list-decimal list-inside">
          <li>
            <span className="font-semibold text-white">Standalone Offline APK (GitHub Actions):</span>{' '}
            Connect/push this project to GitHub, open the <span className="font-semibold text-white">Actions</span> tab, select{' '}
            <span className="font-semibold text-white">Build Android APK</span>, and download{' '}
            <span className="font-mono text-slate-100">Sri-Anjanadri-Enterprises.apk</span>.
          </li>
          <li>
            <span className="font-semibold text-white">Instant Mobile Install:</span>{' '}
            Publish this app, open the live <span className="font-mono text-slate-100">https://</span> link in Chrome on Android, and tap{' '}
            <span className="font-semibold text-white">Install Mobile App</span>.
          </li>
          <li>
            <span className="font-semibold text-white">PWABuilder APK:</span>{' '}
            Paste your live published URL into <span className="font-semibold text-white">pwabuilder.com</span>, choose{' '}
            <span className="font-semibold text-white">Android → Generate Package</span>, and download the zip.
          </li>
        </ol>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Excel / CSV Import & Export */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-4">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Excel / CSV Data Sync
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Upload an updated StockSummaryReport (.xlsx or .csv) to update rates and items anytime.
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 text-sm font-semibold text-white hover:bg-blue-800 transition"
            >
              <Upload className="h-4 w-4" />
              <span>Import Excel / CSV</span>
            </button>
            <button
              type="button"
              onClick={() => {
                exportProductsToXlsx(products);
                onToast('Exported stock report (.xlsx)');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              <Download className="h-4 w-4" />
              <span>Export Stock (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                exportProductsToCsv(products);
                onToast('Exported stock report (.csv)');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              <Download className="h-4 w-4" />
              <span>Export Stock (.csv)</span>
            </button>
            <button
              type="button"
              onClick={() => {
                exportBillsToXlsx(bills);
                onToast('Exported bills register (.xlsx)');
              }}
              className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition"
            >
              <Download className="h-4 w-4" />
              <span>Export Bills (.xlsx)</span>
            </button>
          </div>
          <p className="text-[11px] text-slate-500">
            Source: {settings.dataSourceNote}. Opening stock counts &amp; expiry dates are editable inside every item.
          </p>
        </section>

        {/* Bulk Price Updater */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-start gap-3 mb-4">
            <Percent className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Bulk Price Updater
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Adjust distributor purchase cost or wholesale sale price across a whole category.
              </p>
            </div>
          </div>

          <form onSubmit={handleBulkSubmit} className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-600">
                Category
                <select
                  value={bulkCategory}
                  onChange={(e) => setBulkCategory(e.target.value as 'All' | ProductCategory)}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c === 'All' ? 'All Beverages' : c}
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs font-semibold text-slate-600">
                Apply To
                <select
                  value={bulkTarget}
                  onChange={(e) => setBulkTarget(e.target.value as 'salePrice' | 'purchasePrice' | 'both')}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="salePrice">Sale Price</option>
                  <option value="purchasePrice">Purchase Cost</option>
                  <option value="both">Both Prices</option>
                </select>
              </label>

              <label className="text-xs font-semibold text-slate-600">
                Adjustment Type
                <select
                  value={bulkMode}
                  onChange={(e) => setBulkMode(e.target.value as 'percent' | 'flat')}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </label>

              <label className="text-xs font-semibold text-slate-600">
                Change (+ or -)
                <input
                  type="number"
                  step="any"
                  value={bulkValue}
                  onChange={(e) => setBulkValue(e.target.value)}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-semibold text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-slate-900 text-sm font-semibold text-white hover:bg-slate-800 transition"
            >
              Apply Bulk Price Update
            </button>
          </form>
        </section>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Business Profile */}
        <section className="rounded-2xl bg-white border border-slate-200 p-5">
          <div className="flex items-start gap-3 mb-4">
            <Building2 className="h-5 w-5 text-slate-700 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900">
                Business Profile & Invoice Settings
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Shown on printable bills and WhatsApp summaries.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveProfile} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                Firm Name
                <input
                  type="text"
                  value={profile.businessName}
                  onChange={(e) => setProfile({ ...profile, businessName: e.target.value })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Phone
                <input
                  type="text"
                  value={profile.phone}
                  onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                GSTIN (optional)
                <input
                  type="text"
                  value={profile.gstin}
                  onChange={(e) => setProfile({ ...profile, gstin: e.target.value })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600 sm:col-span-2">
                Address
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Invoice Prefix
                <input
                  type="text"
                  value={profile.invoicePrefix}
                  onChange={(e) => setProfile({ ...profile, invoicePrefix: e.target.value })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-normal text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </label>
              <label className="text-xs font-semibold text-slate-600">
                Expiry Warning (days)
                <input
                  type="number"
                  min="1"
                  max="180"
                  value={profile.expiryAlertDays}
                  onChange={(e) => setProfile({ ...profile, expiryAlertDays: Number(e.target.value) })}
                  className="mt-1 w-full min-h-[42px] rounded-xl border border-slate-200 px-3 font-mono text-sm font-normal text-slate-900 tabular-nums focus:border-blue-600 focus:outline-none"
                />
              </label>
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-blue-700 px-5 text-sm font-semibold text-white hover:bg-blue-800 transition"
            >
              Save Profile
            </button>
          </form>
        </section>

        {/* Owner Access Lock + Stock Activity + Reset */}
        <div className="space-y-5">
          <section className="rounded-2xl bg-white border border-slate-200 p-5 space-y-3">
            <div className="flex items-start gap-3">
              <Shield className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" />
              <div className="flex-1">
                <h2 className="font-display text-base font-bold text-slate-900">
                  Owner Cost-Edit Lock
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Optional PIN lock so delivery staff can bill while only the owner changes purchase cost and sale rates.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <label className="inline-flex items-center gap-2.5 text-sm font-medium text-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.pinEnabled}
                  onChange={(e) => {
                    onUpdateSettings({ ...settings, pinEnabled: e.target.checked });
                    onToast(e.target.checked ? 'Owner PIN lock enabled' : 'Owner PIN lock disabled');
                  }}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700 focus:ring-blue-600"
                />
                <span>Require PIN for price &amp; cost edits</span>
              </label>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  maxLength={6}
                  inputMode="numeric"
                  value={pinDraft}
                  onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
                  placeholder="PIN"
                  className="w-20 min-h-[38px] rounded-lg border border-slate-200 px-2.5 font-mono text-sm text-center tabular-nums"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (pinDraft.length < 4) {
                      onToast('PIN must be at least 4 digits', 'error');
                      return;
                    }
                    onUpdateSettings({ ...settings, ownerPin: pinDraft });
                    onToast('Owner PIN updated');
                  }}
                  className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-800 hover:bg-slate-50"
                >
                  Save PIN
                </button>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <History className="h-4 w-4 text-slate-600" />
              <h2 className="font-display text-sm font-bold text-slate-900">Recent Stock Activity</h2>
            </div>
            <div className="divide-y divide-slate-100 max-h-56 overflow-y-auto">
              {logs.slice(0, 12).map((log) => (
                <div key={log.id} className="py-2.5 text-xs flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-slate-800 truncate">{log.productName}</div>
                    <div className="text-slate-500 mt-0.5">{log.note}</div>
                  </div>
                  <div className="text-right shrink-0 font-mono text-[11px] text-slate-400 tabular-nums">
                    {formatDateTime(log.timestamp)}
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="rounded-2xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
            <div>
              <div className="text-sm font-semibold text-slate-900">Reset to Excel Defaults</div>
              <div className="text-xs text-slate-500">Restore original 171 items from Excel</div>
            </div>
            {confirmReset ? (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[38px] rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllData();
                    setConfirmReset(false);
                  }}
                  className="min-h-[38px] rounded-lg bg-rose-700 px-3 text-xs font-semibold text-white hover:bg-rose-800"
                >
                  Confirm Reset
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[38px] inline-flex items-center gap-1.5 rounded-lg border border-rose-200 px-3 text-xs font-semibold text-rose-700 hover:bg-rose-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Reset</span>
              </button>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
