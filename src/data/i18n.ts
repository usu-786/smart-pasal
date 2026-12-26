import type { Lang } from '../types';

const en = {
  brand: 'SmartPasal',
  tagline: 'Your Business. Your Voice. One Simple Platform.',
  namaste: 'Namaste',
  dashboardSub: 'Record sales, track stock, manage udhar and see your profit — all in one place.',
  moneyInToday: 'Money in today',
  moneyToCollect: 'Money to collect',
  moneyToPay: 'Money to pay',
  itemsToRestock: 'Items to restock',
  quickActions: 'Quick actions',
  sellSomething: 'Sell something',
  sellSub: 'Create a bill and print receipt',
  addItem: 'Add new item',
  addItemSub: 'Name, prices and stock level',
  addPurchase: 'Record purchase',
  addPurchaseSub: 'Add stock bought from supplier',
  collectUdhar: 'Collect udhar',
  collectUdharSub: 'Record payment from customer',
  addExpense: 'Add expense',
  addExpenseSub: 'Rent, salary, electricity, misc',
  openSetup: 'Setup guide',
  openSetupSub: 'Configure type, modules & bank',
  salesLast7Days: 'Sales over the last 7 days',
  stockAlerts: 'Stock alerts',
  allStockHealthy: 'All products are well stocked.',
  recentActivity: 'Recent activity',
  searchPlaceholder: 'Search products, customers...',
  voiceAssistant: 'Voice Assistant',
  openLanding: 'Landing page',
  lightTheme: 'Light',
  darkTheme: 'Dark',
  save: 'Save',
  cancel: 'Cancel',
  delete: 'Delete',
  edit: 'Edit',
  add: 'Add',
  close: 'Close',
  printBill: 'Print bill',
  exportCsv: 'Export CSV',
  total: 'Total',
  subtotal: 'Subtotal',
  discount: 'Discount',
  paid: 'Paid',
  due: 'Due',
  cash: 'Cash',
  udhar: 'Udhar',
  completeSale: 'Complete sale',
  clearCart: 'Clear',
  emptyCart: 'Tap products on the left to add them to this bill.',
  all: 'All',
  lowStock: 'Low stock',
  outOfStock: 'Out of stock',
  inStock: 'In stock',
  groupMain: 'Main',
  groupPeople: 'People & credit',
  groupOperations: 'Operations',
};

const ne: Record<keyof typeof en, string> = {
  brand: 'SmartPasal',
  tagline: 'तपाईंको व्यवसाय। तपाईंको आवाज। एउटै सरल प्लेटफर्म।',
  namaste: 'नमस्ते',
  dashboardSub: 'बिक्री राख्नुहोस्, स्टक हेर्नुहोस्, उधारो उठाउनुहोस् र नाफा जान्नुहोस् — एकै ठाउँमा।',
  moneyInToday: 'आजको बिक्री',
  moneyToCollect: 'उठाउनु पर्ने उधारो',
  moneyToPay: 'तिर्नु पर्ने बाँकी',
  itemsToRestock: 'कम भएका सामान',
  quickActions: 'छिटो कामहरू',
  sellSomething: 'सामान बेच्नुहोस्',
  sellSub: 'बिल बनाउनुहोस् र प्रिन्ट गर्नुहोस्',
  addItem: 'नयाँ सामान थप्नुहोस्',
  addItemSub: 'नाम, मूल्य र स्टक राख्नुहोस्',
  addPurchase: 'खरिद राख्नुहोस्',
  addPurchaseSub: 'सप्लायरबाट आएको स्टक थप्नुहोस्',
  collectUdhar: 'उधारो उठाउनुहोस्',
  collectUdharSub: 'ग्राहकबाट रकम बुझ्नुहोस्',
  addExpense: 'खर्च राख्नुहोस्',
  addExpenseSub: 'भाडा, तलब, बिजुली र अन्य',
  openSetup: 'सेटअप गाइड',
  openSetupSub: 'व्यवसाय र मोड्युल मिलाउनुहोस्',
  salesLast7Days: 'पछिल्ला ७ दिनको बिक्री',
  stockAlerts: 'स्टक सूचना',
  allStockHealthy: 'सबै सामान पर्याप्त स्टकमा छन्।',
  recentActivity: 'हालका गतिविधिहरू',
  searchPlaceholder: 'सामान वा ग्राहक खोज्नुहोस्...',
  voiceAssistant: 'आवाज सहायक',
  openLanding: 'मुख्य पृष्ठ',
  lightTheme: 'उज्यालो',
  darkTheme: 'अँध्यारो',
  save: 'सेभ',
  cancel: 'रद्द',
  delete: 'हटाउनुहोस्',
  edit: 'सच्याउनुहोस्',
  add: 'थप्नुहोस्',
  close: 'बन्द',
  printBill: 'बिल प्रिन्ट',
  exportCsv: 'CSV निर्यात',
  total: 'जम्मा',
  subtotal: 'उप-जम्मा',
  discount: 'छुट',
  paid: 'तिरेको',
  due: 'बाँकी',
  cash: 'नगद',
  udhar: 'उधारो',
  completeSale: 'बिल पक्का गर्नुहोस्',
  clearCart: 'खाली',
  emptyCart: 'बिलमा थप्न बायाँपट्टिका सामानमा थिच्नुहोस्।',
  all: 'सबै',
  lowStock: 'कम स्टक',
  outOfStock: 'स्टक सकियो',
  inStock: 'उपलब्ध',
  groupMain: 'मुख्य',
  groupPeople: 'ग्राहक र उधारो',
  groupOperations: 'सञ्चालन',
};

export type DictKey = keyof typeof en;

export function t(lang: Lang, key: DictKey): string {
  return lang === 'ne' ? ne[key] : en[key];
}

export function formatRs(amount: number): string {
  const n = Number(amount) || 0;
  return `Rs. ${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]): void {
  const escape = (v: string | number) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };
  const csv = [headers.map(escape).join(','), ...rows.map(r => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
