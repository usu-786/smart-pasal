import { useEffect, useState } from 'react';
import { INDUSTRY_PRESETS, MODULES, getPreset } from '../data/presets';
import type { Employee, Lang, ModuleId, Product, ShopData } from '../types';
import { Modal } from './Modal';

interface SetupWizardProps {
  open: boolean;
  onClose: () => void;
  data: ShopData;
  lang: Lang;
  onUpdateShop: (patch: Partial<ShopData>) => void;
  onSaveProduct: (product: Omit<Product, 'id'>) => void;
  onAddEmployee: (emp: Omit<Employee, 'id'>) => void;
}

const STEPS = ['Business type', 'Profile', 'Modules', 'First product', 'Staff', 'Bank details'];

export function SetupWizard({ open, onClose, data, lang, onUpdateShop, onSaveProduct, onAddEmployee }: SetupWizardProps) {
  const [step, setStep] = useState(0);
  const [industry, setIndustry] = useState(data.industry);
  const [modules, setModules] = useState<ModuleId[]>(data.modules);
  const [shopName, setShopName] = useState(data.shopName);
  const [owner, setOwner] = useState(data.owner);
  const [staffCount, setStaffCount] = useState(data.staffCount || '2–5');
  const [branches, setBranches] = useState(data.branches || 1);

  const [prodName, setProdName] = useState('');
  const [prodSell, setProdSell] = useState('');
  const [prodQty, setProdQty] = useState('10');

  const [empName, setEmpName] = useState('');
  const [empRole, setEmpRole] = useState('');
  const [empSalary, setEmpSalary] = useState('18000');

  const [bank, setBank] = useState(data.payment);

  useEffect(() => {
    if (!open) return;
    setStep(0);
    setIndustry(data.industry);
    setModules(data.modules);
    setShopName(data.shopName);
    setOwner(data.owner);
    setStaffCount(data.staffCount || '2–5');
    setBranches(data.branches || 1);
    setBank(data.payment);
    setProdName('');
    setProdSell('');
    setProdQty('10');
    setEmpName('');
    setEmpRole('');
    setEmpSalary('18000');
  }, [open, data]);

  const selectIndustry = (id: string) => {
    setIndustry(id);
    const preset = getPreset(id);
    setModules([...preset.modules]);
  };

  const toggleMod = (id: ModuleId, locked?: boolean) => {
    if (locked) return;
    setModules(prev => (prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]));
  };

  const next = () => {
    if (step === 0) onUpdateShop({ industry, modules });
    if (step === 1) onUpdateShop({ shopName: shopName.trim() || data.shopName, owner: owner.trim() || data.owner, staffCount, branches });
    if (step === 2) onUpdateShop({ modules });
    if (step === 3 && prodName.trim()) {
      const preset = getPreset(industry);
      onSaveProduct({
        name: prodName.trim(),
        sku: `IT-${String(data.products.length + 1).padStart(3, '0')}`,
        barcode: '',
        category: preset.categories[0] || 'Other',
        unit: 'pcs',
        buy: 0,
        sell: Math.max(0, Number(prodSell) || 0),
        qty: Math.max(0, Number(prodQty) || 0),
        minAlert: data.lowAlertDefault,
        supplier: '',
      });
      setProdName(''); setProdSell('');
    }
    if (step === 4 && empName.trim()) {
      onAddEmployee({
        name: empName.trim(),
        role: empRole.trim() || 'Staff',
        phone: '',
        salary: Math.max(0, Number(empSalary) || 0),
        joinedAt: new Date().toISOString().slice(0, 10),
      });
      setEmpName(''); setEmpRole('');
    }
    if (step === 5) {
      onUpdateShop({ payment: bank, setupDone: true });
      setStep(0);
      onClose();
      return;
    }
    setStep(s => s + 1);
  };

  const skip = () => {
    if (step === 5) {
      onUpdateShop({ setupDone: true });
      setStep(0);
      onClose();
      return;
    }
    setStep(s => s + 1);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`Setup Guide · Step ${step + 1} of ${STEPS.length}`}
      subtitle={STEPS[step]}
      maxWidthClass="max-w-2xl"
    >
      <div className="space-y-5">
        <div className="grid grid-cols-6 gap-1.5" aria-hidden="true">
          {STEPS.map((label, idx) => (
            <div key={label} className={`h-1.5 rounded-full ${idx <= step ? 'bg-[#9B2930]' : 'bg-[#E5D7BC] dark:bg-[#342721]'}`} />
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Pick your business type to turn on the right tools automatically.</p>
            <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-2">
              {INDUSTRY_PRESETS.map(p => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectIndustry(p.id)}
                  className={`text-left p-2.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                    industry === p.id
                      ? 'border-[#9B2930] bg-[#F7E8DE] dark:bg-[#462627] text-[#241914] dark:text-[#F7EDE2]'
                      : 'border-[#E5D7BC] dark:border-[#3D2E28] text-[#4A3A2E] dark:text-[#E0D0BF] hover:border-[#C9B391]'
                  }`}
                >
                  {lang === 'ne' ? p.labelNe : p.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Business name</label>
              <input value={shopName} onChange={e => setShopName(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Owner name</label>
              <input value={owner} onChange={e => setOwner(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Team size</label>
              <select value={staffCount} onChange={e => setStaffCount(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg">
                <option value="Just me">Just me</option>
                <option value="2–5">2–5 people</option>
                <option value="6–20">6–20 people</option>
                <option value="20+">20+ people</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Number of branches</label>
              <input type="number" min={1} value={branches} onChange={e => setBranches(Number(e.target.value) || 1)} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {MODULES.map(m => (
              <label key={m.id} className="flex items-start gap-2.5 p-2.5 rounded-lg border border-[#E5D7BC] dark:border-[#3D2E28] cursor-pointer">
                <input
                  type="checkbox"
                  checked={modules.includes(m.id)}
                  disabled={m.locked}
                  onChange={() => toggleMod(m.id, m.locked)}
                  className="mt-0.5 accent-[#9B2930]"
                />
                <div>
                  <div className="text-xs font-semibold">{lang === 'ne' ? m.labelNe : m.label}</div>
                  <div className="text-[11px] text-[#807060] dark:text-[#B5A391]">{lang === 'ne' ? m.descriptionNe : m.description}</div>
                </div>
              </label>
            ))}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-3">
            <p className="text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Add a quick item or skip this step and add products later.</p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-3">
                <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Product / service name</label>
                <input value={prodName} onChange={e => setProdName(e.target.value)} placeholder="e.g. Milk Tea, Cement Bag" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Selling price (Rs.)</label>
                <input type="number" min={0} value={prodSell} onChange={e => setProdSell(e.target.value)} placeholder="100" className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Opening qty</label>
                <input type="number" min={0} value={prodQty} onChange={e => setProdQty(e.target.value)} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-3">
            <p className="text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Add a team member or skip if you run solo.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Name</label>
                <input value={empName} onChange={e => setEmpName(e.target.value)} placeholder="Staff name" className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Role</label>
                <input value={empRole} onChange={e => setEmpRole(e.target.value)} placeholder="Cashier, Helper..." className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Monthly salary (Rs.)</label>
                <input type="number" min={0} value={empSalary} onChange={e => setEmpSalary(e.target.value)} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Bank name</label>
              <input value={bank.bankName} onChange={e => setBank(b => ({ ...b, bankName: e.target.value }))} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Account number</label>
              <input value={bank.accNo} onChange={e => setBank(b => ({ ...b, accNo: e.target.value }))} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">eSewa ID</label>
              <input value={bank.esewaId} onChange={e => setBank(b => ({ ...b, esewaId: e.target.value }))} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Khalti ID</label>
              <input value={bank.khaltiId} onChange={e => setBank(b => ({ ...b, khaltiId: e.target.value }))} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E5D7BC] dark:border-[#3D2E28]">
          <div className="flex items-center gap-2">
            {step > 0 && (
              <button type="button" onClick={() => setStep(s => s - 1)} className="px-3 py-2 text-xs font-medium border border-[#E5D7BC] dark:border-[#42322B] rounded-lg cursor-pointer">
                Back
              </button>
            )}
            {step > 0 && (
              <button type="button" onClick={skip} className="px-3 py-2 text-xs font-medium text-[#807060] hover:text-[#241914] dark:hover:text-[#F7EDE2] cursor-pointer">
                Skip this step
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={next}
            className="px-5 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg cursor-pointer"
          >
            {step === 5 ? 'Finish setup' : 'Continue'}
          </button>
        </div>
      </div>
    </Modal>
  );
}
