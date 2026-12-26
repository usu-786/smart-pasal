import {
  BarChart3,
  Bell,
  Boxes,
  ChevronDown,
  ChevronUp,
  CreditCard,
  HelpCircle,
  History,
  Home,
  LogOut,
  Menu,
  Mic,
  Moon,
  Package,
  PackagePlus,
  Receipt,
  Search,
  Settings,
  Sparkles,
  Sun,
  Truck,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type ComponentType } from 'react';
import { BrandMark } from './components/BrandMark';
import { DashboardView } from './components/DashboardView';
import { ExpensesView } from './components/ExpensesView';
import { InventoryView } from './components/InventoryView';
import { LandingView } from './components/LandingView';
import { NotificationsPopover, type NotificationItem } from './components/NotificationsPopover';
import { PeopleView } from './components/PeopleView';
import { PosView } from './components/PosView';
import { ProductsView } from './components/ProductsView';
import { PurchasesView } from './components/PurchasesView';
import { ReportsView } from './components/ReportsView';
import { SettingsView } from './components/SettingsView';
import { SetupWizard } from './components/SetupWizard';
import { StaffView } from './components/StaffView';
import { VoiceAssistant } from './components/VoiceAssistant';
import { LANG_KEY, THEME_KEY, createDemoData, loadShopData, saveShopData } from './data/demoData';
import { formatRs, t } from './data/i18n';
import { MODULES } from './data/presets';
import type {
  AttendanceStatus,
  Customer,
  Employee,
  Expense,
  Lang,
  ModuleId,
  PaymentMethod,
  Product,
  Purchase,
  Sale,
  ShopData,
  Supplier,
} from './types';

const MODULE_ICONS: Record<ModuleId, ComponentType<{ className?: string }>> = {
  dashboard: Home,
  pos: Receipt,
  inventory: Boxes,
  products: Package,
  purchases: PackagePlus,
  customers: Users,
  suppliers: Truck,
  udhar: CreditCard,
  staff: UserCheck,
  expenses: Wallet,
  reports: BarChart3,
  settings: Settings,
};

function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export default function App() {
  const [data, setData] = useState<ShopData>(() => loadShopData());
  const [page, setPage] = useState<ModuleId>('dashboard');
  const [showLanding, setShowLanding] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [globalSearch, setGlobalSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState<{ query: string; seq: number }>({ query: '', seq: 0 });
  const [notifOpen, setNotifOpen] = useState(false);
  const [readNotifIds, setReadNotifIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('smartpasal_read_notifs_v1');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({ main: true, people: true, operations: true });
  const [setupOpen, setSetupOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [lang, setLang] = useState<Lang>(() => {
    try {
      return localStorage.getItem(LANG_KEY) === 'ne' ? 'ne' : 'en';
    } catch {
      return 'en';
    }
  });
  const [dark, setDark] = useState<boolean>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    saveShopData(data);
  }, [data]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    try {
      localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [dark]);

  useEffect(() => {
    try {
      localStorage.setItem(LANG_KEY, lang);
    } catch {
      // ignore
    }
  }, [lang]);

  useEffect(() => {
    if (!data.modules.includes(page)) {
      setPage('dashboard');
    }
  }, [data.modules, page]);

  useEffect(() => {
    if (!mobileNavOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileNavOpen]);

  const activeModules = useMemo(() => MODULES.filter(m => data.modules.includes(m.id)), [data.modules]);
  const groupedNav = useMemo(() => [
    { key: 'main', label: lang === 'ne' ? 'मुख्य' : 'MAIN', items: activeModules.filter(m => m.group === 'main') },
    { key: 'people', label: lang === 'ne' ? 'ग्राहक र उधारो' : 'PEOPLE & CREDIT', items: activeModules.filter(m => m.group === 'people') },
    { key: 'operations', label: lang === 'ne' ? 'सञ्चालन' : 'OPERATIONS', items: activeModules.filter(m => m.group === 'operations') },
  ].filter(g => g.items.length > 0), [activeModules, lang]);

  useEffect(() => {
    try {
      localStorage.setItem('smartpasal_read_notifs_v1', JSON.stringify(readNotifIds));
    } catch {
      // ignore
    }
  }, [readNotifIds]);

  const notifications = useMemo<NotificationItem[]>(() => {
    const items: NotificationItem[] = [];
    for (const p of data.products) {
      if (p.qty <= 0) {
        items.push({
          id: `out-${p.id}`,
          type: 'out',
          title: `${p.name} — Out of stock`,
          description: 'Stock is finished. Open Products to add stock soon.',
          dateLabel: 'Today',
          target: data.modules.includes('products') ? 'products' : 'inventory',
        });
      } else if (p.qty <= p.minAlert) {
        items.push({
          id: `low-${p.id}`,
          type: 'low',
          title: `${p.name} — Low stock`,
          description: `Only ${p.qty} ${p.unit} left in stock. Open Products to restock.`,
          dateLabel: 'Today',
          target: data.modules.includes('inventory') ? 'inventory' : 'products',
        });
      }
    }
    for (const c of data.customers.filter(x => x.balance > 0)) {
      items.push({
        id: `crd-${c.id}`,
        type: 'credit',
        title: `${c.name} — ${formatRs(c.balance)}`,
        description: 'Payment is pending. Collect udhar when you can.',
        dateLabel: 'Pending',
        target: data.modules.includes('udhar') ? 'udhar' : 'customers',
      });
    }
    for (const s of data.suppliers.filter(x => x.balance > 0)) {
      items.push({
        id: `bill-${s.id}`,
        type: 'bill',
        title: `${s.company} — ${formatRs(s.balance)}`,
        description: 'Supplier bill payable. Review in Udhar / Credit.',
        dateLabel: 'Payable',
        target: data.modules.includes('udhar') ? 'udhar' : 'suppliers',
      });
    }
    return items;
  }, [data.products, data.customers, data.suppliers, data.modules]);

  const readNotifSet = useMemo(() => new Set(readNotifIds), [readNotifIds]);
  const unreadNotifCount = useMemo(
    () => notifications.filter(n => !readNotifSet.has(n.id)).length,
    [notifications, readNotifSet],
  );

  const todayDisplay = useMemo(
    () => new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    [],
  );

  const pushActivity = (prev: ShopData, text: string) => [
    { id: uid('act'), text, time: new Date().toISOString() },
    ...prev.activities.slice(0, 29),
  ];

  const handleCompleteSale = (draft: Omit<Sale, 'id' | 'invoiceNo' | 'date'>): Sale => {
    const invoiceNo = `SB-${data.invoiceCounter}`;
    const created: Sale = {
      ...draft,
      id: uid('sale'),
      invoiceNo,
      date: new Date().toISOString(),
    };
    const due = Math.max(0, created.total - created.paid);
    setData(prev => ({
      ...prev,
      invoiceCounter: prev.invoiceCounter + 1,
      sales: [created, ...prev.sales],
      products: prev.products.map(p => {
        const line = created.lines.find(l => l.productId === p.id);
        return line ? { ...p, qty: Math.max(0, p.qty - line.qty) } : p;
      }),
      customers: created.customerId && due > 0
        ? prev.customers.map(c => (c.id === created.customerId ? { ...c, balance: c.balance + due } : c))
        : prev.customers,
      activities: pushActivity(prev, `Bill ${invoiceNo} completed for ${created.customerName} (${formatRs(created.total)} · ${created.method})`),
    }));
    return created;
  };

  const handleAdjustStock = (productId: string, delta: number) => {
    setData(prev => ({
      ...prev,
      products: prev.products.map(p => (p.id === productId ? { ...p, qty: Math.max(0, p.qty + delta) } : p)),
    }));
  };

  const handleSaveProduct = (product: Omit<Product, 'id'>, existingId?: string) => {
    setData(prev => {
      if (existingId) {
        return {
          ...prev,
          products: prev.products.map(p => (p.id === existingId ? { ...product, id: existingId } : p)),
          activities: pushActivity(prev, `Updated product "${product.name}"`),
        };
      }
      return {
        ...prev,
        products: [{ ...product, id: uid('p') }, ...prev.products],
        activities: pushActivity(prev, `Added product "${product.name}"`),
      };
    });
  };

  const handleDeleteProduct = (id: string) => {
    setData(prev => {
      const target = prev.products.find(p => p.id === id);
      return {
        ...prev,
        products: prev.products.filter(p => p.id !== id),
        activities: target ? pushActivity(prev, `Deleted product "${target.name}"`) : prev.activities,
      };
    });
  };

  const handleAddPurchase = (draft: Omit<Purchase, 'id' | 'billNo' | 'date'>) => {
    const maxNum = data.purchases.reduce((max, p) => {
      const m = Number(p.billNo.replace(/\D+/g, ''));
      return Number.isFinite(m) && m > max ? m : max;
    }, 209);
    const billNo = `PO-${maxNum + 1}`;
    const created: Purchase = { ...draft, id: uid('po'), billNo, date: new Date().toISOString() };
    const due = Math.max(0, created.total - created.paid);
    setData(prev => ({
      ...prev,
      purchases: [created, ...prev.purchases],
      products: prev.products.map(p => {
        const line = created.lines.find(l => l.productId === p.id);
        return line ? { ...p, qty: p.qty + line.qty, buy: line.cost } : p;
      }),
      suppliers: created.supplierId && due > 0
        ? prev.suppliers.map(s => (s.id === created.supplierId ? { ...s, balance: s.balance + due } : s))
        : prev.suppliers,
      activities: pushActivity(prev, `Recorded purchase ${billNo} from ${created.supplierName} (${formatRs(created.total)})`),
    }));
  };

  const handleAddCustomer = (c: Omit<Customer, 'id' | 'createdAt'>) => {
    const created: Customer = { ...c, id: uid('c'), createdAt: new Date().toISOString() };
    setData(prev => ({
      ...prev,
      customers: [created, ...prev.customers],
      activities: pushActivity(prev, `Added customer "${created.name}"`),
    }));
  };

  const handleAddSupplier = (s: Omit<Supplier, 'id' | 'createdAt'>) => {
    const created: Supplier = { ...s, id: uid('s'), createdAt: new Date().toISOString() };
    setData(prev => ({
      ...prev,
      suppliers: [created, ...prev.suppliers],
      activities: pushActivity(prev, `Added supplier "${created.company}"`),
    }));
  };

  const handleRecordPayment = (
    partyType: 'customer' | 'supplier',
    partyId: string,
    amount: number,
    method: Exclude<PaymentMethod, 'udhar'>,
    note: string,
  ) => {
    setData(prev => {
      const date = new Date().toISOString();
      if (partyType === 'customer') {
        const target = prev.customers.find(c => c.id === partyId);
        if (!target) return prev;
        return {
          ...prev,
          customers: prev.customers.map(c => (c.id === partyId ? { ...c, balance: Math.max(0, c.balance - amount) } : c)),
          customerPayments: [{ id: uid('cp'), partyId, partyName: target.name, amount, method, date, note }, ...prev.customerPayments],
          activities: pushActivity(prev, `Received ${formatRs(amount)} from ${target.name} (${method})`),
        };
      }
      const target = prev.suppliers.find(s => s.id === partyId);
      if (!target) return prev;
      return {
        ...prev,
        suppliers: prev.suppliers.map(s => (s.id === partyId ? { ...s, balance: Math.max(0, s.balance - amount) } : s)),
        supplierPayments: [{ id: uid('sp'), partyId, partyName: target.company, amount, method, date, note }, ...prev.supplierPayments],
        activities: pushActivity(prev, `Paid ${formatRs(amount)} to ${target.company} (${method})`),
      };
    });
  };

  const handleAddEmployee = (emp: Omit<Employee, 'id'>) => {
    setData(prev => ({
      ...prev,
      employees: [...prev.employees, { ...emp, id: uid('e') }],
      activities: pushActivity(prev, `Added staff member "${emp.name}"`),
    }));
  };

  const handleSetAttendance = (date: string, empId: string, status: AttendanceStatus) => {
    setData(prev => ({
      ...prev,
      attendance: {
        ...prev.attendance,
        [date]: { ...(prev.attendance[date] || {}), [empId]: status },
      },
    }));
  };

  const handleAddExpense = (exp: Omit<Expense, 'id'>) => {
    setData(prev => ({
      ...prev,
      expenses: [{ ...exp, id: uid('ex') }, ...prev.expenses],
      activities: pushActivity(prev, `Added expense "${exp.title}" (${formatRs(exp.amount)})`),
    }));
  };

  const handleDeleteExpense = (id: string) => {
    setData(prev => ({ ...prev, expenses: prev.expenses.filter(e => e.id !== id) }));
  };

  const handleUpdateShop = (patch: Partial<ShopData>) => {
    setData(prev => ({ ...prev, ...patch }));
  };

  const handleNavigate = (mod: ModuleId) => {
    setPage(mod);
    setMobileNavOpen(false);
  };

  const handleGlobalSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = globalSearch.trim();
    setAppliedSearch(prev => ({ query: q, seq: prev.seq + 1 }));
    setMobileSearchOpen(false);
    if (!q) return;
    const lower = q.toLowerCase();
    if (data.customers.some(c => c.name.toLowerCase().includes(lower)) && data.modules.includes('customers')) {
      setPage('customers');
    } else if (data.modules.includes('products')) {
      setPage('products');
    }
  };

  const handleViewAllNotifications = () => {
    setPage('dashboard');
    setTimeout(() => {
      document.getElementById('alerts-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  if (showLanding) {
    return <LandingView onEnterApp={() => setShowLanding(false)} />;
  }

  const latestActivity = data.activities[0];
  const renderNavContent = () => (
    <>
      <div className="px-3 pt-2 pb-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            setMobileNavOpen(false);
            setVoiceOpen(true);
          }}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-gradient-to-r from-[#4E3129] to-[#634237] hover:from-[#5C3A30] hover:to-[#704C40] text-white shadow-sm transition-all cursor-pointer"
        >
          <span className="w-7 h-7 rounded-full bg-gradient-to-br from-[#D45058] to-[#8E2228] flex items-center justify-center shrink-0">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </span>
          <span className="min-w-0 text-left flex-1">
            <span className="block text-xs font-bold leading-tight truncate">
              Sita AI
            </span>
            <span className="block text-[10.5px] text-[#E6D5C8] leading-tight truncate">
              {lang === 'ne' ? 'नेपाली आवाज सहायक' : 'Nepali female voice'}
            </span>
          </span>
          <Mic className="w-3.5 h-3.5 text-[#F5D0D2] shrink-0" />
        </button>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-2 space-y-3">
        {groupedNav.map(group => {
          const isOpen = openGroups[group.key] !== false;
          return (
            <div key={group.key}>
              <button
                type="button"
                onClick={() => setOpenGroups(prev => ({ ...prev, [group.key]: !isOpen }))}
                className="w-full flex items-center justify-between px-3 py-1.5 text-[10.5px] font-bold tracking-wider text-[#9A8B7A] dark:text-[#A99583] hover:text-[#3A2B24] dark:hover:text-[#F5EBE0] transition-colors cursor-pointer"
              >
                <span>{group.label}</span>
                {isOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
              {isOpen && (
                <ul className="mt-1 space-y-0.5">
                  {group.items.map(item => {
                    const Icon = MODULE_ICONS[item.id];
                    const active = page === item.id;
                    return (
                      <li key={item.id}>
                        <button
                          type="button"
                          onClick={() => handleNavigate(item.id)}
                          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-full text-[13.5px] font-semibold transition-all cursor-pointer ${
                            active
                              ? 'bg-gradient-to-r from-[#8E2228] to-[#B83940] text-white shadow-md shadow-[#9B2930]/25'
                              : 'text-[#5A4B3E] dark:text-[#D5C3B1] hover:bg-[#EFE3CA] dark:hover:bg-[#322620] hover:text-[#231915] dark:hover:text-white'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span className="truncate">{lang === 'ne' ? item.labelNe : item.label}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Recent Activity + User Card */}
      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-[#E6D9BF] dark:border-[#382B24] space-y-2.5 shrink-0">
        {latestActivity && (
          <div className="px-2 py-1">
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-wider text-[#8C7B69] dark:text-[#A99583]">
              <History className="w-3 h-3" />
              <span>RECENT ACTIVITIES</span>
            </div>
            <p className="mt-1 text-[11px] text-[#5E4E40] dark:text-[#D0BFA9] truncate">
              {latestActivity.text}
            </p>
          </div>
        )}
        <div className="flex items-center justify-between gap-2 p-2.5 rounded-2xl bg-[#FFFBF0] dark:bg-[#2B201C] border border-[#E5D7BC] dark:border-[#3D2E28]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-full bg-[#F1DEC0] dark:bg-[#49302B] text-[#7D1D23] dark:text-[#F5B5B9] font-bold text-sm flex items-center justify-center shrink-0">
              {data.owner.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="text-xs font-bold text-[#241914] dark:text-[#F7EDE2] truncate">{data.owner}</div>
              <div className="text-[11px] text-[#807060] dark:text-[#B5A391] truncate">{data.shopName}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowLanding(true)}
            title={t(lang, 'openLanding')}
            aria-label={t(lang, 'openLanding')}
            className="p-1.5 rounded-lg text-[#7D6C5C] hover:text-[#9B2930] hover:bg-[#F3E6CC] dark:hover:bg-[#3A2B24] transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-dvh flex bg-[#F3E6CC] dark:bg-[#1A1310] text-[#241914] dark:text-[#F5EBE0]">
      {/* Desktop Sidebar */}
      {sidebarOpen && (
        <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 bg-[#FAF3E3] dark:bg-[#221916] border-r border-[#E4D6B8] dark:border-[#382B24]">
          <div className="h-16 px-5 flex items-center gap-2.5 shrink-0">
            <BrandMark size={34} />
            <span className="text-[17px] font-extrabold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
              SmartPasal
            </span>
          </div>
          {renderNavContent()}
        </aside>
      )}

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#1A120E]/55 backdrop-blur-[1px]" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-[#FAF3E3] dark:bg-[#221916] flex flex-col h-dvh shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#E4D6B8] dark:border-[#382B24] shrink-0">
              <div className="flex items-center gap-2.5">
                <BrandMark size={30} />
                <span className="text-base font-extrabold">SmartPasal</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="p-1.5 rounded-lg hover:bg-[#EFE3CA] dark:hover:bg-[#322620] cursor-pointer"
                aria-label="Close menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {renderNavContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className={`flex-1 flex flex-col min-w-0 ${sidebarOpen ? 'lg:pl-64' : ''}`}>
        <header className="sticky top-0 z-30 px-2.5 sm:px-6 pt-2.5 sm:pt-3">
          <div className="h-13 sm:h-14 bg-[#FAF3E3]/95 dark:bg-[#221916]/95 backdrop-blur border border-[#E5D7BC] dark:border-[#3A2C26] rounded-2xl px-2.5 sm:px-4 flex items-center justify-between gap-2 sm:gap-3 shadow-xs">
            <div className="flex items-center gap-2 min-w-0 flex-1 md:flex-initial">
              <button
                type="button"
                onClick={() => {
                  if (window.innerWidth < 1024) setMobileNavOpen(true);
                  else setSidebarOpen(s => !s);
                }}
                aria-label="Toggle menu"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#F1E6D0] dark:bg-[#342721] flex items-center justify-center text-[#3D2E25] dark:text-[#EFE2D3] hover:bg-[#E7D8B9] cursor-pointer shrink-0"
              >
                <Menu className="w-4 h-4" />
              </button>
              <span className="text-[13px] sm:text-sm font-bold text-[#241914] dark:text-[#F7EDE2] truncate">
                {data.shopName}
              </span>
            </div>

            <form onSubmit={handleGlobalSearchSubmit} className="hidden md:flex flex-1 max-w-sm relative">
              <Search className="w-4 h-4 text-[#9A8B7A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={e => setGlobalSearch(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full pl-9 pr-8 py-1.5 text-xs bg-[#FFFBF0] dark:bg-[#2C211C] border border-[#E5D7BC] dark:border-[#42322B] rounded-full text-[#241914] dark:text-[#F5EBE0] placeholder:text-[#9A8B7A] focus:outline-none focus:border-[#9B2930]"
              />
              {globalSearch && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setGlobalSearch('');
                    setAppliedSearch(prev => ({ query: '', seq: prev.seq + 1 }));
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full text-[#8A7866] hover:text-[#241914] dark:hover:text-[#F7EDE2] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </form>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setMobileSearchOpen(s => !s)}
                aria-label="Search"
                className={`md:hidden w-8 h-8 rounded-full border flex items-center justify-center cursor-pointer ${
                  mobileSearchOpen
                    ? 'bg-[#EFE3CA] dark:bg-[#49322A] border-[#C9A882] dark:border-[#6E4E41] text-[#241914] dark:text-white'
                    : 'bg-[#FFFBF0] dark:bg-[#2C211C] border-[#E5D7BC] dark:border-[#42322B] text-[#3D2E25] dark:text-[#EFE2D3]'
                }`}
              >
                <Search className="w-3.5 h-3.5" />
              </button>

              <div className="inline-flex p-0.5 bg-[#FFFBF0] dark:bg-[#2C211C] border border-[#E5D7BC] dark:border-[#42322B] rounded-full text-[11px] sm:text-xs">
                <button
                  type="button"
                  onClick={() => setLang('en')}
                  className={`px-2 sm:px-2.5 py-1 rounded-full font-bold cursor-pointer transition-colors ${
                    lang === 'en'
                      ? 'bg-[#EFE3CA] dark:bg-[#49322A] text-[#241914] dark:text-white'
                      : 'text-[#8A7866]'
                  }`}
                >
                  EN
                </button>
                <button
                  type="button"
                  onClick={() => setLang('ne')}
                  className={`px-2 sm:px-2.5 py-1 rounded-full font-bold cursor-pointer transition-colors ${
                    lang === 'ne'
                      ? 'bg-[#EFE3CA] dark:bg-[#49322A] text-[#241914] dark:text-white'
                      : 'text-[#8A7866]'
                  }`}
                >
                  <span className="sm:hidden">ने</span>
                  <span className="hidden sm:inline">नेपाली</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDark(d => !d)}
                aria-label="Toggle theme"
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#FFFBF0] dark:bg-[#2C211C] border border-[#E5D7BC] dark:border-[#42322B] flex items-center justify-center text-[#3D2E25] dark:text-[#F5D399] hover:bg-[#EFE3CA] dark:hover:bg-[#3A2B24] cursor-pointer"
              >
                {dark ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
              </button>

              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gradient-to-r from-[#8E2228] to-[#B83940] hover:opacity-95 text-white text-xs font-semibold cursor-pointer whitespace-nowrap shadow-xs"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Sita AI</span>
              </button>

              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className="hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFFBF0] dark:bg-[#2C211C] border border-[#E5D7BC] dark:border-[#42322B] text-xs font-semibold text-[#3D2E25] dark:text-[#EFE2D3] hover:bg-[#EFE3CA] dark:hover:bg-[#3A2B24] cursor-pointer whitespace-nowrap"
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Help</span>
              </button>

              <div className="relative">
                <button
                  type="button"
                  data-notif-trigger="true"
                  onClick={() => setNotifOpen(o => !o)}
                  aria-label={`${notifications.length} notifications`}
                  aria-expanded={notifOpen}
                  className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                    notifOpen
                      ? 'bg-[#EFE3CA] dark:bg-[#49322A] border-[#C9A882] dark:border-[#6E4E41] text-[#241914] dark:text-white'
                      : 'bg-[#FFFBF0] dark:bg-[#2C211C] border-[#E5D7BC] dark:border-[#42322B] text-[#3D2E25] dark:text-[#EFE2D3] hover:bg-[#EFE3CA] dark:hover:bg-[#3A2B24]'
                  }`}
                >
                  <Bell className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  {unreadNotifCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-[#9B2930] text-white text-[9px] font-bold flex items-center justify-center">
                      {unreadNotifCount}
                    </span>
                  )}
                </button>
                <NotificationsPopover
                  open={notifOpen}
                  onClose={() => setNotifOpen(false)}
                  items={notifications}
                  readIds={readNotifSet}
                  onMarkRead={id => setReadNotifIds(prev => (prev.includes(id) ? prev : [...prev, id]))}
                  onMarkAllRead={() => setReadNotifIds(notifications.map(n => n.id))}
                  onSelect={item => {
                    setNotifOpen(false);
                    handleNavigate(item.target);
                  }}
                  onOpenSettings={() => handleNavigate('settings')}
                  onViewAll={handleViewAllNotifications}
                />
              </div>

              <div className="hidden xl:flex items-center gap-2 pl-1 text-xs">
                <span className="w-7 h-7 rounded-full bg-[#9B2930] text-white font-bold flex items-center justify-center">
                  {data.owner.slice(0, 1).toUpperCase()}
                </span>
                <span className="font-semibold text-[#241914] dark:text-[#F5EBE0] whitespace-nowrap">{data.owner}</span>
                <span className="text-[#8A7866] font-mono tabular-nums whitespace-nowrap">{todayDisplay}</span>
              </div>
            </div>
          </div>

          {mobileSearchOpen && (
            <form onSubmit={handleGlobalSearchSubmit} className="md:hidden mt-2 relative">
              <Search className="w-4 h-4 text-[#9A8B7A] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                autoFocus
                type="text"
                value={globalSearch}
                onChange={e => setGlobalSearch(e.target.value)}
                placeholder={t(lang, 'searchPlaceholder')}
                className="w-full pl-9 pr-9 py-2.5 bg-[#FFFBF0] dark:bg-[#2C211C] border border-[#E5D7BC] dark:border-[#42322B] rounded-xl text-[#241914] dark:text-[#F5EBE0] placeholder:text-[#9A8B7A] shadow-sm focus:outline-none focus:border-[#9B2930]"
              />
              {globalSearch && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => {
                    setGlobalSearch('');
                    setAppliedSearch(prev => ({ query: '', seq: prev.seq + 1 }));
                  }}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#8A7866] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
          )}
        </header>

        <main className="flex-1 p-3 sm:p-6 pb-24 lg:pb-8 max-w-[1400px] w-full mx-auto">
          {page === 'dashboard' && (
            <DashboardView
              data={data}
              lang={lang}
              onNavigate={handleNavigate}
              onOpenSetup={() => setSetupOpen(true)}
              onOpenVoice={() => setVoiceOpen(true)}
            />
          )}
          {page === 'pos' && (
            <PosView data={data} lang={lang} onCompleteSale={handleCompleteSale} />
          )}
          {page === 'inventory' && (
            <InventoryView data={data} lang={lang} onAdjustStock={handleAdjustStock} externalSearch={appliedSearch} />
          )}
          {page === 'products' && (
            <ProductsView data={data} lang={lang} onSaveProduct={handleSaveProduct} onDeleteProduct={handleDeleteProduct} externalSearch={appliedSearch} />
          )}
          {page === 'purchases' && (
            <PurchasesView data={data} lang={lang} onAddPurchase={handleAddPurchase} />
          )}
          {(page === 'customers' || page === 'suppliers' || page === 'udhar') && (
            <PeopleView
              mode={page}
              data={data}
              lang={lang}
              externalSearch={appliedSearch}
              onAddCustomer={handleAddCustomer}
              onAddSupplier={handleAddSupplier}
              onRecordPayment={handleRecordPayment}
            />
          )}
          {page === 'staff' && (
            <StaffView data={data} lang={lang} onAddEmployee={handleAddEmployee} onSetAttendance={handleSetAttendance} />
          )}
          {page === 'expenses' && (
            <ExpensesView data={data} lang={lang} onAddExpense={handleAddExpense} onDeleteExpense={handleDeleteExpense} />
          )}
          {page === 'reports' && <ReportsView data={data} lang={lang} />}
          {page === 'settings' && (
            <SettingsView
              data={data}
              lang={lang}
              dark={dark}
              onChangeLang={setLang}
              onToggleTheme={() => setDark(d => !d)}
              onUpdateShop={handleUpdateShop}
              onOpenSetup={() => setSetupOpen(true)}
              onShowLanding={() => setShowLanding(true)}
              onResetDemo={() => setData(createDemoData())}
            />
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Quick navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-[#FAF3E3]/95 dark:bg-[#221916]/95 backdrop-blur border-t border-[#E5D7BC] dark:border-[#3A2C26] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="flex items-stretch justify-around h-16 px-1">
          {([
            { id: 'dashboard', label: lang === 'ne' ? 'होम' : 'Home', icon: Home, show: true },
            { id: 'pos', label: lang === 'ne' ? 'बिक्री' : 'POS', icon: Receipt, show: data.modules.includes('pos') },
            { id: 'inventory', label: lang === 'ne' ? 'स्टक' : 'Stock', icon: Boxes, show: data.modules.includes('inventory') },
            { id: 'udhar', label: lang === 'ne' ? 'उधारो' : 'Udhar', icon: CreditCard, show: data.modules.includes('udhar') },
          ] as { id: ModuleId; label: string; icon: ComponentType<{ className?: string }>; show: boolean }[])
            .filter(item => item.show)
            .map(item => {
              const Icon = item.icon;
              const active = page === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNavigate(item.id)}
                  className={`flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold cursor-pointer transition-colors ${
                    active ? 'text-[#9B2930] dark:text-[#F5B0B5]' : 'text-[#7A6A5B] dark:text-[#B5A391]'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${active ? 'scale-105' : ''}`} />
                  <span className="truncate">{item.label}</span>
                </button>
              );
            })}
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex-1 min-w-0 flex flex-col items-center justify-center gap-0.5 text-[10.5px] font-semibold text-[#7A6A5B] dark:text-[#B5A391] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
            <span>{lang === 'ne' ? 'सबै' : 'More'}</span>
          </button>
        </div>
      </nav>

      {/* Floating Crimson Voice Mic Button */}
      {!voiceOpen && (
        <button
          type="button"
          onClick={() => setVoiceOpen(true)}
          aria-label="Open Sita AI Nepali Voice Assistant"
          title="Sita · SmartPasal AI (Nepali voice)"
          className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] right-4 lg:bottom-5 lg:right-5 z-40 h-12 w-12 sm:w-auto sm:px-4 lg:h-13 rounded-full bg-gradient-to-br from-[#B8333B] to-[#7D1D23] hover:from-[#C73D46] hover:to-[#8C2229] text-white shadow-xl shadow-[#7D1D23]/35 flex items-center justify-center gap-2 transition-transform hover:scale-105 cursor-pointer"
        >
          <Mic className="w-5 h-5 shrink-0" />
          <span className="hidden sm:inline text-xs font-bold tracking-tight whitespace-nowrap">Sita AI</span>
        </button>
      )}

      <SetupWizard
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        data={data}
        lang={lang}
        onUpdateShop={handleUpdateShop}
        onSaveProduct={handleSaveProduct}
        onAddEmployee={handleAddEmployee}
      />

      <VoiceAssistant
        open={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        data={data}
        onNavigate={handleNavigate}
        onAddCustomer={handleAddCustomer}
        onAddExpense={handleAddExpense}
        onSaveProduct={handleSaveProduct}
        onRecordPayment={handleRecordPayment}
      />
    </div>
  );
}
