import { Download, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { downloadCsv, formatRs, t } from '../data/i18n';
import { getPreset } from '../data/presets';
import type { Lang, Product, ShopData } from '../types';
import { Modal } from './Modal';

interface ProductsViewProps {
  data: ShopData;
  lang: Lang;
  externalSearch?: { query: string; seq: number };
  onSaveProduct: (product: Omit<Product, 'id'>, existingId?: string) => void;
  onDeleteProduct: (id: string) => void;
}

const EMPTY_FORM: Omit<Product, 'id'> = {
  name: '', sku: '', barcode: '', category: 'Grocery', unit: 'pcs', buy: 0, sell: 0, qty: 0, minAlert: 10, supplier: '',
};

export function ProductsView({ data, lang, externalSearch, onSaveProduct, onDeleteProduct }: ProductsViewProps) {
  const preset = getPreset(data.industry);
  const [query, setQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>();
  const [form, setForm] = useState<Omit<Product, 'id'>>(EMPTY_FORM);

  useEffect(() => {
    if (externalSearch && externalSearch.seq > 0) {
      setQuery(externalSearch.query);
    }
  }, [externalSearch]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return data.products;
    return data.products.filter(p =>
      [p.name, p.sku, p.barcode, p.category, p.supplier].some(v => v.toLowerCase().includes(q)),
    );
  }, [data.products, query]);

  const openNew = () => {
    setEditingId(undefined);
    setForm({ ...EMPTY_FORM, category: preset.categories[0] || 'Other', minAlert: data.lowAlertDefault });
    setModalOpen(true);
  };

  const openEdit = (p: Product) => {
    setEditingId(p.id);
    setForm({
      name: p.name, sku: p.sku, barcode: p.barcode, category: p.category,
      unit: p.unit, buy: p.buy, sell: p.sell, qty: p.qty, minAlert: p.minAlert, supplier: p.supplier,
    });
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    onSaveProduct({
      ...form,
      name: form.name.trim(),
      sku: form.sku.trim() || `IT-${String(data.products.length + 1).padStart(3, '0')}`,
      buy: Math.max(0, Number(form.buy) || 0),
      sell: Math.max(0, Number(form.sell) || 0),
      qty: Math.max(0, Number(form.qty) || 0),
      minAlert: Math.max(0, Number(form.minAlert) || 0),
    }, editingId);
    setModalOpen(false);
  };

  const handleExport = () => {
    downloadCsv(
      'smartpasal-products.csv',
      ['Name', 'SKU', 'Barcode', 'Category', 'Unit', 'Buy Price', 'Sell Price', 'Qty', 'Min Alert', 'Supplier'],
      data.products.map(p => [p.name, p.sku, p.barcode, p.category, p.unit, p.buy, p.sell, p.qty, p.minAlert, p.supplier]),
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
            {lang === 'ne' ? 'सामानहरू' : 'Products Catalog'}
          </h1>
          <p className="text-sm text-[#807060] dark:text-[#B5A391]">
            {data.products.length} items · Categories tailored for {preset.label}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg hover:bg-[#F7EEDC] dark:hover:bg-[#332620] whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> {t(lang, 'exportCsv')}
          </button>
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> {t(lang, 'addItem')}
          </button>
        </div>
      </div>

      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-[#9A8B7A] absolute left-3 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          placeholder="Search name, SKU, barcode or supplier..."
          className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9B2930]/30 focus:border-[#9B2930]"
        />
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5D7BC] dark:border-[#3D2E28] text-xs text-[#807060] dark:text-[#B5A391]">
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Product</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Category</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Buy</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Sell</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Stock</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Supplier</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
              {filtered.map(p => (
                <tr key={p.id} className="hover:bg-[#F7EEDC] dark:hover:bg-[#332620]">
                  <td className="px-4 py-3 min-w-[160px]">
                    <div className="font-medium text-[#241914] dark:text-[#F7EDE2]">{p.name}</div>
                    <div className="text-xs font-mono text-[#807060] dark:text-[#B5A391]">{p.sku}{p.barcode ? ` · ${p.barcode}` : ''}</div>
                  </td>
                  <td className="px-4 py-3 text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{p.category}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{formatRs(p.buy)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#241914] dark:text-[#F7EDE2] whitespace-nowrap">{formatRs(p.sell)}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">{p.qty} {p.unit}</td>
                  <td className="px-4 py-3 text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{p.supplier || '—'}</td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center justify-end gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(p)}
                        aria-label={`Edit ${p.name}`}
                        className="p-1.5 rounded-md text-[#807060] hover:text-[#241914] dark:hover:text-[#F7EDE2] hover:bg-[#EFE3CA] dark:hover:bg-[#342721] cursor-pointer"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteProduct(p.id)}
                        aria-label={`Delete ${p.name}`}
                        className="p-1.5 rounded-md text-[#807060] hover:text-red-600 dark:hover:text-red-400 hover:bg-[#EFE3CA] dark:hover:bg-[#342721] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-8 text-center text-sm text-[#807060] dark:text-[#B5A391]">
                    No products found. Add your first item above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? 'Edit product' : 'Add new product'}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Product name *</label>
              <input
                required
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                placeholder="e.g. Basmati Rice 25kg"
                className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Category</label>
              <select
                value={form.category}
                onChange={e => setForm(f => ({ ...f, category: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              >
                {preset.categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Unit</label>
              <select
                value={form.unit}
                onChange={e => setForm(f => ({ ...f, unit: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              >
                {['pcs', 'kg', 'g', 'L', 'ml', 'bag', 'pack', 'box', 'service'].map(u => (
                  <option key={u} value={u}>{u}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Buy price (Rs.)</label>
              <input
                type="number"
                min={0}
                value={form.buy}
                onChange={e => setForm(f => ({ ...f, buy: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Sell price (Rs.) *</label>
              <input
                type="number"
                min={0}
                required
                value={form.sell}
                onChange={e => setForm(f => ({ ...f, sell: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Quantity</label>
              <input
                type="number"
                min={0}
                value={form.qty}
                onChange={e => setForm(f => ({ ...f, qty: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Low stock alert</label>
              <input
                type="number"
                min={0}
                value={form.minAlert}
                onChange={e => setForm(f => ({ ...f, minAlert: Number(e.target.value) }))}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">SKU</label>
              <input
                value={form.sku}
                onChange={e => setForm(f => ({ ...f, sku: e.target.value }))}
                placeholder="Auto-generated if blank"
                className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Supplier</label>
              <input
                list="sp-suppliers-list"
                value={form.supplier}
                onChange={e => setForm(f => ({ ...f, supplier: e.target.value }))}
                placeholder="Choose or type supplier"
                className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
              <datalist id="sp-suppliers-list">
                {data.suppliers.map(s => (
                  <option key={s.id} value={s.company || s.name} />
                ))}
              </datalist>
            </div>
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2 text-xs font-semibold border border-[#E5D7BC] dark:border-[#42322B] rounded-lg cursor-pointer"
            >
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg cursor-pointer"
            >
              {t(lang, 'save')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
