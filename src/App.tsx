/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Lock, Plus, Unlock, X } from 'lucide-react';
import type {
  Bill,
  BusinessSettings,
  Party,
  Product,
  ProductCategory,
  StockFilter,
  StockMovementLog,
  TabId,
} from './types';
import { buildInitialProducts } from './data/excelProducts';
import {
  buildInitialBills,
  buildInitialLogs,
  DEFAULT_SETTINGS,
  INITIAL_PARTIES,
} from './data/seedData';
import { getExpiryStatus, getRemainingCases, inferCategory } from './utils/inventory';
import { DesktopSidebar } from './components/DesktopSidebar';
import { BottomNav } from './components/BottomNav';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineIndicator } from './components/OfflineIndicator';
import { Toast, type ToastMessage } from './components/Toast';
import { HomeView } from './components/HomeView';
import { StockView } from './components/StockView';
import { BillsView } from './components/BillsView';
import { InsightsView } from './components/InsightsView';
import { MoreView } from './components/MoreView';
import { ProductEditorModal } from './components/ProductEditorModal';
import { NewBillModal } from './components/NewBillModal';
import { InvoicePreviewModal } from './components/InvoicePreviewModal';
import { BrandLogo } from './components/BrandLogo';

const STORAGE_KEYS = {
  products: 'sae_products_v1',
  bills: 'sae_bills_v1',
  parties: 'sae_parties_v1',
  logs: 'sae_logs_v1',
  settings: 'sae_settings_v1',
};

function loadFromStorage<T>(key: string, fallback: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback();
    const parsed = JSON.parse(raw) as T;
    return parsed ?? fallback();
  } catch {
    return fallback();
  }
}

const PAGE_TITLES: Record<TabId, string> = {
  home: 'Sri Anjanadri',
  stock: 'Stock & Prices',
  bills: 'Bill Book & Dispatch',
  insights: 'Demand & Expiry',
  more: 'Tools & APK Guide',
};

export default function App() {
  const [products, setProducts] = useState<Product[]>(() =>
    loadFromStorage(STORAGE_KEYS.products, buildInitialProducts)
  );
  const [bills, setBills] = useState<Bill[]>(() =>
    loadFromStorage(STORAGE_KEYS.bills, () => buildInitialBills(buildInitialProducts()))
  );
  const [parties, setParties] = useState<Party[]>(() =>
    loadFromStorage(STORAGE_KEYS.parties, () => INITIAL_PARTIES)
  );
  const [logs, setLogs] = useState<StockMovementLog[]>(() =>
    loadFromStorage(STORAGE_KEYS.logs, buildInitialLogs)
  );
  const [settings, setSettings] = useState<BusinessSettings>(() =>
    loadFromStorage(STORAGE_KEYS.settings, () => DEFAULT_SETTINGS)
  );

  const [activeTab, setActiveTab] = useState<TabId>(() => {
    if (typeof window === 'undefined') return 'home';
    const t = new URLSearchParams(window.location.search).get('tab');
    return t === 'stock' || t === 'bills' || t === 'insights' || t === 'more' ? t : 'home';
  });
  const [stockFilter, setStockFilter] = useState<StockFilter>('all');
  const [inlinePriceEdit, setInlinePriceEdit] = useState(false);

  const [editingProduct, setEditingProduct] = useState<Product | null | undefined>(undefined); // undefined=closed, null=new
  const [showNewBill, setShowNewBill] = useState(false);
  const [previewBill, setPreviewBill] = useState<Bill | null>(null);

  const [isOwnerUnlocked, setIsOwnerUnlocked] = useState(true);
  const [showPinPrompt, setShowPinPrompt] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');

  const [toast, setToast] = useState<ToastMessage | null>(null);

  // Persist to localStorage automatically
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products));
    } catch {
      // ignore storage quota errors
    }
  }, [products]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.bills, JSON.stringify(bills));
    } catch {}
  }, [bills]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.parties, JSON.stringify(parties));
    } catch {}
  }, [parties]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(logs));
    } catch {}
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(settings));
    } catch {}
  }, [settings]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  const showToast = (text: string, tone: 'success' | 'error' | 'info' = 'success') => {
    setToast({ id: String(Date.now()), text, tone });
  };

  const canEditCosts = !settings.pinEnabled || isOwnerUnlocked;

  const pushLog = (entry: Omit<StockMovementLog, 'id' | 'timestamp'>) => {
    setLogs((prev) => [
      { ...entry, id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, timestamp: new Date().toISOString() },
      ...prev.slice(0, 99),
    ]);
  };

  const alertCount = useMemo(
    () =>
      products.filter((p) => {
        if (p.category === 'Misc / Charges' || p.availableCases <= 0) return false;
        const st = getExpiryStatus(p.expiryDate, settings.expiryAlertDays);
        return st === 'expired' || st === 'soon';
      }).length,
    [products, settings.expiryAlertDays]
  );

  const pendingDispatchCount = useMemo(
    () => bills.filter((b) => b.status !== 'delivered').length,
    [bills]
  );

  const nextInvoiceSequence = useMemo(() => {
    const nums = bills
      .map((b) => {
        const m = b.invoiceNo.match(/(\d+)$/);
        return m ? Number(m[1]) : 1040;
      })
      .filter(Number.isFinite);
    return (nums.length ? Math.max(...nums) : 1040) + 1;
  }, [bills]);

  const handleOpenStockFilter = (filter: StockFilter) => {
    setStockFilter(filter);
    setInlinePriceEdit(false);
    setActiveTab('stock');
  };

  const handleSaveProduct = (saved: Product, isNew: boolean) => {
    if (isNew) {
      setProducts((prev) => [saved, ...prev]);
      pushLog({
        productId: saved.id,
        productName: saved.name,
        type: 'receive',
        quantityDelta: saved.availableCases,
        note: `Added new item (${saved.availableCases} cs opening stock)`,
      });
      showToast(`Added ${saved.name}`);
    } else {
      setProducts((prev) => prev.map((p) => (p.id === saved.id ? saved : p)));
      pushLog({
        productId: saved.id,
        productName: saved.name,
        type: 'adjust',
        quantityDelta: 0,
        note: `Updated details · Sale ₹${saved.salePrice} · Cost ₹${saved.purchasePrice}`,
      });
      showToast(`Saved ${saved.name}`);
    }
  };

  const handleDeleteProduct = (id: string) => {
    const target = products.find((p) => p.id === id);
    setProducts((prev) => prev.filter((p) => p.id !== id));
    if (target) showToast(`Deleted ${target.name}`, 'info');
  };

  const handleQuickCreateProduct = (name: string) => {
    const cleanName = name.trim();
    if (!cleanName) return;
    const newProd: Product = {
      id: `sku-${Date.now()}`,
      name: cleanName,
      category: inferCategory(cleanName),
      conversion: 24,
      mrp: 0,
      salePrice: 0,
      purchasePrice: 0,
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
    };
    setProducts((prev) => [newProd, ...prev]);
    pushLog({
      productId: newProd.id,
      productName: newProd.name,
      type: 'receive',
      quantityDelta: 0,
      note: 'Quick-added new product from list',
    });
    showToast(`Added ${newProd.name} — tap it to set prices & stock`);
  };

  const handleQuickAddCase = (p: Product) => {
    handleQuickMove(p.id, 'receive', 1);
  };

  const handleQuickPriceSave = (
    id: string,
    updates: Partial<Pick<Product, 'mrp' | 'salePrice' | 'purchasePrice'>>
  ) => {
    const target = products.find((p) => p.id === id);
    setProducts((prev) =>
      prev.map((p) => (p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p))
    );
    if (target) {
      pushLog({
        productId: target.id,
        productName: target.name,
        type: 'price_change',
        quantityDelta: 0,
        note: `Quick price edit · Sale ₹${updates.salePrice ?? target.salePrice}, Cost ₹${updates.purchasePrice ?? target.purchasePrice}`,
      });
      showToast(`Updated rates for ${target.name}`);
    }
  };

  const handleQuickMove = (
    id: string,
    action: 'receive' | 'pickup' | 'dispatch' | 'deliver',
    qty: number
  ) => {
    const target = products.find((p) => p.id === id);
    if (!target) return;

    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const rem = getRemainingCases(p);
        if (action === 'receive') {
          return { ...p, availableCases: p.availableCases + qty, updatedAt: new Date().toISOString() };
        }
        if (action === 'pickup') {
          const move = Math.min(rem, qty);
          return { ...p, readyForPickup: p.readyForPickup + move, updatedAt: new Date().toISOString() };
        }
        if (action === 'dispatch') {
          const fromPickup = Math.min(p.readyForPickup, qty);
          const fromRem = Math.min(rem, Math.max(0, qty - fromPickup));
          return {
            ...p,
            readyForPickup: p.readyForPickup - fromPickup,
            outForDelivery: p.outForDelivery + fromPickup + fromRem,
            updatedAt: new Date().toISOString(),
          };
        }
        // deliver
        const fromDeliv = Math.min(p.outForDelivery, qty);
        const fromPickup = Math.min(p.readyForPickup, Math.max(0, qty - fromDeliv));
        const fromRem = Math.min(rem, Math.max(0, qty - fromDeliv - fromPickup));
        const totalOut = fromDeliv + fromPickup + fromRem;
        return {
          ...p,
          availableCases: Math.max(0, p.availableCases - totalOut),
          outForDelivery: p.outForDelivery - fromDeliv,
          readyForPickup: p.readyForPickup - fromPickup,
          distributed: p.distributed + totalOut,
          updatedAt: new Date().toISOString(),
        };
      })
    );

    const labels = {
      receive: `Received +${qty} cs`,
      pickup: `Staged ${qty} cs for pickup`,
      dispatch: `Dispatched ${qty} cs for delivery`,
      deliver: `Marked ${qty} cs delivered`,
    };
    pushLog({
      productId: target.id,
      productName: target.name,
      type: action,
      quantityDelta: action === 'receive' ? qty : -qty,
      note: labels[action],
    });
    showToast(`${target.name}: ${labels[action]}`);
  };

  const handleCreateBill = (bill: Bill) => {
    setBills((prev) => [bill, ...prev]);

    // Sync stock buckets cleanly
    setProducts((prev) =>
      prev.map((p) => {
        const line = bill.items.find((i) => i.productId === p.id);
        if (!line) return p;
        const totalQty = line.qtyCases + (line.freeCases || 0);
        const rem = getRemainingCases(p);
        if (bill.status === 'pickup') {
          const move = Math.min(rem, totalQty);
          return { ...p, readyForPickup: p.readyForPickup + move, updatedAt: new Date().toISOString() };
        }
        if (bill.status === 'out_for_delivery') {
          const move = Math.min(rem, totalQty);
          return { ...p, outForDelivery: p.outForDelivery + move, updatedAt: new Date().toISOString() };
        }
        // delivered immediately
        const sold = Math.min(p.availableCases, totalQty);
        return {
          ...p,
          availableCases: Math.max(0, p.availableCases - sold),
          distributed: p.distributed + totalQty,
          updatedAt: new Date().toISOString(),
        };
      })
    );

    pushLog({
      productId: bill.items[0]?.productId ?? 'bill',
      productName: bill.partyName,
      type: 'bill',
      quantityDelta: bill.items.reduce((s, i) => s + i.qtyCases, 0),
      note: `Created ${bill.invoiceNo} (${bill.status.replace(/_/g, ' ')})`,
    });
    showToast(`Saved bill ${bill.invoiceNo}`);
    setPreviewBill(bill);
  };

  const handleAdvanceBillStatus = (billId: string) => {
    const bill = bills.find((b) => b.id === billId);
    if (!bill || bill.status === 'delivered') return;

    const nextStatus = bill.status === 'pickup' ? 'out_for_delivery' : 'delivered';
    setBills((prev) => prev.map((b) => (b.id === billId ? { ...b, status: nextStatus } : b)));

    setProducts((prev) =>
      prev.map((p) => {
        const line = bill.items.find((i) => i.productId === p.id);
        if (!line) return p;
        const qty = line.qtyCases + (line.freeCases || 0);
        if (bill.status === 'pickup' && nextStatus === 'out_for_delivery') {
          const move = Math.min(p.readyForPickup, qty);
          return {
            ...p,
            readyForPickup: p.readyForPickup - move,
            outForDelivery: p.outForDelivery + move,
            updatedAt: new Date().toISOString(),
          };
        }
        // out_for_delivery -> delivered
        const move = Math.min(p.outForDelivery, qty);
        return {
          ...p,
          availableCases: Math.max(0, p.availableCases - move),
          outForDelivery: p.outForDelivery - move,
          distributed: p.distributed + qty,
          updatedAt: new Date().toISOString(),
        };
      })
    );

    pushLog({
      productId: bill.items[0]?.productId ?? 'bill',
      productName: bill.partyName,
      type: nextStatus === 'delivered' ? 'deliver' : 'dispatch',
      quantityDelta: bill.items.reduce((s, i) => s + i.qtyCases, 0),
      note: `${bill.invoiceNo} → ${nextStatus === 'delivered' ? 'Delivered' : 'Out for Delivery'}`,
    });
    showToast(
      `${bill.invoiceNo} marked ${nextStatus === 'delivered' ? 'Delivered' : 'Out for Delivery'}`
    );
  };

  const handleRecordPayment = (billId: string, amount: number) => {
    setBills((prev) =>
      prev.map((b) =>
        b.id === billId
          ? { ...b, paidAmount: Math.min(b.grandTotal, b.paidAmount + amount) }
          : b
      )
    );
    showToast(`Collected ₹${amount.toLocaleString('en-IN')}`);
  };

  const handleAddParty = (data: Omit<Party, 'id' | 'balanceDue' | 'totalBusiness'>) => {
    const newParty: Party = {
      ...data,
      id: `party-${Date.now()}`,
      balanceDue: 0,
      totalBusiness: 0,
    };
    setParties((prev) => [newParty, ...prev]);
    showToast(`Added party ${newParty.name}`);
  };

  const handleImportProducts = (rows: Partial<Product>[]) => {
    let added = 0;
    let updated = 0;
    const now = new Date().toISOString();

    setProducts((prev) => {
      const next = [...prev];
      for (const r of rows) {
        if (!r.name) continue;
        const norm = r.name.trim().toLowerCase().replace(/\s+/g, ' ');
        const idx = next.findIndex((p) => p.name.trim().toLowerCase().replace(/\s+/g, ' ') === norm);
        if (idx >= 0) {
          next[idx] = {
            ...next[idx],
            conversion: r.conversion ?? next[idx].conversion,
            mrp: r.mrp ?? next[idx].mrp,
            salePrice: r.salePrice ?? next[idx].salePrice,
            purchasePrice: r.purchasePrice ?? next[idx].purchasePrice,
            availableCases: r.availableCases ?? next[idx].availableCases,
            readyForPickup: r.readyForPickup ?? next[idx].readyForPickup,
            outForDelivery: r.outForDelivery ?? next[idx].outForDelivery,
            distributed: r.distributed ?? next[idx].distributed,
            batchCode: r.batchCode ?? next[idx].batchCode,
            expiryDate: r.expiryDate ?? next[idx].expiryDate,
            updatedAt: now,
          };
          updated++;
        } else {
          next.push({
            id: `sku-${Date.now()}-${added}`,
            name: r.name.trim(),
            category: r.category ?? inferCategory(r.name),
            conversion: r.conversion ?? 24,
            mrp: r.mrp ?? 0,
            salePrice: r.salePrice ?? 0,
            purchasePrice: r.purchasePrice ?? 0,
            availableCases: r.availableCases ?? 0,
            readyForPickup: r.readyForPickup ?? 0,
            outForDelivery: r.outForDelivery ?? 0,
            distributed: r.distributed ?? 0,
            reorderLevel: 10,
            batchCode: r.batchCode ?? '',
            expiryDate: r.expiryDate ?? '',
            supplier: 'Excel Import',
            notes: '',
            updatedAt: now,
          });
          added++;
        }
      }
      return next;
    });

    setSettings((s) => ({
      ...s,
      dataSourceNote: `Last imported ${rows.length} rows on ${new Date().toLocaleDateString('en-IN')}`,
    }));
    return { added, updated };
  };

  const handleBulkPriceUpdate = (opts: {
    category: 'All' | ProductCategory;
    target: 'salePrice' | 'purchasePrice' | 'both';
    mode: 'percent' | 'flat';
    value: number;
  }) => {
    let count = 0;
    const apply = (price: number) => {
      if (price <= 0) return price;
      const next = opts.mode === 'percent' ? price * (1 + opts.value / 100) : price + opts.value;
      return Math.max(0, Math.round(next * 100) / 100);
    };
    setProducts((prev) =>
      prev.map((p) => {
        if (p.category === 'Free / Scheme' || p.category === 'Misc / Charges') return p;
        if (opts.category !== 'All' && p.category !== opts.category) return p;
        count++;
        return {
          ...p,
          salePrice: opts.target === 'purchasePrice' ? p.salePrice : apply(p.salePrice),
          purchasePrice: opts.target === 'salePrice' ? p.purchasePrice : apply(p.purchasePrice),
          updatedAt: new Date().toISOString(),
        };
      })
    );
    return count;
  };

  const handleResetAllData = () => {
    const freshProducts = buildInitialProducts();
    setProducts(freshProducts);
    setBills(buildInitialBills(freshProducts));
    setParties(INITIAL_PARTIES);
    setLogs(buildInitialLogs());
    setSettings(DEFAULT_SETTINGS);
    setIsOwnerUnlocked(true);
    showToast('Restored original 171 Excel products');
  };

  const handleToggleLock = () => {
    if (!settings.pinEnabled) return;
    if (isOwnerUnlocked) {
      setIsOwnerUnlocked(false);
      setInlinePriceEdit(false);
      showToast('Cost editing locked for staff view', 'info');
    } else {
      setPinInput('');
      setPinError('');
      setShowPinPrompt(true);
    }
  };

  const handleVerifyPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === settings.ownerPin) {
      setIsOwnerUnlocked(true);
      setShowPinPrompt(false);
      setPinInput('');
      setPinError('');
      showToast('Owner edit mode unlocked');
    } else {
      setPinError('Incorrect PIN. Please try again.');
    }
  };

  return (
    <div className="min-h-screen bg-[#F4F6FA] text-slate-900">
      {/* Desktop Sidebar */}
      <DesktopSidebar
        activeTab={activeTab}
        onSelect={setActiveTab}
        businessName={settings.businessName}
        alertCount={alertCount}
        pendingDispatchCount={pendingDispatchCount}
        totalSkus={products.length}
        onNewBill={() => setShowNewBill(true)}
        pinEnabled={settings.pinEnabled}
        isUnlocked={isOwnerUnlocked}
        onToggleLock={handleToggleLock}
      />

      {/* Mobile Sticky Top Header (Compact 52px for <=15% total sticky cap) */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 flex items-center justify-between gap-3 bg-white/95 backdrop-blur-md border-b border-slate-200 pt-safe no-print">
        <div className="flex items-center gap-2.5 min-w-0">
          <BrandLogo className="h-9 w-9 rounded-lg" />
          <span className="font-display text-sm font-bold text-slate-900 truncate whitespace-nowrap">
            {PAGE_TITLES[activeTab]}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {settings.pinEnabled && (
            <button
              type="button"
              onClick={handleToggleLock}
              aria-label={isOwnerUnlocked ? 'Lock cost editing' : 'Unlock cost editing'}
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg border border-slate-200 text-slate-700"
            >
              {isOwnerUnlocked ? (
                <Unlock className="h-4 w-4 text-emerald-700" />
              ) : (
                <Lock className="h-4 w-4 text-amber-700" />
              )}
            </button>
          )}
          <PWAInstallButton variant="header" />
          <button
            type="button"
            onClick={() => setShowNewBill(true)}
            className="min-h-[38px] inline-flex items-center gap-1 rounded-lg bg-blue-700 px-3 text-xs font-semibold text-white whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Bill</span>
          </button>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="lg:pl-64 pb-20 lg:pb-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 lg:pt-6">
          {/* Desktop Section Header */}
          <div className="hidden lg:flex lg:items-center lg:justify-between gap-4 mb-5 no-print">
            <div>
              <h1 className="font-display text-xl font-bold text-slate-900">
                {activeTab === 'home'
                  ? 'Distribution Overview'
                  : activeTab === 'stock'
                  ? 'Inventory, Rates & Expiry'
                  : activeTab === 'bills'
                  ? 'Bill Book & Dispatch'
                  : activeTab === 'insights'
                  ? 'Demand, Expiry & Margin Report'
                  : 'Business Tools, Excel Sync & APK'}
              </h1>
              <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                {products.length} items · {pendingDispatchCount} active dispatches · {alertCount} expiry alerts
              </p>
            </div>
          </div>

          {activeTab === 'home' && (
            <HomeView
              businessName={settings.businessName}
              tagline={settings.tagline}
              products={products}
              bills={bills}
              expiryAlertDays={settings.expiryAlertDays}
              onNavigateTab={setActiveTab}
              onOpenStockFilter={handleOpenStockFilter}
              onNewBill={() => setShowNewBill(true)}
              onOpenAddProduct={() => setEditingProduct(null)}
              onOpenProduct={(p) => setEditingProduct(p)}
              onEnableInlinePriceEdit={() => {
                if (!canEditCosts) {
                  setPinInput('');
                  setPinError('');
                  setShowPinPrompt(true);
                  return;
                }
                setStockFilter('all');
                setInlinePriceEdit(true);
                setActiveTab('stock');
              }}
              onOpenBill={(b) => setPreviewBill(b)}
              onAdvanceBillStatus={handleAdvanceBillStatus}
            />
          )}

          {activeTab === 'stock' && (
            <StockView
              products={products}
              filter={stockFilter}
              onChangeFilter={setStockFilter}
              inlineEdit={inlinePriceEdit}
              onToggleInlineEdit={() => setInlinePriceEdit((v) => !v)}
              expiryAlertDays={settings.expiryAlertDays}
              canEditCosts={canEditCosts}
              onRequestUnlock={() => {
                setPinInput('');
                setPinError('');
                setShowPinPrompt(true);
              }}
              onSelectProduct={(p) => setEditingProduct(p)}
              onAddProduct={() => setEditingProduct(null)}
              onQuickAddCase={handleQuickAddCase}
              onQuickCreateProduct={handleQuickCreateProduct}
              onQuickPriceSave={handleQuickPriceSave}
            />
          )}

          {activeTab === 'bills' && (
            <BillsView
              bills={bills}
              parties={parties}
              onNewBill={() => setShowNewBill(true)}
              onOpenBill={(b) => setPreviewBill(b)}
              onAdvanceBillStatus={handleAdvanceBillStatus}
              onRecordPayment={handleRecordPayment}
              onAddParty={handleAddParty}
            />
          )}

          {activeTab === 'insights' && (
            <InsightsView
              products={products}
              expiryAlertDays={settings.expiryAlertDays}
              onSelectProduct={(p) => setEditingProduct(p)}
            />
          )}

          {activeTab === 'more' && (
            <MoreView
              settings={settings}
              products={products}
              bills={bills}
              logs={logs}
              canEditCosts={canEditCosts}
              onRequestUnlock={() => {
                setPinInput('');
                setPinError('');
                setShowPinPrompt(true);
              }}
              onUpdateSettings={setSettings}
              onImportProducts={handleImportProducts}
              onBulkPriceUpdate={handleBulkPriceUpdate}
              onResetAllData={handleResetAllData}
              onToast={showToast}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Tab Navigation */}
      <BottomNav
        activeTab={activeTab}
        onSelect={setActiveTab}
        alertCount={alertCount}
        pendingDispatchCount={pendingDispatchCount}
      />

      {/* Product Editor / Add Modal */}
      {editingProduct !== undefined && (
        <ProductEditorModal
          product={editingProduct}
          canEditCosts={canEditCosts}
          onRequestUnlock={() => {
            setPinInput('');
            setPinError('');
            setShowPinPrompt(true);
          }}
          onClose={() => setEditingProduct(undefined)}
          onSave={handleSaveProduct}
          onDelete={handleDeleteProduct}
          onQuickMove={handleQuickMove}
        />
      )}

      {/* New Bill Modal */}
      {showNewBill && (
        <NewBillModal
          products={products}
          parties={parties}
          invoicePrefix={settings.invoicePrefix}
          nextSequence={nextInvoiceSequence}
          defaultGstPercent={settings.defaultGstPercent}
          onClose={() => setShowNewBill(false)}
          onCreateBill={handleCreateBill}
        />
      )}

      {/* Invoice Print / Share Modal */}
      {previewBill && (
        <InvoicePreviewModal
          bill={previewBill}
          settings={settings}
          onClose={() => setPreviewBill(null)}
          onToast={(t) => showToast(t)}
        />
      )}

      {/* Owner PIN Unlock Modal */}
      {showPinPrompt && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4">
          <form
            onSubmit={handleVerifyPin}
            className="w-full max-w-xs rounded-2xl bg-white p-6 shadow-xl border border-slate-200 animate-sheet-in space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Owner PIN Required
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter PIN to unlock cost and rate edits
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPinPrompt(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              maxLength={6}
              value={pinInput}
              onChange={(e) => {
                setPinInput(e.target.value.replace(/\D/g, ''));
                setPinError('');
              }}
              placeholder="••••"
              className="w-full min-h-[46px] rounded-xl border border-slate-300 text-center font-mono text-xl tracking-[0.4em] focus:border-blue-600 focus:outline-none"
            />
            {pinError && <div className="text-xs font-semibold text-rose-700">{pinError}</div>}
            <button
              type="submit"
              className="w-full min-h-[44px] rounded-xl bg-blue-700 text-sm font-semibold text-white hover:bg-blue-800"
            >
              Unlock Editing
            </button>
          </form>
        </div>
      )}

      <OfflineIndicator />
      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}
