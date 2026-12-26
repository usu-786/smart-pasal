import { Minus, Plus, Printer, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatRs, t } from '../data/i18n';
import type { Lang, PaymentMethod, Product, Sale, SaleLine, ShopData } from '../types';
import { Modal } from './Modal';

interface PosViewProps {
  data: ShopData;
  lang: Lang;
  onCompleteSale: (sale: Omit<Sale, 'id' | 'invoiceNo' | 'date'>) => Sale;
}

const METHODS: { id: PaymentMethod; label: string }[] = [
  { id: 'cash', label: 'Cash' },
  { id: 'esewa', label: 'eSewa' },
  { id: 'khalti', label: 'Khalti' },
  { id: 'fonepay', label: 'Fonepay' },
  { id: 'udhar', label: 'Udhar' },
];

export function PosView({ data, lang, onCompleteSale }: PosViewProps) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [cart, setCart] = useState<SaleLine[]>([]);
  const [customerId, setCustomerId] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [discount, setDiscount] = useState(0);
  const [paidInput, setPaidInput] = useState<string>('');
  const [receipt, setReceipt] = useState<Sale | null>(null);
  const [error, setError] = useState('');

  const categories = useMemo(() => {
    const set = new Set(data.products.map(p => p.category));
    return ['All', ...Array.from(set)];
  }, [data.products]);

  const filteredProducts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return data.products.filter(p => {
      if (category !== 'All' && p.category !== category) return false;
      if (!q) return true;
      return [p.name, p.sku, p.barcode, p.category].some(v => v.toLowerCase().includes(q));
    });
  }, [data.products, query, category]);

  const subtotal = useMemo(() => cart.reduce((s, l) => s + l.qty * l.price, 0), [cart]);
  const safeDiscount = Math.min(Math.max(0, discount), subtotal);
  const total = Math.max(0, subtotal - safeDiscount);
  const effectivePaid = method === 'udhar' ? Math.min(total, Math.max(0, Number(paidInput) || 0)) : total;
  const due = Math.max(0, total - effectivePaid);

  const addToCart = (product: Product) => {
    setError('');
    setCart(prev => {
      const existing = prev.find(l => l.productId === product.id);
      if (existing) {
        return prev.map(l => (l.productId === product.id ? { ...l, qty: l.qty + 1 } : l));
      }
      return [...prev, { productId: product.id, name: product.name, qty: 1, price: product.sell, buy: product.buy, unit: product.unit }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart(prev =>
      prev
        .map(l => (l.productId === productId ? { ...l, qty: l.qty + delta } : l))
        .filter(l => l.qty > 0),
    );
  };

  const handleCheckout = () => {
    if (!cart.length) {
      setError('Add at least one product to create a bill.');
      return;
    }
    if (due > 0 && !customerId) {
      setError('Select a customer to record udhar (credit balance).');
      return;
    }
    const customer = data.customers.find(c => c.id === customerId);
    const created = onCompleteSale({
      customerId: customer?.id,
      customerName: customer ? customer.name : 'Walk-in Customer',
      lines: cart,
      subtotal,
      discount: safeDiscount,
      total,
      paid: effectivePaid,
      method,
    });
    setReceipt(created);
    setCart([]);
    setDiscount(0);
    setPaidInput('');
    setCustomerId('');
    setMethod('cash');
    setError('');
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
          {lang === 'ne' ? 'बिक्री (POS बिलिङ)' : 'Sales & Billing (POS)'}
        </h1>
        <p className="text-sm text-[#807060] dark:text-[#B5A391]">
          Tap items to build a bill, accept Cash, eSewa, Khalti, Fonepay or Udhar, and print a receipt.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#9A8B7A] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Search item, SKU or barcode..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg text-[#241914] dark:text-[#F7EDE2] placeholder:text-[#9A8B7A] focus:outline-none focus:ring-2 focus:ring-[#9B2930]/30 focus:border-[#9B2930]"
              />
            </div>
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {categories.map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  category === cat
                    ? 'bg-[#53352D] text-white dark:bg-[#F3E6CC] dark:text-[#241914]'
                    : 'bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] text-[#5C4B3E] dark:text-[#D5C3B1] hover:bg-[#F7EEDC] dark:hover:bg-[#332620]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2.5 sm:gap-3">
            {filteredProducts.map(product => {
              const out = product.qty <= 0;
              const low = product.qty > 0 && product.qty <= product.minAlert;
              return (
                <button
                  key={product.id}
                  type="button"
                  onClick={() => addToCart(product)}
                  className="text-left bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] hover:border-[#9B2930] dark:hover:border-[#9B2930] active:scale-[0.98] rounded-xl p-3 sm:p-4 transition-all cursor-pointer flex flex-col justify-between gap-2 min-w-0"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] sm:text-xs text-[#807060] dark:text-[#B5A391] truncate">
                      {product.category} · {product.sku}
                    </div>
                    <div className="mt-1 text-xs sm:text-sm font-semibold text-[#241914] dark:text-[#F7EDE2] line-clamp-2 leading-snug">
                      {product.name}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-end justify-between gap-1 pt-2 border-t border-[#EDE2CC] dark:border-[#3A2C26]">
                    <span className="text-sm sm:text-base font-bold font-mono tabular-nums text-[#241914] dark:text-[#F7EDE2]">
                      {formatRs(product.sell)}
                    </span>
                    <span className={`text-[11px] sm:text-xs font-medium tabular-nums ${
                      out ? 'text-red-600 dark:text-red-400' : low ? 'text-amber-600 dark:text-amber-400' : 'text-[#807060] dark:text-[#B5A391]'
                    }`}>
                      {out ? 'Out' : `${product.qty} ${product.unit}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
          {filteredProducts.length === 0 && (
            <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-8 text-center text-sm text-[#807060] dark:text-[#B5A391]">
              No matching products found.
            </div>
          )}
        </div>

        <div
          id="pos-cart-panel"
          className="scroll-mt-20 lg:col-span-5 xl:col-span-4 bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-4 sm:p-5 space-y-4 lg:sticky lg:top-20"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Current bill</h2>
            {cart.length > 0 && (
              <button
                type="button"
                onClick={() => setCart([])}
                className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
              >
                {t(lang, 'clearCart')}
              </button>
            )}
          </div>

          {cart.length === 0 ? (
            <p className="text-xs text-[#807060] dark:text-[#B5A391] py-8 text-center border border-dashed border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg">
              {t(lang, 'emptyCart')}
            </p>
          ) : (
            <ul className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26] max-h-64 overflow-y-auto">
              {cart.map(line => (
                <li key={line.productId} className="py-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium text-[#241914] dark:text-[#F7EDE2] truncate">{line.name}</div>
                    <div className="text-xs font-mono tabular-nums text-[#807060] dark:text-[#B5A391]">
                      {formatRs(line.price)} / {line.unit}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => updateQty(line.productId, -1)}
                      aria-label="Decrease quantity"
                      className="w-7 h-7 rounded-md bg-[#F3E9D6] dark:bg-[#342721] flex items-center justify-center text-[#4A3A2E] dark:text-[#EFE2D3] hover:bg-[#E7D8B9] dark:hover:bg-[#42322B] cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-7 text-center text-xs font-mono tabular-nums font-semibold">{line.qty}</span>
                    <button
                      type="button"
                      onClick={() => updateQty(line.productId, 1)}
                      aria-label="Increase quantity"
                      className="w-7 h-7 rounded-md bg-[#F3E9D6] dark:bg-[#342721] flex items-center justify-center text-[#4A3A2E] dark:text-[#EFE2D3] hover:bg-[#E7D8B9] dark:hover:bg-[#42322B] cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setCart(prev => prev.filter(l => l.productId !== line.productId))}
                      aria-label="Remove item"
                      className="p-1 text-[#9A8B7A] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <div className="space-y-3 pt-3 border-t border-[#E5D7BC] dark:border-[#3D2E28]">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Customer</label>
              <select
                value={customerId}
                onChange={e => setCustomerId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg text-[#241914] dark:text-[#F7EDE2]"
              >
                <option value="">Walk-in Customer</option>
                {data.customers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} {c.balance > 0 ? `(Due ${formatRs(c.balance)})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Payment method</label>
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1 p-1 bg-[#F3E9D6] dark:bg-[#1A1310] rounded-lg">
                {METHODS.map(m => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`py-2 sm:py-1.5 text-[11px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                      method === m.id
                        ? 'bg-[#FFFBF0] dark:bg-[#49322A] text-[#241914] dark:text-[#F7EDE2] shadow-sm'
                        : 'text-[#6B5A4C] dark:text-[#C4B2A0] hover:text-[#241914] dark:hover:text-[#EFE2D3]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">{t(lang, 'discount')} (Rs.)</label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={e => setDiscount(Number(e.target.value) || 0)}
                  className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
                />
              </div>
              {method === 'udhar' && (
                <div>
                  <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Paid now (Rs.)</label>
                  <input
                    type="number"
                    min={0}
                    max={total}
                    value={paidInput}
                    onChange={e => setPaidInput(e.target.value)}
                    placeholder="0"
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-1.5 pt-3 border-t border-[#E5D7BC] dark:border-[#3D2E28] text-sm">
            <div className="flex justify-between text-[#807060] dark:text-[#B5A391]">
              <span>{t(lang, 'subtotal')}</span>
              <span className="font-mono tabular-nums">{formatRs(subtotal)}</span>
            </div>
            {safeDiscount > 0 && (
              <div className="flex justify-between text-[#807060] dark:text-[#B5A391]">
                <span>{t(lang, 'discount')}</span>
                <span className="font-mono tabular-nums">- {formatRs(safeDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-base font-bold text-[#241914] dark:text-[#F7EDE2] pt-1">
              <span>{t(lang, 'total')}</span>
              <span className="font-mono tabular-nums">{formatRs(total)}</span>
            </div>
            {due > 0 && (
              <div className="flex justify-between text-xs font-semibold text-amber-600 dark:text-amber-400">
                <span>Udhar balance added</span>
                <span className="font-mono tabular-nums">{formatRs(due)}</span>
              </div>
            )}
          </div>

          {cart.some(l => {
            const p = data.products.find(x => x.id === l.productId);
            return p && l.qty > p.qty;
          }) && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              One or more items exceed available stock. You can still complete the bill if needed.
            </p>
          )}
          {error && <p className="text-xs text-[#9B2930] dark:text-[#F39DA2]">{error}</p>}

          <button
            type="button"
            onClick={handleCheckout}
            disabled={cart.length === 0}
            className="w-full py-3 sm:py-2.5 px-4 text-sm font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] disabled:opacity-45 disabled:cursor-not-allowed rounded-lg transition-colors cursor-pointer"
          >
            {t(lang, 'completeSale')} · {formatRs(total)}
          </button>
        </div>
      </div>

      {/* Mobile Jump-to-Bill Pill */}
      {cart.length > 0 && (
        <div className="lg:hidden fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] left-3 right-20 z-30">
          <button
            type="button"
            onClick={() => document.getElementById('pos-cart-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })}
            className="w-full px-4 py-2.5 rounded-full bg-[#4E3129] text-white shadow-lg flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer"
          >
            <span>{cart.reduce((s, l) => s + l.qty, 0)} items in bill</span>
            <span className="font-mono tabular-nums">{formatRs(total)} ↓</span>
          </button>
        </div>
      )}

      <Modal open={Boolean(receipt)} onClose={() => setReceipt(null)} title="Sale Receipt" subtitle={receipt ? `Invoice ${receipt.invoiceNo}` : ''}>
        {receipt && (
          <div className="space-y-4">
            <div id="printable-receipt" className="text-sm space-y-3 p-4 border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg bg-[#FAF3E3]/60 dark:bg-[#1E1612]/50">
              <div className="text-center border-b border-dashed border-[#D9C8AA] dark:border-[#4B3A32] pb-3">
                <div className="font-bold text-base text-[#241914] dark:text-[#F7EDE2]">{data.shopName}</div>
                <div className="text-xs text-[#807060] dark:text-[#B5A391]">{data.address} · {data.phone}</div>
                <div className="text-xs font-mono tabular-nums text-[#807060] dark:text-[#B5A391] mt-1">
                  {receipt.invoiceNo} · {new Date(receipt.date).toLocaleString()}
                </div>
              </div>
              <div className="flex justify-between text-xs text-[#6B5A4C] dark:text-[#C4B2A0]">
                <span>Customer: <strong className="text-[#241914] dark:text-[#F7EDE2]">{receipt.customerName}</strong></span>
                <span className="capitalize">Method: {receipt.method}</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-[#E5D7BC] dark:border-[#42322B] text-[#807060] dark:text-[#B5A391]">
                      <th className="py-1.5 text-left font-medium">Item</th>
                      <th className="py-1.5 text-right font-medium whitespace-nowrap">Qty</th>
                      <th className="py-1.5 text-right font-medium whitespace-nowrap">Rate</th>
                      <th className="py-1.5 text-right font-medium whitespace-nowrap">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
                    {receipt.lines.map(l => (
                      <tr key={l.productId}>
                        <td className="py-1.5 pr-2">{l.name}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums whitespace-nowrap">{l.qty} {l.unit}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums whitespace-nowrap">{l.price}</td>
                        <td className="py-1.5 text-right font-mono tabular-nums whitespace-nowrap">{formatRs(l.qty * l.price)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="border-t border-dashed border-[#D9C8AA] dark:border-[#4B3A32] pt-2 space-y-1 text-xs">
                <div className="flex justify-between"><span>Subtotal</span><span className="font-mono tabular-nums">{formatRs(receipt.subtotal)}</span></div>
                {receipt.discount > 0 && <div className="flex justify-between"><span>Discount</span><span className="font-mono tabular-nums">- {formatRs(receipt.discount)}</span></div>}
                <div className="flex justify-between text-sm font-bold pt-1"><span>Total</span><span className="font-mono tabular-nums">{formatRs(receipt.total)}</span></div>
                <div className="flex justify-between"><span>Paid</span><span className="font-mono tabular-nums">{formatRs(receipt.paid)}</span></div>
                {receipt.total - receipt.paid > 0 && (
                  <div className="flex justify-between text-amber-600 dark:text-amber-400 font-semibold">
                    <span>Udhar Due</span><span className="font-mono tabular-nums">{formatRs(receipt.total - receipt.paid)}</span>
                  </div>
                )}
              </div>
              {data.payment.bankName && (
                <div className="border-t border-dashed border-[#D9C8AA] dark:border-[#4B3A32] pt-2 text-[11px] text-[#807060] dark:text-[#B5A391] flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-semibold text-[#4A3A2E] dark:text-[#E0D0BF]">{data.payment.bankName} · {data.payment.branch}</div>
                    <div className="break-all">A/C: {data.payment.accNo}</div>
                    {data.payment.esewaId && <div>eSewa / Khalti: {data.payment.esewaId}</div>}
                  </div>
                  <div className="w-12 h-12 border border-[#D9C8AA] dark:border-[#4B3A32] rounded bg-white p-1 grid grid-cols-3 grid-rows-3 gap-0.5 shrink-0" aria-label="Payment QR">
                    {[1,1,1,1,0,1,1,1,1].map((filled, idx) => (
                      <div key={idx} className={filled ? 'bg-[#241914]' : 'bg-transparent'} />
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#53352D] dark:bg-[#F3E6CC] dark:text-[#241914] rounded-lg cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" /> {t(lang, 'printBill')}
              </button>
              <button
                type="button"
                onClick={() => setReceipt(null)}
                className="px-4 py-2 text-xs font-semibold border border-[#E5D7BC] dark:border-[#42322B] rounded-lg cursor-pointer"
              >
                {t(lang, 'close')}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
