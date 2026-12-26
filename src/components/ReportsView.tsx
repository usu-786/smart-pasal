import { Download } from 'lucide-react';
import { useMemo } from 'react';
import { downloadCsv, formatRs } from '../data/i18n';
import type { Lang, ShopData } from '../types';

interface ReportsViewProps {
  data: ShopData;
  lang: Lang;
}

export function ReportsView({ data, lang }: ReportsViewProps) {
  const summary = useMemo(() => {
    const revenue = data.sales.reduce((s, x) => s + x.total, 0);
    const cogs = data.sales.reduce((s, x) => s + x.lines.reduce((ls, l) => ls + l.buy * l.qty, 0), 0);
    const grossProfit = revenue - cogs;
    const expenses = data.expenses.reduce((s, x) => s + x.amount, 0);
    const netProfit = grossProfit - expenses;
    const stockCost = data.products.reduce((s, p) => s + p.qty * p.buy, 0);

    const byMethod = new Map<string, number>();
    for (const s of data.sales) {
      byMethod.set(s.method, (byMethod.get(s.method) || 0) + s.total);
    }

    const byProduct = new Map<string, { name: string; qty: number; revenue: number; profit: number }>();
    for (const s of data.sales) {
      for (const l of s.lines) {
        const cur = byProduct.get(l.productId) || { name: l.name, qty: 0, revenue: 0, profit: 0 };
        cur.qty += l.qty;
        cur.revenue += l.qty * l.price;
        cur.profit += l.qty * (l.price - l.buy);
        byProduct.set(l.productId, cur);
      }
    }

    return {
      revenue,
      cogs,
      grossProfit,
      expenses,
      netProfit,
      stockCost,
      methods: Array.from(byMethod.entries()).sort((a, b) => b[1] - a[1]),
      topProducts: Array.from(byProduct.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 6),
    };
  }, [data]);

  const exportSales = () => {
    downloadCsv(
      'smartpasal-sales.csv',
      ['Invoice', 'Date', 'Customer', 'Method', 'Subtotal', 'Discount', 'Total', 'Paid'],
      data.sales.map(s => [s.invoiceNo, s.date.slice(0, 10), s.customerName, s.method, s.subtotal, s.discount, s.total, s.paid]),
    );
  };

  const exportExpenses = () => {
    downloadCsv(
      'smartpasal-expenses.csv',
      ['Title', 'Category', 'Date', 'Amount'],
      data.expenses.map(e => [e.title, e.category, e.date, e.amount]),
    );
  };

  const exportCustomers = () => {
    downloadCsv(
      'smartpasal-customers.csv',
      ['Name', 'Phone', 'Address', 'Udhar Balance'],
      data.customers.map(c => [c.name, c.phone, c.address, c.balance]),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
            {lang === 'ne' ? 'रिपोर्ट र विश्लेषण' : 'Business Reports'}
          </h1>
          <p className="text-sm text-[#807060] dark:text-[#B5A391]">
            Live totals from {data.sales.length} sales, {data.expenses.length} expenses and {data.products.length} products.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={exportSales} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg hover:bg-[#F7EEDC] dark:hover:bg-[#332620] cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Sales CSV
          </button>
          <button type="button" onClick={exportCustomers} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg hover:bg-[#F7EEDC] dark:hover:bg-[#332620] cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Customers CSV
          </button>
          <button type="button" onClick={exportExpenses} className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg hover:bg-[#F7EEDC] dark:hover:bg-[#332620] cursor-pointer">
            <Download className="w-3.5 h-3.5" /> Expenses CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Total sales</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums break-words">{formatRs(summary.revenue)}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">Cost of goods: {formatRs(summary.cogs)}</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Gross profit</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-emerald-600 dark:text-emerald-400 break-words">{formatRs(summary.grossProfit)}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391] tabular-nums">
            {summary.revenue > 0 ? `${Math.round((summary.grossProfit / summary.revenue) * 100)}% margin` : '—'}
          </div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Operating expenses</div>
          <div className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums break-words">{formatRs(summary.expenses)}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">Inventory value: {formatRs(summary.stockCost)}</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Net profit / loss</div>
          <div className={`mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums break-words ${
            summary.netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
          }`}>
            {formatRs(summary.netProfit)}
          </div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">Gross profit minus expenses</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 space-y-4">
          <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Sales by payment method</h2>
          <div className="space-y-3">
            {summary.methods.map(([method, amount]) => {
              const pct = summary.revenue > 0 ? Math.round((amount / summary.revenue) * 100) : 0;
              return (
                <div key={method} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="capitalize font-medium text-[#4A3A2E] dark:text-[#E0D0BF]">{method}</span>
                    <span className="font-mono tabular-nums text-[#241914] dark:text-[#F7EDE2]">{formatRs(amount)} · {pct}%</span>
                  </div>
                  <div className="h-2 bg-[#F3E9D6] dark:bg-[#342721] rounded-full overflow-hidden">
                    <div className="h-full bg-[#9B2930] rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5">
          <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2] mb-3">Top selling products</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#E5D7BC] dark:border-[#3D2E28] text-xs text-[#807060] dark:text-[#B5A391]">
                  <th className="py-2 pr-3 text-left font-medium whitespace-nowrap">Product</th>
                  <th className="py-2 px-2 text-right font-medium whitespace-nowrap">Qty sold</th>
                  <th className="py-2 px-2 text-right font-medium whitespace-nowrap">Revenue</th>
                  <th className="py-2 pl-2 text-right font-medium whitespace-nowrap">Profit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
                {summary.topProducts.map(item => (
                  <tr key={item.name}>
                    <td className="py-2.5 pr-3 font-medium text-[#241914] dark:text-[#F7EDE2] min-w-[130px]">{item.name}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{item.qty}</td>
                    <td className="py-2.5 px-2 text-right font-mono tabular-nums whitespace-nowrap">{formatRs(item.revenue)}</td>
                    <td className="py-2.5 pl-2 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">{formatRs(item.profit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
