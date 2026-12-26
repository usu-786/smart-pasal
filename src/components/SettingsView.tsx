import { Check, Globe, Moon, RotateCcw, Settings2, Sun } from 'lucide-react';
import { useEffect, useState } from 'react';
import { INDUSTRY_PRESETS, MODULES } from '../data/presets';
import type { Lang, ModuleId, ShopData } from '../types';

interface SettingsViewProps {
  data: ShopData;
  lang: Lang;
  dark: boolean;
  onChangeLang: (lang: Lang) => void;
  onToggleTheme: () => void;
  onUpdateShop: (patch: Partial<ShopData>) => void;
  onOpenSetup: () => void;
  onShowLanding: () => void;
  onResetDemo: () => void;
}

export function SettingsView({
  data,
  lang,
  dark,
  onChangeLang,
  onToggleTheme,
  onUpdateShop,
  onOpenSetup,
  onShowLanding,
  onResetDemo,
}: SettingsViewProps) {
  const [savedMsg, setSavedMsg] = useState('');
  const [profile, setProfile] = useState({
    shopName: data.shopName,
    owner: data.owner,
    phone: data.phone,
    address: data.address,
  });
  const [bank, setBank] = useState(data.payment);

  useEffect(() => {
    setProfile({
      shopName: data.shopName,
      owner: data.owner,
      phone: data.phone,
      address: data.address,
    });
    setBank(data.payment);
  }, [data.shopName, data.owner, data.phone, data.address, data.payment]);

  const flashSaved = (msg: string) => {
    setSavedMsg(msg);
    setTimeout(() => setSavedMsg(''), 2500);
  };

  const applyIndustry = (industryId: string) => {
    const preset = INDUSTRY_PRESETS.find(p => p.id === industryId);
    if (!preset) return;
    onUpdateShop({ industry: preset.id, modules: [...preset.modules] });
    flashSaved(`Switched to ${preset.label}. Navigation updated.`);
  };

  const toggleModule = (modId: ModuleId, locked?: boolean) => {
    if (locked) return;
    const exists = data.modules.includes(modId);
    const next = exists ? data.modules.filter(m => m !== modId) : [...data.modules, modId];
    onUpdateShop({ modules: next });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#241914] dark:text-[#F7EDE2]">
            {lang === 'ne' ? 'सेटिङ्स' : 'Settings'}
          </h1>
          <p className="text-sm text-[#807060] dark:text-[#B5A391]">
            Customize your business type, active modules, language, theme, and bank details.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenSetup}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg whitespace-nowrap cursor-pointer"
          >
            <Settings2 className="w-3.5 h-3.5" /> Open setup guide
          </button>
          <button
            type="button"
            onClick={onShowLanding}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-lg hover:bg-[#F7EEDC] dark:hover:bg-[#332620] whitespace-nowrap cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5" /> Landing page
          </button>
        </div>
      </div>

      {savedMsg && (
        <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 px-3 py-2 rounded-lg">
          <Check className="w-3.5 h-3.5" /> {savedMsg}
        </div>
      )}

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 space-y-4">
        <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Language & appearance</h2>
        <div className="flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0]">Language</span>
            <div className="inline-flex p-1 bg-[#F3E9D6] dark:bg-[#1A1310] rounded-lg">
              <button
                type="button"
                onClick={() => onChangeLang('en')}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${lang === 'en' ? 'bg-[#FFFBF0] dark:bg-[#49322A] text-[#241914] dark:text-[#F7EDE2] shadow-sm' : 'text-[#807060]'}`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('ne')}
                className={`px-3 py-1 text-xs font-semibold rounded-md cursor-pointer ${lang === 'ne' ? 'bg-[#FFFBF0] dark:bg-[#49322A] text-[#241914] dark:text-[#F7EDE2] shadow-sm' : 'text-[#807060]'}`}
              >
                नेपाली
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0]">Theme</span>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium bg-[#F3E9D6] dark:bg-[#1A1310] rounded-lg hover:bg-[#E7D8B9] dark:hover:bg-[#342721] cursor-pointer"
            >
              {dark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              {dark ? 'Switch to light' : 'Switch to dark'}
            </button>
          </div>
        </div>
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Business type (16 presets)</h2>
          <p className="text-xs text-[#807060] dark:text-[#B5A391] mt-0.5">
            Selecting a business type automatically turns on its recommended tools and product categories.
          </p>
        </div>
        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-2.5">
          {INDUSTRY_PRESETS.map(preset => {
            const active = data.industry === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyIndustry(preset.id)}
                className={`text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                  active
                    ? 'border-[#9B2930] bg-[#F7E8DE] dark:bg-[#462627] text-[#241914] dark:text-[#F7EDE2]'
                    : 'border-[#E5D7BC] dark:border-[#3D2E28] hover:border-[#C9B391] dark:hover:border-[#5C463B] text-[#4A3A2E] dark:text-[#E0D0BF]'
                }`}
              >
                <div className="text-xs font-semibold truncate">{lang === 'ne' ? preset.labelNe : preset.label}</div>
                <div className="text-[11px] text-[#807060] dark:text-[#B5A391] line-clamp-1 mt-0.5">
                  {preset.modules.length} modules
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 space-y-4">
        <div>
          <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Active modules</h2>
          <p className="text-xs text-[#807060] dark:text-[#B5A391] mt-0.5">
            Turn tools on or off. Navigation updates immediately.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
          {MODULES.map(mod => {
            const checked = data.modules.includes(mod.id);
            return (
              <label
                key={mod.id}
                className={`flex items-start gap-3 p-3 rounded-lg border transition-colors ${
                  mod.locked ? 'opacity-70 cursor-not-allowed' : 'cursor-pointer hover:bg-[#F7EEDC] dark:hover:bg-[#332620]'
                } ${checked ? 'border-[#C9B391] dark:border-[#5C463B]' : 'border-[#E5D7BC] dark:border-[#3D2E28]'}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={mod.locked}
                  onChange={() => toggleModule(mod.id, mod.locked)}
                  className="mt-0.5 accent-[#9B2930]"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#241914] dark:text-[#F7EDE2]">
                    {lang === 'ne' ? mod.labelNe : mod.label}
                  </div>
                  <div className="text-[11px] text-[#807060] dark:text-[#B5A391] mt-0.5">
                    {lang === 'ne' ? mod.descriptionNe : mod.description}
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <form
          onSubmit={e => {
            e.preventDefault();
            onUpdateShop(profile);
            flashSaved('Business profile saved.');
          }}
          className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Business profile</h2>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Business name</label>
            <input value={profile.shopName} onChange={e => setProfile(p => ({ ...p, shopName: e.target.value }))} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Owner name</label>
            <input value={profile.owner} onChange={e => setProfile(p => ({ ...p, owner: e.target.value }))} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Phone</label>
              <input value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Address</label>
              <input value={profile.address} onChange={e => setProfile(p => ({ ...p, address: e.target.value }))} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#53352D] dark:bg-[#F3E6CC] dark:text-[#241914] rounded-lg cursor-pointer">
            Save profile
          </button>
        </form>

        <form
          onSubmit={e => {
            e.preventDefault();
            onUpdateShop({ payment: bank });
            flashSaved('Bank & payment details saved.');
          }}
          className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 space-y-3"
        >
          <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Bank & payment details (for bills)</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Bank name</label>
              <input value={bank.bankName} onChange={e => setBank(b => ({ ...b, bankName: e.target.value }))} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Branch</label>
              <input value={bank.branch} onChange={e => setBank(b => ({ ...b, branch: e.target.value }))} className="w-full px-3 py-2 text-sm bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Account number</label>
            <input value={bank.accNo} onChange={e => setBank(b => ({ ...b, accNo: e.target.value }))} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">eSewa ID</label>
              <input value={bank.esewaId} onChange={e => setBank(b => ({ ...b, esewaId: e.target.value }))} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#6B5A4C] dark:text-[#C4B2A0] mb-1">Khalti ID</label>
              <input value={bank.khaltiId} onChange={e => setBank(b => ({ ...b, khaltiId: e.target.value }))} className="w-full px-3 py-2 text-sm font-mono bg-[#FAF3E3] dark:bg-[#1A1310] border border-[#E5D7BC] dark:border-[#42322B] rounded-lg" />
            </div>
          </div>
          <button type="submit" className="px-4 py-2 text-xs font-semibold text-white bg-[#53352D] dark:bg-[#F3E6CC] dark:text-[#241914] rounded-lg cursor-pointer">
            Save bank details
          </button>
        </form>
      </div>

      <div className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-[#241914] dark:text-[#F7EDE2]">Demo data</h2>
          <p className="text-xs text-[#807060] dark:text-[#B5A391] mt-0.5">Data is stored locally in your browser. Reset restores the Kathmandu General Store sample dataset.</p>
        </div>
        <button
          type="button"
          onClick={() => {
            onResetDemo();
            flashSaved('Demo data restored.');
          }}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-red-600 dark:text-red-400 border border-red-200 dark:border-red-900/60 rounded-lg hover:bg-red-50 dark:hover:bg-red-950/30 cursor-pointer shrink-0"
        >
          <RotateCcw className="w-3.5 h-3.5" /> Reset demo data
        </button>
      </div>
    </div>
  );
}
