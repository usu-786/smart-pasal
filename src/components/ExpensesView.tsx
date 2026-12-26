import { Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { formatRs, t, todayISO } from '../data/i18n';
import type { Expense, Lang, ShopData } from '../types';
import { Modal } from './Modal';

interface ExpensesViewProps {
  data: ShopData;
  lang: Lang;
  onAddExpense: (exp: Omit<Expense, 'id'>) => void;
  onDeleteExpense: (id: string) => void;
}

const CATEGORIES = ['Rent', 'Salary', 'Electricity', 'Transport', 'Internet', 'Tea & Snacks', 'Maintenance', 'Other'];

export function ExpensesView({ data, lang, onAddExpense, onDeleteExpense }: ExpensesViewProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Rent');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());

  const total = useMemo(() => data.expenses.reduce((s, e) => s + e.amount, 0), [data.expenses]);
  const byCategory = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of data.expenses) {
      map.set(e.category, (map.get(e.category) || 0) + e.amount);
    }
    return Array.from(map.entries()).sort((a, b) => b[1] - a[1]);
  }, [data.expenses]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount) || 0;
    if (!title.trim() || amt <= 0) return;
    onAddExpense({ title: title.trim(), category, amount: amt, date });
    setTitle(''); setAmount(''); setDate(todayISO());
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
            {lang === 'ne' ? 'खर्चहरू' : 'Expenses'}
          </h1>
          <p className="text-sm text-[#807060] dark:text-[#B5A391]">
            Total recorded expenses: <span className="font-mono tabular-nums font-semibold text-[#241914] dark:text-[#F7EDE2]">{formatRs(total)}</span>
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" /> {t(lang, 'addExpense')}
        </button>
      </div>

      {byCategory.length > 0 && (
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-3">
          {byCategory.slice(0, 4).map(([cat, amt]) => (
            <div key={cat} className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
              <div className="text-xs text-[#807060] dark:text-[#B5A391] truncate">{cat}</div>
              <div className="mt-1 text-base sm:text-lg font-bold font-mono tabular-nums text-[#241914] dark:text-[#F7EDE2] break-words">{formatRs(amt)}</div>
              <div className="text-xs text-[#9A8B7A] tabular-nums">{Math.round((amt / Math.max(total, 1)) * 100)}% of total</div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5D7BC] dark:border-[#3D2E28] text-xs text-[#807060] dark:text-[#B5A391]">
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Description</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Category</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Date</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Amount</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
              {data.expenses.map(exp => (
                <tr key={exp.id} className="hover:bg-[#F7EEDC] dark:hover:bg-[#332620]">
                  <td className="px-4 py-3 font-medium text-[#241914] dark:text-[#F7EDE2] min-w-[140px]">{exp.title}</td>
                  <td className="px-4 py-3 text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{exp.category}</td>
                  <td className="px-4 py-3 font-mono tabular-nums text-[#807060] dark:text-[#B5A391] whitespace-nowrap">{exp.date}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap">{formatRs(exp.amount)}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => onDeleteExpense(exp.id)}
                      aria-label={`Delete ${exp.title}`}
                      className="p-1.5 rounded-md text-[#9A8B7A] hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {data.expenses.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#807060] dark:text-[#B5A391]">
                    No expenses recorded yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add expense">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Description *</label>
            <input required value={title} onChange={e => setTitle(e.target.value)} placeholder="e.g. Monthly shop rent" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Category</label>
              <select value={category} onChange={e => setCategory(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg">
                {CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Date</label>
              <input type="date" value={date} onChange={e => setDate(e.target.value)} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Amount (Rs.) *</label>
            <input type="number" min={1} required value={amount} onChange={e => setAmount(e.target.value)} placeholder="0" className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 text-xs font-semibold border border-[#E5D7BC] dark:border-[#42322B] rounded-lg cursor-pointer">{t(lang, 'cancel')}</button>
            <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg cursor-pointer">{t(lang, 'save')}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
