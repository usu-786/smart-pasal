import {
  BarChart3,
  Bell,
  Box,
  Boxes,
  CreditCard,
  HelpCircle,
  Layers,
  Mic,
  PackagePlus,
  Receipt,
  Settings,
  Store,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatRs, t, todayISO } from '../data/i18n';
import { getPreset } from '../data/presets';
import type { Lang, ModuleId, ShopData } from '../types';

interface DashboardViewProps {
  data: ShopData;
  lang: Lang;
  onNavigate: (mod: ModuleId) => void;
  onOpenSetup: () => void;
  onOpenVoice: () => void;
}

type AlertTab = 'all' | 'stock' | 'credit' | 'bills';

interface AlertEntry {
  id: string;
  type: Exclude<AlertTab, 'all'>;
  title: string;
  detail: string;
  target: ModuleId;
}

export function DashboardView({ data, lang, onNavigate, onOpenSetup, onOpenVoice }: DashboardViewProps) {
  const [alertTab, setAlertTab] = useState<AlertTab>('all');
  const active = useMemo(() => new Set(data.modules), [data.modules]);
  const preset = getPreset(data.industry);
  const today = todayISO();

  const todaySales = useMemo(() => {
    const todays = data.sales.filter(s => s.date.slice(0, 10) === today);
    return {
      count: todays.length,
      total: todays.reduce((sum, s) => sum + s.total, 0),
    };
  }, [data.sales, today]);

  const toCollect = useMemo(() => data.customers.reduce((sum, c) => sum + Math.max(0, c.balance), 0), [data.customers]);
  const toPay = useMemo(() => data.suppliers.reduce((sum, s) => sum + Math.max(0, s.balance), 0), [data.suppliers]);
  const lowItems = useMemo(() => data.products.filter(p => p.qty <= p.minAlert), [data.products]);

  const alerts = useMemo<AlertEntry[]>(() => {
    const list: AlertEntry[] = [];
    for (const p of lowItems) {
      list.push({
        id: `stk-${p.id}`,
        type: 'stock',
        title: p.qty === 0 ? `${p.name} is out of stock` : `${p.name} is running low`,
        detail: `Stock: ${p.qty} ${p.unit} (min ${p.minAlert})`,
        target: active.has('inventory') ? 'inventory' : 'products',
      });
    }
    for (const c of data.customers.filter(x => x.balance > 0)) {
      list.push({
        id: `crd-${c.id}`,
        type: 'credit',
        title: `${c.name} has udhar due`,
        detail: formatRs(c.balance),
        target: active.has('udhar') ? 'udhar' : 'customers',
      });
    }
    for (const s of data.suppliers.filter(x => x.balance > 0)) {
      list.push({
        id: `bil-${s.id}`,
        type: 'bills',
        title: `${s.company} bill payable`,
        detail: formatRs(s.balance),
        target: active.has('udhar') ? 'udhar' : 'suppliers',
      });
    }
    return list;
  }, [lowItems, data.customers, data.suppliers, active]);

  const filteredAlerts = useMemo(
    () => (alertTab === 'all' ? alerts : alerts.filter(a => a.type === alertTab)),
    [alerts, alertTab],
  );

  const categories = useMemo(() => {
    const map = new Map<string, { count: number; units: number; value: number }>();
    for (const p of data.products) {
      const cur = map.get(p.category) || { count: 0, units: 0, value: 0 };
      cur.count += 1;
      cur.units += p.qty;
      cur.value += p.qty * p.sell;
      map.set(p.category, cur);
    }
    return Array.from(map.entries()).sort((a, b) => b[1].value - a[1].value);
  }, [data.products]);

  const last7Days = useMemo(() => {
    const days: { key: string; label: string; total: number; count: number }[] = [];
    for (let i = 6; i >= 0; i -= 1) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(lang === 'ne' ? 'ne-NP' : 'en-US', { weekday: 'short' });
      const matching = data.sales.filter(s => s.date.slice(0, 10) === key);
      days.push({
        key,
        label,
        total: matching.reduce((sum, s) => sum + s.total, 0),
        count: matching.length,
      });
    }
    return days;
  }, [data.sales, lang]);

  const maxSale = Math.max(...last7Days.map(d => d.total), 1);

  const shortcuts = [
    {
      show: active.has('pos'),
      title: lang === 'ne' ? 'सामान बेच्नुहोस्' : 'Sell something',
      sub: lang === 'ne' ? 'बिलिङ स्क्रिन खोल्नुहोस्' : 'Open the billing screen',
      icon: Receipt,
      iconBg: 'bg-gradient-to-br from-[#B8333B] to-[#7D1D23] text-white',
      onClick: () => onNavigate('pos'),
    },
    {
      show: active.has('products'),
      title: lang === 'ne' ? 'नयाँ सामान थप्नुहोस्' : 'Add a new item',
      sub: lang === 'ne' ? 'नाम, मूल्य र स्टक' : 'Name, prices and a photo',
      icon: Box,
      iconBg: 'bg-[#F3DDD8] text-[#8E242A] dark:bg-[#4B2326] dark:text-[#F5B4B8]',
      onClick: () => onNavigate('products'),
    },
    {
      show: active.has('purchases'),
      title: lang === 'ne' ? 'किनेको स्टक थप्नुहोस्' : 'Add stock you bought',
      sub: lang === 'ne' ? 'सप्लायरबाट आएको सामान' : 'Record new stock from a supplier',
      icon: PackagePlus,
      iconBg: 'bg-[#F4E6C8] text-[#9A2E2B] dark:bg-[#443120] dark:text-[#F2C38B]',
      onClick: () => onNavigate('purchases'),
    },
    {
      show: active.has('udhar'),
      title: lang === 'ne' ? 'उधारो उठाउनुहोस्' : 'Collect udhar money',
      sub: lang === 'ne' ? 'उधारो र भुक्तानी' : 'Credit and payments',
      icon: CreditCard,
      iconBg: 'bg-[#D9EFEA] text-[#0D7A66] dark:bg-[#173C35] dark:text-[#6EE7D2]',
      onClick: () => onNavigate('udhar'),
    },
    {
      show: active.has('inventory'),
      title: lang === 'ne' ? 'स्टक' : 'Inventory',
      sub: lang === 'ne' ? 'स्टक विवरण हेर्नुहोस्' : 'Stock levels',
      icon: Boxes,
      iconBg: 'bg-[#EAE4D7] text-[#4C433B] dark:bg-[#342A24] dark:text-[#E5D7C8]',
      onClick: () => onNavigate('inventory'),
    },
    {
      show: active.has('products'),
      title: lang === 'ne' ? 'सामानहरू' : 'Products',
      sub: lang === 'ne' ? 'वर्ग अनुसार सबै सामान' : 'All items by category',
      icon: Box,
      iconBg: 'bg-[#F5E0DC] text-[#A13B41] dark:bg-[#4A2528] dark:text-[#F3B0B5]',
      onClick: () => onNavigate('products'),
    },
    {
      show: active.has('pos'),
      title: lang === 'ne' ? 'बिक्री' : 'Sales',
      sub: lang === 'ne' ? 'आजका बिलहरू' : 'Bills from today',
      icon: Receipt,
      iconBg: 'bg-[#EAE5DC] text-[#4B443E] dark:bg-[#332A24] dark:text-[#E5DACF]',
      onClick: () => onNavigate('pos'),
    },
    {
      show: active.has('staff'),
      title: lang === 'ne' ? 'कर्मचारी' : 'Employees',
      sub: lang === 'ne' ? 'हाजिरी र तलब' : 'Attendance and salary',
      icon: UserCheck,
      iconBg: 'bg-[#F3DDD8] text-[#9A262D] dark:bg-[#4A2326] dark:text-[#F5B0B5]',
      onClick: () => onNavigate('staff'),
    },
    {
      show: active.has('expenses'),
      title: lang === 'ne' ? 'खर्च राख्नुहोस्' : 'Add a shop expense',
      sub: lang === 'ne' ? 'भाडा, तलब, बिजुली, ढुवानी' : 'Rent, salary, electricity, transport',
      icon: Wallet,
      iconBg: 'bg-[#F5E5B8] text-[#9B6D12] dark:bg-[#443518] dark:text-[#F6D57A]',
      onClick: () => onNavigate('expenses'),
    },
    {
      show: active.has('reports'),
      title: lang === 'ne' ? 'रिपोर्ट' : 'Reports',
      sub: lang === 'ne' ? 'नाफा र खर्च हिसाब' : 'Profit and expenses',
      icon: BarChart3,
      iconBg: 'bg-[#DCF0E8] text-[#0E7A60] dark:bg-[#163B32] dark:text-[#74E5C9]',
      onClick: () => onNavigate('reports'),
    },
    {
      show: true,
      title: lang === 'ne' ? 'सेटिङ्स' : 'Settings',
      sub: lang === 'ne' ? 'पसल, बैंक र QR' : 'Shop, bank and QR',
      icon: Settings,
      iconBg: 'bg-[#F3DDD8] text-[#8F242B] dark:bg-[#482225] dark:text-[#F2ACB1]',
      onClick: () => onNavigate('settings'),
    },
    {
      show: true,
      title: lang === 'ne' ? 'कसरी चलाउने' : 'How to use this app',
      sub: lang === 'ne' ? 'सजिलै बुझिने चार चरण' : 'Four simple steps, explained slowly',
      icon: HelpCircle,
      iconBg: 'bg-[#E9E2D4] text-[#5B5248] dark:bg-[#352C25] dark:text-[#DFD5C8]',
      onClick: onOpenSetup,
    },
  ].filter(s => s.show);

  return (
    <div className="space-y-5 sm:space-y-6">
      {/* Greeting */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#231915] dark:text-[#F8EFE5] break-words">
          {t(lang, 'namaste')}, {data.owner}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-[#7A6A5B] dark:text-[#BCA997]">
          {lang === 'ne'
            ? 'सुरु गर्न तलका ठूला बटनमा थिच्नुहोस्।'
            : 'Tap one of the big buttons below. That is all you need to start.'}
        </p>
      </div>

      {/* Espresso Voice Banner */}
      <div className="bg-gradient-to-r from-[#4E3129] via-[#5A3A31] to-[#634237] text-white rounded-2xl px-4 sm:px-5 py-4 flex flex-col md:flex-row md:items-center justify-between gap-3.5 sm:gap-4 shadow-md border border-[#724D41]/40">
        <div className="flex items-start sm:items-center gap-3 sm:gap-4 min-w-0">
          <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-[#B8333B] to-[#842127] flex items-center justify-center shrink-0 shadow-sm">
            <Mic className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="text-[15px] sm:text-base font-bold leading-snug">
              {lang === 'ne' ? 'तपाईंलाई जे चाहिन्छ भन्नुहोस्' : 'Just say what you need'}
            </div>
            <div className="text-xs sm:text-[13px] text-[#E6D6C9] mt-0.5 leading-snug">
              {lang === 'ne'
                ? 'बिक्री, स्टक वा उधारो सोध्नुहोस् — वा आवाजबाट ग्राहक थप्नुहोस्। नेपाली र अंग्रेजी उपलब्ध छ।'
                : 'Ask about sales, stock or udhar — or add a customer by voice. Nepali and English supported.'}
            </div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('settings')}
            className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-full bg-white/12 hover:bg-white/20 border border-white/25 text-xs font-medium text-white whitespace-nowrap transition-colors cursor-pointer"
          >
            <Store className="w-3.5 h-3.5" />
            <span>{lang === 'ne' ? preset.labelNe : preset.label}</span>
          </button>
          <button
            type="button"
            onClick={onOpenVoice}
            className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-full bg-white/18 hover:bg-white/28 border border-white/30 text-xs font-semibold text-white whitespace-nowrap transition-colors cursor-pointer"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>{lang === 'ne' ? 'आवाजमा सोध्नुहोस्' : 'Ask by voice'}</span>
          </button>
        </div>
      </div>

      {/* Shortcuts 4-column grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-[#2B201A] dark:text-[#F5EBE0]">
            {lang === 'ne' ? 'छिटो कामहरू' : 'Shortcuts'}
          </h2>
          <span className="text-xs text-[#8A7866] dark:text-[#B4A18E]">
            {lang === 'ne' ? 'सबै एकै ट्यापमा' : 'Everything in one tap'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5 sm:gap-3.5">
          {shortcuts.map(item => {
            const Icon = item.icon;
            return (
              <button
                key={item.title}
                type="button"
                onClick={item.onClick}
                className="group flex items-center gap-3 sm:gap-3.5 p-3 sm:p-4 rounded-2xl bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] hover:border-[#C9A882] dark:hover:border-[#6A4E42] hover:shadow-md active:scale-[0.99] transition-all text-left cursor-pointer"
              >
                <div className={`w-10 h-10 sm:w-11 sm:h-11 rounded-xl flex items-center justify-center shrink-0 shadow-xs ${item.iconBg}`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] font-bold text-[#261B16] dark:text-[#F7EDE2] truncate">
                    {item.title}
                  </div>
                  <div className="text-xs text-[#807060] dark:text-[#B5A391] truncate mt-0.5">
                    {item.sub}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Alerts + Products by category row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Alerts Card */}
        <div
          id="alerts-section"
          className="scroll-mt-24 bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-2xl p-5 space-y-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#2C201B] dark:text-[#F5EBE0]" />
              <h2 className="text-sm font-bold text-[#2C201B] dark:text-[#F5EBE0]">
                {lang === 'ne' ? 'सूचनाहरू' : 'Alerts'}
              </h2>
            </div>
            <span className="min-w-7 h-7 px-2 rounded-full bg-gradient-to-br from-[#B8333B] to-[#842127] text-white text-xs font-bold font-mono tabular-nums flex items-center justify-center">
              {alerts.length}
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            {([
              ['all', 'All', alerts.length],
              ['stock', 'Stock', alerts.filter(a => a.type === 'stock').length],
              ['credit', 'Credit', alerts.filter(a => a.type === 'credit').length],
              ['bills', 'Bills', alerts.filter(a => a.type === 'bills').length],
            ] as [AlertTab, string, number][]).map(([id, label, count]) => (
              <button
                key={id}
                type="button"
                onClick={() => setAlertTab(id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                  alertTab === id
                    ? 'bg-[#9B2930] text-white'
                    : 'bg-[#F3E9D6] dark:bg-[#352822] text-[#665547] dark:text-[#D5C3B1] hover:bg-[#EAE0CA]'
                }`}
              >
                <span>{label}</span>
                <span className="font-mono tabular-nums opacity-85">{count}</span>
              </button>
            ))}
          </div>

          {filteredAlerts.length === 0 ? (
            <p className="text-sm text-[#7A6A5B] dark:text-[#B5A391] py-4">{t(lang, 'allStockHealthy')}</p>
          ) : (
            <ul className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
              {filteredAlerts.slice(0, 5).map(alert => (
                <li key={alert.id} className="py-2.5 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-[#2B201A] dark:text-[#F5EBE0] truncate">
                      {alert.title}
                    </div>
                    <div className="text-xs font-mono tabular-nums text-[#807060] dark:text-[#B5A391]">
                      {alert.detail}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(alert.target)}
                    className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E9D6] dark:bg-[#3A2B24] text-[#2B201A] dark:text-[#F5EBE0] hover:bg-[#9B2930] hover:text-white transition-colors shrink-0 cursor-pointer"
                  >
                    Open
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Products by category Card */}
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#2C201B] dark:text-[#F5EBE0]" />
              <div>
                <h2 className="text-sm font-bold text-[#2C201B] dark:text-[#F5EBE0]">
                  {lang === 'ne' ? 'वर्ग अनुसार सामान' : 'Products by category'}
                </h2>
              </div>
            </div>
            {active.has('products') && (
              <button
                type="button"
                onClick={() => onNavigate('products')}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-[#F3E9D6] dark:bg-[#3A2B24] text-[#6B2327] dark:text-[#F3B0B5] hover:bg-[#EBDDC2] transition-colors cursor-pointer whitespace-nowrap"
              >
                View all
              </button>
            )}
          </div>
          <p className="text-xs text-[#807060] dark:text-[#B5A391] -mt-2">
            Tap any category or item to manage stock and prices.
          </p>
          <ul className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
            {categories.slice(0, 5).map(([cat, info]) => (
              <li key={cat} className="py-2.5 flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={() => active.has('products') && onNavigate('products')}
                  className="min-w-0 text-left flex-1 hover:text-[#9B2930] transition-colors cursor-pointer"
                >
                  <div className="text-sm font-semibold text-[#2B201A] dark:text-[#F5EBE0] truncate">{cat}</div>
                  <div className="text-xs text-[#807060] dark:text-[#B5A391] tabular-nums">
                    {info.count} {info.count === 1 ? 'item' : 'items'} · {info.units} units in stock
                  </div>
                </button>
                <div className="text-xs font-mono tabular-nums font-semibold text-[#665547] dark:text-[#E2D1BF] whitespace-nowrap">
                  {formatRs(info.value)}
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Compact KPI summary strip */}
      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-3.5">
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-2xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391] truncate">{t(lang, 'moneyInToday')}</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#261B16] dark:text-[#F7EDE2] break-words">{formatRs(todaySales.total)}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">{todaySales.count} bills today</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-2xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391] truncate">{t(lang, 'moneyToCollect')}</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#9B2930] dark:text-[#F39DA2] break-words">{formatRs(toCollect)}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">{data.customers.filter(c => c.balance > 0).length} customers due</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-2xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391] truncate">{t(lang, 'moneyToPay')}</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#261B16] dark:text-[#F7EDE2] break-words">{formatRs(toPay)}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">{data.suppliers.filter(s => s.balance > 0).length} suppliers due</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-2xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391] truncate">{t(lang, 'itemsToRestock')}</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#261B16] dark:text-[#F7EDE2]">{lowItems.length}</div>
          <div className="mt-0.5 text-xs text-[#9B2930] dark:text-[#F39DA2]">{lowItems.filter(p => p.qty === 0).length} out of stock</div>
        </div>
      </div>

      {/* 7-day Sales Chart */}
      {active.has('pos') && (
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-bold text-[#2C201B] dark:text-[#F5EBE0]">{t(lang, 'salesLast7Days')}</h2>
            <span className="text-xs font-mono tabular-nums text-[#807060] dark:text-[#B5A391]">
              {formatRs(last7Days.reduce((s, d) => s + d.total, 0))} total
            </span>
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-3 items-end h-40 sm:h-44 pt-4">
            {last7Days.map(day => {
              const pct = day.total > 0 ? Math.max(8, Math.round((day.total / maxSale) * 100)) : 2;
              const isToday = day.key === today;
              return (
                <div key={day.key} className="group flex flex-col items-center h-full justify-end min-w-0">
                  <span className="text-[10px] sm:text-[11px] font-mono tabular-nums text-[#807060] dark:text-[#B5A391] mb-1 truncate max-w-full">
                    {day.total > 0 ? `${Math.round(day.total / 100) / 10}k` : '0'}
                  </span>
                  <div className="w-full flex-1 flex items-end">
                    <div
                      title={`${day.key}: ${formatRs(day.total)} (${day.count} bills)`}
                      style={{ height: `${pct}%` }}
                      className={`w-full rounded-t-lg transition-opacity ${
                        isToday
                          ? 'bg-gradient-to-t from-[#7D1D23] to-[#B8333B]'
                          : day.total > 0
                          ? 'bg-[#53352D]/80 dark:bg-[#B08C76] group-hover:opacity-80'
                          : 'bg-[#E5D7BC] dark:bg-[#3A2C26]'
                      }`}
                    />
                  </div>
                  <span className={`mt-2 text-[10px] sm:text-xs truncate max-w-full ${isToday ? 'font-bold text-[#9B2930] dark:text-[#F39DA2]' : 'text-[#807060] dark:text-[#B5A391]'}`}>
                    {day.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
