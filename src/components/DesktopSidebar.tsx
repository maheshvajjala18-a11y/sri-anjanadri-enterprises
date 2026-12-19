import React from 'react';
import {
  Home,
  Package,
  ReceiptText,
  TrendingUp,
  Settings,
  Plus,
  Lock,
  Unlock,
} from 'lucide-react';
import type { TabId } from '../types';
import { PWAInstallButton } from './PWAInstallButton';
import { BrandLogo } from './BrandLogo';

interface DesktopSidebarProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  businessName: string;
  alertCount: number;
  pendingDispatchCount: number;
  totalSkus: number;
  onNewBill: () => void;
  pinEnabled: boolean;
  isUnlocked: boolean;
  onToggleLock: () => void;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Dashboard', icon: Home },
  { id: 'stock', label: 'Inventory & Prices', icon: Package },
  { id: 'bills', label: 'Bill Book & Dispatch', icon: ReceiptText },
  { id: 'insights', label: 'Demand & Expiry', icon: TrendingUp },
  { id: 'more', label: 'Tools & APK Guide', icon: Settings },
];

export const DesktopSidebar: React.FC<DesktopSidebarProps> = ({
  activeTab,
  onSelect,
  businessName,
  alertCount,
  pendingDispatchCount,
  totalSkus,
  onNewBill,
  pinEnabled,
  isUnlocked,
  onToggleLock,
}) => {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 border-r border-slate-200 bg-white z-30 no-print">
      <div className="flex flex-col px-5 pt-6 pb-5 border-b border-slate-100">
        <div className="flex items-center gap-3">
          <BrandLogo className="h-12 w-12 rounded-xl" />
          <div className="min-w-0">
            <div className="font-display text-sm font-bold text-slate-900 leading-tight truncate">
              {businessName}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {totalSkus} catalog items
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onNewBill}
          className="mt-5 w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 active:scale-[0.99] transition whitespace-nowrap"
        >
          <Plus className="h-4 w-4" />
          <span>Create New Bill</span>
        </button>
      </div>

      <nav aria-label="Desktop navigation" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const count =
            id === 'bills' && pendingDispatchCount > 0
              ? pendingDispatchCount
              : id === 'insights' && alertCount > 0
              ? alertCount
              : 0;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelect(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 text-blue-800 font-semibold'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
              }`}
            >
              <Icon className={`h-[18px] w-[18px] shrink-0 ${isActive ? 'text-blue-700' : 'text-slate-400'}`} />
              <span className="flex-1 text-left truncate">{label}</span>
              {count > 0 && (
                <span className="font-mono text-xs font-semibold tabular-nums text-rose-700">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-100 space-y-2.5">
        {pinEnabled && (
          <button
            type="button"
            onClick={onToggleLock}
            className="w-full min-h-[40px] flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition whitespace-nowrap"
          >
            {isUnlocked ? (
              <>
                <Unlock className="h-3.5 w-3.5 text-emerald-700" />
                <span>Owner Edit Unlocked</span>
              </>
            ) : (
              <>
                <Lock className="h-3.5 w-3.5 text-amber-700" />
                <span>Unlock Cost Editing</span>
              </>
            )}
          </button>
        )}
        <div className="flex justify-center">
          <PWAInstallButton variant="header" />
        </div>
        <div className="text-[11px] text-slate-400 text-center">
          Saved locally on this device
        </div>
      </div>
    </aside>
  );
};
