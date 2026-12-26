import { Plus } from 'lucide-react';
import { useState } from 'react';
import { formatRs, t, todayISO } from '../data/i18n';
import type { AttendanceStatus, Employee, Lang, ShopData } from '../types';
import { Modal } from './Modal';

interface StaffViewProps {
  data: ShopData;
  lang: Lang;
  onAddEmployee: (emp: Omit<Employee, 'id'>) => void;
  onSetAttendance: (date: string, empId: string, status: AttendanceStatus) => void;
}

export function StaffView({ data, lang, onAddEmployee, onSetAttendance }: StaffViewProps) {
  const [date, setDate] = useState(todayISO());
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [salary, setSalary] = useState(18000);

  const dayRecord = data.attendance[date] || {};
  const totalSalary = data.employees.reduce((s, e) => s + e.salary, 0);
  const presentCount = data.employees.filter(e => dayRecord[e.id] === 'present').length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddEmployee({ name: name.trim(), role: role.trim() || 'Staff', phone: phone.trim(), salary: Math.max(0, salary), joinedAt: todayISO() });
    setName(''); setRole(''); setPhone(''); setSalary(18000);
    setOpen(false);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
            {lang === 'ne' ? 'कर्मचारी र हाजिरी' : 'Staff & Attendance'}
          </h1>
          <p className="text-sm text-[#807060] dark:text-[#B5A391]">
            {data.employees.length} team members · Monthly payroll {formatRs(totalSalary)} · {presentCount} present on {date}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <input
            type="date"
            value={date}
            onChange={e => setDate(e.target.value)}
            className="px-3 py-2 text-xs font-mono bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg"
          />
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add staff
          </button>
        </div>
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#E5D7BC] dark:border-[#3D2E28] text-xs text-[#807060] dark:text-[#B5A391]">
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Employee</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Role</th>
                <th className="px-4 py-3 text-left font-medium whitespace-nowrap">Phone</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Monthly salary</th>
                <th className="px-4 py-3 text-right font-medium whitespace-nowrap">Attendance ({date})</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDE2CC] dark:divide-[#3A2C26]">
              {data.employees.map(emp => {
                const status = dayRecord[emp.id];
                return (
                  <tr key={emp.id} className="hover:bg-[#F7EEDC] dark:hover:bg-[#332620]">
                    <td className="px-4 py-3 font-medium text-[#241914] dark:text-[#F7EDE2] whitespace-nowrap">{emp.name}</td>
                    <td className="px-4 py-3 text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{emp.role}</td>
                    <td className="px-4 py-3 font-mono tabular-nums text-[#6B5A4C] dark:text-[#C4B2A0] whitespace-nowrap">{emp.phone || '—'}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums whitespace-nowrap">{formatRs(emp.salary)}</td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex justify-end">
                        <div className="inline-flex items-center gap-1 p-0.5 bg-[#F3E9D6] dark:bg-[#1A1310] rounded-lg">
                          {([
                            ['present', 'Present', 'bg-emerald-700 text-white'],
                            ['half', 'Half', 'bg-amber-600 text-white'],
                            ['absent', 'Absent', 'bg-[#9B2930] text-white'],
                          ] as [AttendanceStatus, string, string][]).map(([id, label, activeCls]) => (
                            <button
                              key={id}
                              type="button"
                              onClick={() => onSetAttendance(date, emp.id, id)}
                              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                                status === id ? activeCls : 'text-[#665547] dark:text-[#C4B2A0] hover:text-[#241914] dark:hover:text-[#F5EBE0]'
                              }`}
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {data.employees.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-sm text-[#807060] dark:text-[#B5A391]">
                    No employees added yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add employee">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Full name *</label>
            <input required value={name} onChange={e => setName(e.target.value)} placeholder="e.g. Suman Rai" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Role</label>
              <input value={role} onChange={e => setRole(e.target.value)} placeholder="Cashier, Helper..." className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Phone</label>
              <input value={phone} onChange={e => setPhone(e.target.value)} placeholder="98XXXXXXXX" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Monthly salary (Rs.)</label>
            <input type="number" min={0} value={salary} onChange={e => setSalary(Number(e.target.value) || 0)} className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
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
