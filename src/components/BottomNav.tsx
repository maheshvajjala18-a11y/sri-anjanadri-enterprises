import React from 'react';
import { Home, Package, ReceiptText, TrendingUp, Settings } from 'lucide-react';
import type { TabId } from '../types';

interface BottomNavProps {
  activeTab: TabId;
  onSelect: (tab: TabId) => void;
  alertCount: number;
  pendingDispatchCount: number;
}

const NAV_ITEMS: { id: TabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'stock', label: 'Stock', icon: Package },
  { id: 'bills', label: 'Bills', icon: ReceiptText },
  { id: 'insights', label: 'Insights', icon: TrendingUp },
  { id: 'more', label: 'More', icon: Settings },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  onSelect,
  alertCount,
  pendingDispatchCount,
}) => {
  return (
    <nav
      aria-label="Primary mobile navigation"
      className="lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe no-print"
    >
      <div className="grid grid-cols-5 h-[60px]">
        {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const badge =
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
              className={`relative flex flex-col items-center justify-center min-h-[44px] transition-colors ${
                isActive ? 'text-blue-700' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className="absolute top-0 left-1/2 -translate-x-1/2 h-[2px] w-8 rounded-full bg-blue-700"
                />
              )}
              <span className="relative">
                <Icon className="h-[21px] w-[21px]" />
                {badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-[16px] rounded-full bg-rose-600 px-1 text-[9px] font-bold leading-[16px] text-white text-center font-mono tabular-nums">
                    {badge > 99 ? '99+' : badge}
                  </span>
                )}
              </span>
              <span className={`mt-1 text-[11px] leading-none whitespace-nowrap ${isActive ? 'font-semibold' : 'font-medium'}`}>
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
