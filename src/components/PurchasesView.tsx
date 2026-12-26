import { Plus } from 'lucide-react';
import { useState } from 'react';
import { formatRs, t } from '../data/i18n';
import type { Lang, Purchase, ShopData } from '../types';
import { Modal } from './Modal';

interface PurchasesViewProps {
  data: ShopData;
  lang: Lang;
  onAddPurchase: (purchase: Omit<Purchase, 'id' | 'billNo' | 'date'>) => void;
}

export function PurchasesView({ data, lang, onAddPurchase }: PurchasesViewProps) {
  const [open, setOpen] = useState(false);
  const [supplierId, setSupplierId] = useState(data.suppliers[0]?.id || '');
  const [productId, setProductId] = useState(data.products[0]?.id || '');
  const [qty, setQty] = useState(10);
  const [cost, setCost] = useState(data.products[0]?.buy || 0);
  const [paid, setPaid] = useState<string>('');
  const [formError, setFormError] = useState('');

  const selectedProduct = data.products.find(p => p.id === productId);
  const lineTotal = Math.max(0, (Number(qty) || 0) * (Number(cost) || 0));
  const parsedPaid = paid === '' ? lineTotal : Number(paid);
  const previewDue = Number.isFinite(parsedPaid) ? Math.max(0, lineTotal - Math.max(0, parsedPaid)) : 0;

  const handleOpen = () => {
    const first = data.products[0];
    setProductId(first?.id || '');
    setCost(first?.buy || 0);
    setSupplierId(data.suppliers[0]?.id || '');
    setQty(10);
    setPaid('');
    setFormError('');
    setOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) {
      setFormError('Add a product first before recording a purchase.');
      return;
    }
    if (!Number.isFinite(qty) || qty <= 0) {
      setFormError('Quantity bought must be at least 1.');
      return;
    }
    if (cost < 0 || !Number.isFinite(cost)) {
      setFormError('Unit cost cannot be negative.');
      return;
    }
    if (paid !== '' && (!Number.isFinite(parsedPaid) || parsedPaid < 0 || parsedPaid > lineTotal)) {
      setFormError(`Amount paid must be between Rs. 0 and ${formatRs(lineTotal)}.`);
      return;
    }
    const supplier = data.suppliers.find(s => s.id === supplierId);
    const paidAmount = paid === '' ? lineTotal : parsedPaid;
    onAddPurchase({
      supplierId: supplier?.id,
      supplierName: supplier ? supplier.company || supplier.name : 'Direct Supplier',
      lines: [{ productId: selectedProduct.id, name: selectedProduct.name, qty, cost, unit: selectedProduct.unit }],
      total: lineTotal,
      paid: paidAmount,
    });
    setFormError('');
    setOpen(false);
  };

  const totalSpent = data.purchases.reduce((s, p) => s + p.total, 0);
  const totalDue = data.purchases.reduce((s, p) => s + Math.max(0, p.total - p.paid), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
            {lang === 'ne' ? 'खरिद विवरण' : 'Purchases'}
          </h1>
          <p className="text-sm text-[#807060] dark:text-[#B5A391]">
            Total purchases {formatRs(totalSpent)} · Payable balance {formatRs(totalDue)}
          </p>
        </div>
        <button
          type="button"
          onClick={handleOpen}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {t(lang, 'addPurchase')}
        </button>
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5D7BC] dark:border-[#3D2E28] text-xs text-[#807060] dark:text-[#B5A391]">
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Bill</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Supplier</th>
                <th className="px-4 py-3 text-left font-medium">Items</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Total</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Paid</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
              {data.purchases.map(po => {
                const due = Math.max(0, po.total - po.paid);
                return (
                  <tr key={po.id} className="hover:bg-[#F7EEDC] dark:hover:bg-[#332620]">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono font-semibold text-[#241914] dark:text-[#F7EDE2]">{po.billNo}</div>
                      <div className="text-xs font-mono text-[#807060] dark:text-[#B5A391]">{po.date.slice(0, 10)}</div>
                    </td>
                    <td className="px-4 py-3 text-[#4A3A2E] dark:text-[#E0D0BF] whitespace-nowrap">{po.supplierName}</td>
                    <td className="px-4 py-3 text-xs text-[#6B5A4C] dark:text-[#C4B2A0] min-w-[160px]">
                      {po.lines.map(l => `${l.name} (${l.qty} ${l.unit})`).join(', ')}
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">{formatRs(po.total)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-emerald-600 dark:text-emerald-400 whitespace-nowrap">{formatRs(po.paid)}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-amber-600 dark:text-amber-400 whitespace-nowrap">{due > 0 ? formatRs(due) : '—'}</td>
                  </tr>
                );
              })}
              {data.purchases.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-sm text-[#807060] dark:text-[#B5A391]">
                    No purchase bills recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Record stock purchase" subtitle="Automatically updates product stock and supplier balance.">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Supplier</label>
            <select
              value={supplierId}
              onChange={e => setSupplierId(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
            >
              <option value="">Direct Supplier</option>
              {data.suppliers.map(s => (
                <option key={s.id} value={s.id}>{s.company || s.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Product</label>
            {data.products.length === 0 ? (
              <p className="px-3 py-2.5 text-xs bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/50 text-amber-800 dark:text-amber-200 rounded-lg">
                No products found yet. Add an item in Products first before recording a purchase.
              </p>
            ) : (
              <select
                value={productId}
                onChange={e => {
                  const p = data.products.find(x => x.id === e.target.value);
                  setProductId(e.target.value);
                  setFormError('');
                  if (p) setCost(p.buy);
                }}
                className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              >
                {data.products.map(p => (
                  <option key={p.id} value={p.id}>{p.name} (Stock: {p.qty} {p.unit})</option>
                ))}
              </select>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Quantity bought</label>
              <input
                type="number"
                min={1}
                value={qty}
                onChange={e => { setQty(Number(e.target.value) || 0); setFormError(''); }}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Unit cost (Rs.)</label>
              <input
                type="number"
                min={0}
                value={cost}
                onChange={e => { setCost(Number(e.target.value) || 0); setFormError(''); }}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">
              Amount paid now (leave blank for full {formatRs(lineTotal)})
            </label>
            <input
              type="number"
              min={0}
              max={lineTotal}
              value={paid}
              onChange={e => { setPaid(e.target.value); setFormError(''); }}
              placeholder={String(lineTotal)}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
            />
            {paid !== '' && previewDue > 0 && (
              <p className="mt-1 text-xs text-amber-700 dark:text-amber-300 font-mono tabular-nums">
                Remaining due to supplier: {formatRs(previewDue)}
              </p>
            )}
          </div>
          {formError && <p className="text-xs text-[#9B2930] dark:text-[#F39DA2]">{formError}</p>}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-xs font-semibold border border-[#E5D7BC] dark:border-[#42322B] rounded-lg cursor-pointer">
              {t(lang, 'cancel')}
            </button>
            <button
              type="submit"
              disabled={!selectedProduct || qty <= 0}
              className="px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg cursor-pointer"
            >
              Save purchase · {formatRs(lineTotal)}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
