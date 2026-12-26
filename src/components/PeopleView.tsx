import { Plus, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { formatRs, t } from '../data/i18n';
import type { Customer, Lang, PaymentMethod, ShopData, Supplier } from '../types';
import { Modal } from './Modal';

interface PeopleViewProps {
  mode: 'customers' | 'suppliers' | 'udhar';
  data: ShopData;
  lang: Lang;
  externalSearch?: { query: string; seq: number };
  onAddCustomer: (c: Omit<Customer, 'id' | 'createdAt'>) => void;
  onAddSupplier: (s: Omit<Supplier, 'id' | 'createdAt'>) => void;
  onRecordPayment: (partyType: 'customer' | 'supplier', partyId: string, amount: number, method: Exclude<PaymentMethod, 'udhar'>, note: string) => void;
}

export function PeopleView({ mode, data, lang, externalSearch, onAddCustomer, onAddSupplier, onRecordPayment }: PeopleViewProps) {
  const [udharTab, setUdharTab] = useState<'collect' | 'pay'>('collect');
  const [query, setQuery] = useState('');
  const [payError, setPayError] = useState('');

  useEffect(() => {
    if (externalSearch && externalSearch.seq > 0) {
      setQuery(externalSearch.query);
    }
  }, [externalSearch]);

  useEffect(() => {
    setPayError('');
  }, [mode, udharTab]);
  const [addOpen, setAddOpen] = useState(false);
  const [payTarget, setPayTarget] = useState<{ type: 'customer' | 'supplier'; id: string; name: string; balance: number } | null>(null);
  const [payAmount, setPayAmount] = useState('');
  const [payMethod, setPayMethod] = useState<Exclude<PaymentMethod, 'udhar'>>('cash');
  const [payNote, setPayNote] = useState('');

  const [name, setName] = useState('');
  const [company, setCompany] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [openingBalance, setOpeningBalance] = useState(0);

  const effectiveType: 'customer' | 'supplier' =
    mode === 'customers' ? 'customer' :
    mode === 'suppliers' ? 'supplier' :
    udharTab === 'collect' ? 'customer' : 'supplier';

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    const source = effectiveType === 'customer' ? data.customers : data.suppliers;
    return source.filter(p => {
      if (mode === 'udhar' && p.balance <= 0) return false;
      if (!q) return true;
      const extra = 'company' in p ? p.company : '';
      return [p.name, p.phone, p.address, extra].some(v => v.toLowerCase().includes(q));
    });
  }, [data.customers, data.suppliers, effectiveType, mode, query]);

  const totalCollect = data.customers.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const totalPay = data.suppliers.reduce((s, sup) => s + Math.max(0, sup.balance), 0);

  const openAdd = () => {
    setName(''); setCompany(''); setPhone(''); setAddress(''); setOpeningBalance(0);
    setAddOpen(true);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    if (effectiveType === 'customer') {
      onAddCustomer({ name: name.trim(), phone: phone.trim(), address: address.trim(), balance: Math.max(0, openingBalance) });
    } else {
      onAddSupplier({ name: name.trim(), company: company.trim() || name.trim(), phone: phone.trim(), address: address.trim(), balance: Math.max(0, openingBalance) });
    }
    setAddOpen(false);
  };

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payTarget) return;
    const amt = Number(payAmount) || 0;
    if (amt <= 0) {
      setPayError('Enter an amount greater than 0.');
      return;
    }
    if (amt > payTarget.balance) {
      setPayError(`Amount cannot exceed current balance (${formatRs(payTarget.balance)}).`);
      return;
    }
    onRecordPayment(payTarget.type, payTarget.id, amt, payMethod, payNote.trim());
    setPayTarget(null);
    setPayAmount('');
    setPayNote('');
    setPayError('');
  };

  const heading = mode === 'customers'
    ? (lang === 'ne' ? 'ग्राहकहरू' : 'Customers')
    : mode === 'suppliers'
    ? (lang === 'ne' ? 'सप्लायरहरू' : 'Suppliers')
    : (lang === 'ne' ? 'उधारो / बाँकी हिसाब' : 'Udhar & Credit Ledger');

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">{heading}</h1>
          <p className="text-sm text-[#807060] dark:text-[#B5A391]">
            {mode === 'udhar'
              ? `To collect ${formatRs(totalCollect)} · To pay ${formatRs(totalPay)}`
              : effectiveType === 'customer'
              ? `${data.customers.length} customers · Total udhar ${formatRs(totalCollect)}`
              : `${data.suppliers.length} suppliers · Total payable ${formatRs(totalPay)}`}
          </p>
        </div>
        {mode !== 'udhar' && (
          <button
            type="button"
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg self-start sm:self-auto cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add {effectiveType}
          </button>
        )}
      </div>

      {mode === 'udhar' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-4 min-w-0">
            <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Udhar to collect (customers)</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-amber-600 dark:text-amber-400 break-words">{formatRs(totalCollect)}</div>
          </div>
          <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-4 min-w-0">
            <div className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">Bills to pay (suppliers)</div>
            <div className="mt-1.5 text-xl sm:text-2xl font-bold font-mono tabular-nums text-[#241914] dark:text-[#F7EDE2] break-words">{formatRs(totalPay)}</div>
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {mode === 'udhar' && (
          <div className="inline-flex items-center gap-1 p-1 bg-[#EFE3CA] dark:bg-[#342721] rounded-lg self-start">
            <button
              type="button"
              onClick={() => setUdharTab('collect')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                udharTab === 'collect' ? 'bg-[#FFFBF0] dark:bg-[#281E1A] text-[#241914] dark:text-[#F7EDE2] shadow-sm' : 'text-[#6B5A4C] dark:text-[#C4B2A0]'
              }`}
            >
              To collect
            </button>
            <button
              type="button"
              onClick={() => setUdharTab('pay')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                udharTab === 'pay' ? 'bg-[#FFFBF0] dark:bg-[#281E1A] text-[#241914] dark:text-[#F7EDE2] shadow-sm' : 'text-[#6B5A4C] dark:text-[#C4B2A0]'
              }`}
            >
              To pay
            </button>
          </div>
        )}
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#9A8B7A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder={`Search ${effectiveType}s...`}
            className="w-full pl-9 pr-3 py-2 text-sm bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#9B2930]/30 focus:border-[#9B2930]"
          />
        </div>
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5D7BC] dark:border-[#3D2E28] text-xs text-[#807060] dark:text-[#B5A391]">
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Name</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Phone</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Address</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">{effectiveType === 'customer' ? 'Udhar due' : 'Payable'}</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
              {list.map(person => (
                <tr key={person.id} className="hover:bg-[#F7EEDC] dark:hover:bg-[#332620]">
                  <td className="px-4 py-3 min-w-[140px]">
                    <div className="font-medium text-[#241914] dark:text-[#F7EDE2]">
                      {'company' in person ? person.company : person.name}
                    </div>
                    {'company' in person && person.name !== person.company && (
                      <div className="text-xs text-[#807060] dark:text-[#B5A391]">Contact: {person.name}</div>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{person.phone || '—'}</td>
                  <td className="px-4 py-3 text-[#6B5A4C] dark:text-[#C4B2A0] min-w-[120px]">{person.address || '—'}</td>
                  <td className={`px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                    person.balance > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
                  }`}>
                    {person.balance > 0 ? formatRs(person.balance) : 'Settled'}
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {person.balance > 0 ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPayError('');
                          setPayNote('');
                          setPayTarget({ type: effectiveType, id: person.id, name: 'company' in person ? person.company : person.name, balance: person.balance });
                          setPayAmount(String(person.balance));
                        }}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-[#53352D] dark:bg-[#F3E6CC] dark:text-[#241914] rounded-md hover:opacity-90 whitespace-nowrap cursor-pointer"
                      >
                        {effectiveType === 'customer' ? 'Collect' : 'Pay'}
                      </button>
                    ) : (
                      <span className="text-xs text-[#9A8B7A]">—</span>
                    )}
                  </td>
                </tr>
              ))}
              {list.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#807060] dark:text-[#B5A391]">
                    {mode === 'udhar' ? 'All accounts are settled.' : `No ${effectiveType}s found.`}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add new ${effectiveType}`}>
        <form onSubmit={handleAdd} className="space-y-4">
          {effectiveType === 'supplier' && (
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Company / Shop name</label>
              <input value={company} onChange={e => setCompany(e.target.value)} placeholder="e.g. Everest Distributors" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          )}
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">{effectiveType === 'supplier' ? 'Contact person *' : 'Customer name *'}</label>
            <input required value={name} onChange={e => setName(e.target.value)} placeholder="Full name" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Phone</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="98XXXXXXXX" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Opening balance (Rs.)</label>
              <input type="number" min={0} value={openingBalance} onChange={e => setOpeningBalance(Number(e.target.value) || 0)} className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Address</label>
            <input value={address} onChange={e => setAddress(e.target.value)} placeholder="Area, city" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setAddOpen(false)} className="px-4 py-2 text-xs font-semibold border border-[#E5D7BC] dark:border-[#42322B] rounded-lg cursor-pointer">{t(lang, 'cancel')}</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg cursor-pointer">{t(lang, 'save')}</button>
          </div>
        </form>
      </Modal>

      <Modal
        open={Boolean(payTarget)}
        onClose={() => { setPayTarget(null); setPayError(''); }}
        title={payTarget?.type === 'customer' ? `Collect payment from ${payTarget.name}` : `Pay supplier ${payTarget?.name}`}
        subtitle={payTarget ? `Current balance: ${formatRs(payTarget.balance)}` : ''}
      >
        <form onSubmit={handlePayment} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Amount (Rs.)</label>
              <input
                type="number"
                min={1}
                max={payTarget?.balance}
                required
                value={payAmount}
                onChange={e => { setPayAmount(e.target.value); setPayError(''); }}
                className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Method</label>
              <select value={payMethod} onChange={e => setPayMethod(e.target.value as Exclude<PaymentMethod, 'udhar'>)} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg">
                <option value="cash">Cash</option>
                <option value="esewa">eSewa</option>
                <option value="khalti">Khalti</option>
                <option value="fonepay">Fonepay</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Note</label>
            <input value={payNote} onChange={e => setPayNote(e.target.value)} placeholder="Optional remark" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          {payError && <p className="text-xs text-[#9B2930] dark:text-[#F39DA2]">{payError}</p>}
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => { setPayTarget(null); setPayError(''); }} className="px-4 py-2 text-xs font-semibold border border-[#E5D7BC] dark:border-[#42322B] rounded-lg cursor-pointer">{t(lang, 'cancel')}</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg cursor-pointer">Confirm payment</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
