import { Minus, Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatRs, t } from '../data/i18n';
import type { Lang, ShopData } from '../types';

interface InventoryViewProps {
  data: ShopData;
  lang: Lang;
  externalSearch?: { query: string; seq: number };
  onAdjustStock: (productId: string, delta: number) => void;
}

type Filter = 'all' | 'low' | 'out';

export function InventoryView({ data, lang, externalSearch, onAdjustStock }: InventoryViewProps) {
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (externalSearch && externalSearch.seq > 0) {
      setQuery(externalSearch.query);
    }
  }, [externalSearch]);

  const stats = useMemo(() => {
    const totalUnits = data.products.reduce((s, p) => s + p.qty, 0);
    const stockValue = data.products.reduce((s, p) => s + p.qty * p.buy, 0);
    const retailValue = data.products.reduce((s, p) => s + p.qty * p.sell, 0);
    const low = data.products.filter(p => p.qty > 0 && p.qty <= p.minAlert).length;
    const out = data.products.filter(p => p.qty <= 0).length;
    return { totalUnits, stockValue, retailValue, low, out };
  }, [data.products]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.products.filter(p => {
      if (filter === 'low' && !(p.qty > 0 && p.qty <= p.minAlert)) return false;
      if (filter === 'out' && p.qty > 0) return false;
      if (!q) return true;
      return [p.name, p.sku, p.category].some(v => v.toLowerCase().includes(q));
    });
  }, [data.products, filter, query]);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
          {lang === 'ne' ? 'स्टक व्यवस्थापन' : 'Inventory Overview'}
        </h1>
        <p className="text-sm text-[#807060] dark:text-[#B5A391]">
          Monitor live stock levels, adjust counts, and restock low or out-of-stock items.
        </p>
      </div>

      <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Cost value</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#241914] dark:text-[#F7EDE2] break-words">{formatRs(stats.stockValue)}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391] tabular-nums">{stats.totalUnits} total units</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Retail value</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-[#241914] dark:text-[#F7EDE2] break-words">{formatRs(stats.retailValue)}</div>
          <div className="mt-0.5 text-xs text-emerald-600 dark:text-emerald-400 tabular-nums">Est. margin {formatRs(stats.retailValue - stats.stockValue)}</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">{t(lang, 'lowStock')}</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400">{stats.low}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">At or below alert</div>
        </div>
        <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
          <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">{t(lang, 'outOfStock')}</div>
          <div className="mt-1.5 text-lg sm:text-xl font-bold font-mono tabular-nums text-red-600 dark:text-red-400">{stats.out}</div>
          <div className="mt-0.5 text-xs text-[#807060] dark:text-[#B5A391]">Needs restock</div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-[#EFE3CA] dark:bg-[#342721] rounded-lg self-start">
          {([
            ['all', t(lang, 'all')],
            ['low', t(lang, 'lowStock')],
            ['out', t(lang, 'outOfStock')],
          ] as [Filter, string][]).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                filter === id
                  ? 'bg-[#FFFBF0] dark:bg-[#281E1A] text-[#241914] dark:text-[#F7EDE2] shadow-sm'
                  : 'text-[#6B5A4C] dark:text-[#C4B2A0] hover:text-[#241914] dark:hover:text-[#EFE2D3]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-[#9A8B7A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Filter inventory..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9B2930]/30 focus:border-[#9B2930]"
          />
        </div>
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5D7BC] dark:border-[#3D2E28] text-xs text-[#807060] dark:text-[#B5A391]">
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Product</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Category</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">In stock</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Min alert</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Value (cost)</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Status</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Adjust</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
              {rows.map(p => {
                const status = p.qty <= 0 ? 'out' : p.qty <= p.minAlert ? 'low' : 'ok';
                return (
                  <tr key={p.id} className="hover:bg-[#F7EEDC] dark:hover:bg-[#332620]">
                    <td className="px-4 py-3 min-w-[150px]">
                      <div className="font-medium text-[#241914] dark:text-[#F7EDE2]">{p.name}</div>
                      <div className="text-xs font-mono text-[#807060] dark:text-[#B5A391]">{p.sku}</div>
                    </td>
                    <td className="px-4 py-3 text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{p.category}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">{p.qty} {p.unit}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-[#807060] dark:text-[#B5A391] whitespace-nowrap">{p.minAlert}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">{formatRs(p.qty * p.buy)}</td>
                    <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                      <span className={
                        status === 'out' ? 'text-red-600 dark:text-red-400' :
                        status === 'low' ? 'text-amber-600 dark:text-amber-400' :
                        'text-emerald-600 dark:text-emerald-400'
                      }>
                        {status === 'out' ? t(lang, 'outOfStock') : status === 'low' ? t(lang, 'lowStock') : t(lang, 'inStock')}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p.id, -1)}
                          aria-label={`Decrease ${p.name} stock`}
                          className="w-8 h-8 rounded-md border border-[#E5D7BC] dark:border-[#42322B] flex items-center justify-center hover:bg-[#EFE3CA] dark:hover:bg-[#342721] cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAdjustStock(p.id, 1)}
                          aria-label={`Increase ${p.name} stock`}
                          className="w-8 h-8 rounded-md border border-[#E5D7BC] dark:border-[#42322B] flex items-center justify-center hover:bg-[#EFE3CA] dark:hover:bg-[#342721] cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#807060] dark:text-[#B5A391]">
                    No items match this filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
