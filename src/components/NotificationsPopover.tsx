import { AlertTriangle, ArrowRight, CheckCheck, HandCoins, Receipt, Settings } from 'lucide-react';
import { useEffect, useRef } from 'react';
import type { ModuleId } from '../types';

export interface NotificationItem {
  id: string;
  type: 'out' | 'low' | 'credit' | 'bill';
  title: string;
  description: string;
  dateLabel: string;
  target: ModuleId;
}

interface NotificationsPopoverProps {
  open: boolean;
  onClose: () => void;
  items: NotificationItem[];
  readIds: Set<string>;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onSelect: (item: NotificationItem) => void;
  onOpenSettings: () => void;
  onViewAll: () => void;
}

export function NotificationsPopover({
  open,
  onClose,
  items,
  readIds,
  onMarkRead,
  onMarkAllRead,
  onSelect,
  onOpenSettings,
  onViewAll,
}: NotificationsPopoverProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const onClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (ref.current && !ref.current.contains(target) && !target?.closest('[data-notif-trigger]')) {
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onClickOutside);
    };
  }, [open, onClose]);

  if (!open) return null;

  const unreadCount = items.filter(i => !readIds.has(i.id)).length;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label="Notifications"
      className="fixed inset-x-3 top-[74px] sm:inset-x-auto sm:absolute sm:right-0 sm:top-[calc(100%+10px)] z-50 sm:w-[390px] max-w-[calc(100vw-1.5rem)] bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#42322B] rounded-2xl shadow-2xl shadow-[#3B261C]/20 overflow-hidden flex flex-col max-h-[min(520px,calc(100dvh-6rem))]"
    >
      {/* Header */}
      <div className="px-5 py-4 border-b border-[#EDE2CC] dark:border-[#3A2C26] flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <h3 className="text-[15px] font-bold text-[#241914] dark:text-[#F7EDE2]">Notifications</h3>
          <span className="min-w-6 h-6 px-2 rounded-full bg-[#F5E2DE] dark:bg-[#4A2528] text-[#9B2930] dark:text-[#F5B0B5] text-xs font-bold font-mono tabular-nums flex items-center justify-center">
            {items.length}
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              title="Mark all as read"
              aria-label="Mark all as read"
              className="w-8 h-8 rounded-full bg-[#F3E9D6] dark:bg-[#3A2B24] hover:bg-[#E7D8B9] dark:hover:bg-[#4A3830] text-[#5C4B3E] dark:text-[#E5D7C8] flex items-center justify-center transition-colors cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenSettings();
            }}
            title="Alert settings"
            aria-label="Alert settings"
            className="w-8 h-8 rounded-full bg-[#F3E9D6] dark:bg-[#3A2B24] hover:bg-[#E7D8B9] dark:hover:bg-[#4A3830] text-[#3D2E25] dark:text-[#EFE2D3] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Rows */}
      <div className="overflow-y-auto flex-1 divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
        {items.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-[#807060] dark:text-[#B5A391]">
            You are all caught up. No pending stock or payment alerts.
          </div>
        ) : (
          items.map(item => {
            const unread = !readIds.has(item.id);
            const isOut = item.type === 'out';
            const isLow = item.type === 'low';
            const isBill = item.type === 'bill';
            const iconWrap = isOut
              ? 'bg-[#F8E2E4] dark:bg-[#4D2427] text-[#A42832] dark:text-[#F5A8AF]'
              : isLow
              ? 'bg-[#F7ECC8] dark:bg-[#473818] text-[#A8750D] dark:text-[#F6D57A]'
              : isBill
              ? 'bg-[#EFE3CA] dark:bg-[#3D2F27] text-[#6B4A37] dark:text-[#E7C6AE]'
              : 'bg-[#F7ECC8] dark:bg-[#473818] text-[#9A6E12] dark:text-[#F6D57A]';
            const Icon = isOut || isLow ? AlertTriangle : isBill ? Receipt : HandCoins;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onMarkRead(item.id);
                  onSelect(item);
                }}
                className={`w-full text-left px-4 py-3.5 flex items-start gap-3 transition-colors cursor-pointer hover:bg-[#F7EEDC] dark:hover:bg-[#332620] ${
                  unread ? 'bg-[#FFFDF5] dark:bg-[#2E221D]' : ''
                }`}
              >
                <div className="w-2 pt-3.5 shrink-0 flex justify-center">
                  {unread && <span className="w-1.5 h-1.5 rounded-full bg-[#8E2228] dark:bg-[#F39DA2]" aria-hidden="true" />}
                </div>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${iconWrap}`}>
                  <Icon className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-[13.5px] font-semibold text-[#241914] dark:text-[#F7EDE2] truncate">
                      {item.title}
                    </span>
                    <span className="text-[11px] text-[#8C7B69] dark:text-[#B5A391] whitespace-nowrap shrink-0">
                      {item.dateLabel}
                    </span>
                  </div>
                  <p className="text-xs text-[#7D6C5C] dark:text-[#BCA997] mt-0.5 leading-snug">
                    {item.description}
                  </p>
                </div>
              </button>
            );
          })
        )}
      </div>

      {/* Footer */}
      <button
        type="button"
        onClick={() => {
          onClose();
          onViewAll();
        }}
        className="px-5 py-3.5 bg-[#F5E5E3] dark:bg-[#3B2424] hover:bg-[#EED8D5] dark:hover:bg-[#492C2C] border-t border-[#E6D4D0] dark:border-[#4A3130] text-[13px] font-bold text-[#8E2228] dark:text-[#F5B0B5] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      >
        <span>View all notifications</span>
        <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}
