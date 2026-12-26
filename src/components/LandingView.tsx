import { ArrowRight, BarChart3, Boxes, CreditCard, Mic, Receipt, Users } from 'lucide-react';
import { INDUSTRY_PRESETS } from '../data/presets';
import { BrandMark } from './BrandMark';

interface LandingViewProps {
  onEnterApp: () => void;
}

export function LandingView({ onEnterApp }: LandingViewProps) {
  return (
    <div className="min-h-screen bg-[#F3E6CC] dark:bg-[#1A1310] text-[#241914] dark:text-[#F7EDE2]">
      <header className="sticky top-0 z-30 bg-[#FAF3E3]/90 dark:bg-[#221916]/90 backdrop-blur border-b border-[#E5D7BC] dark:border-[#3D2E28]">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-4 sm:gap-8">
          <a href="#top" className="inline-flex items-center gap-2 sm:gap-2.5 text-base sm:text-lg font-bold tracking-tight whitespace-nowrap shrink-0">
            <BrandMark size={26} />
            <span>Smart<span className="text-[#9B2930]">Pasal</span></span>
          </a>
          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#5C4B3E] dark:text-[#D5C3B1]">
            <a href="#features" className="hover:text-[#241914] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">Features</a>
            <a href="#industries" className="hover:text-[#241914] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">Industries</a>
            <a href="#how" className="hover:text-[#241914] dark:hover:text-white transition-colors whitespace-nowrap shrink-0">How it works</a>
          </nav>
          <button
            type="button"
            onClick={onEnterApp}
            className="px-3.5 sm:px-4 py-2 text-xs font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Open App
          </button>
        </div>
        <nav className="md:hidden border-t border-[#E5D7BC]/70 dark:border-[#3D2E28]/70 px-4 h-10 flex items-center justify-center gap-5 text-xs font-medium text-[#5C4B3E] dark:text-[#D5C3B1] overflow-x-auto no-scrollbar">
          <a href="#features" className="hover:text-[#241914] dark:hover:text-white whitespace-nowrap shrink-0">Features</a>
          <a href="#industries" className="hover:text-[#241914] dark:hover:text-white whitespace-nowrap shrink-0">Industries</a>
          <a href="#how" className="hover:text-[#241914] dark:hover:text-white whitespace-nowrap shrink-0">How it works</a>
        </nav>
      </header>

      <main id="top" className="max-w-6xl mx-auto px-4 sm:px-6 py-10 sm:py-16 md:py-24 space-y-14 sm:space-y-24">
        <section className="max-w-3xl mx-auto text-center space-y-4 sm:space-y-6">
          <p className="text-xs font-medium text-[#807060] dark:text-[#B5A391]">
            Made in Nepal · Bilingual English &amp; नेपाली · Offline-ready
          </p>
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight leading-[1.12] [text-wrap:balance]">
            Your business, your voice, one simple platform
          </h1>
          <p className="text-sm sm:text-lg text-[#6B5A4C] dark:text-[#C4B2A0] max-w-2xl mx-auto leading-relaxed">
            Replace notebooks, calculators and messy khata with SmartPasal. Track sales, stock, udhar credit, staff attendance, expenses and reports — tailored to 16 business types.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={onEnterApp}
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-[#9B2930] hover:bg-[#7F1F25] rounded-lg transition-colors cursor-pointer"
            >
              Open Live Demo <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>

        <section id="features" className="space-y-8">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Everything your business needs</h2>
            <p className="mt-2 text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Turn modules on or off anytime so your workspace stays clean and fast.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {[
              { icon: Receipt, title: 'Sales & POS billing', desc: 'Fast bills with Cash, eSewa, Khalti, Fonepay and Udhar support plus printable receipts.' },
              { icon: Boxes, title: 'Inventory & alerts', desc: 'Live cost and retail valuation, low-stock thresholds and quick count adjustments.' },
              { icon: CreditCard, title: 'Udhar & supplier ledger', desc: 'Know exactly who owes you and which supplier bills need payment.' },
              { icon: Users, title: 'Staff & attendance', desc: 'Manage employee roles, monthly salaries and daily present/half/absent logs.' },
              { icon: BarChart3, title: 'Reports & CSV export', desc: 'Profit, payment breakdown, top products and one-click CSV exports.' },
              { icon: Mic, title: 'Voice assistant', desc: 'Ask in English, नेपाली or हिन्दी to check live numbers or add customers with confirmation.' },
            ].map(feat => {
              const Icon = feat.icon;
              return (
                <div key={feat.title} className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-5 space-y-3">
                  <div className="w-9 h-9 rounded-lg bg-[#F3E9D6] dark:bg-[#342721] flex items-center justify-center text-[#9B2930]">
                    <Icon className="w-4.5 h-4.5" />
                  </div>
                  <h3 className="text-base font-semibold">{feat.title}</h3>
                  <p className="text-sm text-[#6B5A4C] dark:text-[#C4B2A0] leading-relaxed">{feat.desc}</p>
                </div>
              );
            })}
          </div>
        </section>

        <section id="industries" className="space-y-6">
          <div className="max-w-xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Built for 16 business types</h2>
            <p className="mt-2 text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Pick your industry preset and SmartPasal enables the right tools and categories immediately.</p>
          </div>
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {INDUSTRY_PRESETS.map(p => (
              <div key={p.id} className="bg-[#FFFBF0] dark:bg-[#281E1A] border border-[#E5D7BC] dark:border-[#3D2E28] rounded-xl p-3.5 sm:p-4 min-w-0">
                <div className="text-sm font-semibold">{p.label}</div>
                <div className="mt-1 text-xs text-[#807060] dark:text-[#B5A391]">{p.description}</div>
              </div>
            ))}
          </div>
        </section>

        <section id="how" className="grid grid-cols-1 md:grid-cols-3 gap-6 border-t border-[#E5D7BC] dark:border-[#3D2E28] pt-12">
          <div>
            <div className="text-xs font-mono text-[#9B2930] font-semibold">01</div>
            <h3 className="mt-1 text-base font-semibold">Choose your business type</h3>
            <p className="mt-1 text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Start with one of 16 presets tailored for Nepali shops, clinics, schools and teams.</p>
          </div>
          <div>
            <div className="text-xs font-mono text-[#9B2930] font-semibold">02</div>
            <h3 className="mt-1 text-base font-semibold">Add products &amp; customers</h3>
            <p className="mt-1 text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Record items with NPR pricing, units, suppliers and opening udhar balances.</p>
          </div>
          <div>
            <div className="text-xs font-mono text-[#9B2930] font-semibold">03</div>
            <h3 className="mt-1 text-base font-semibold">Bill, track &amp; ask by voice</h3>
            <p className="mt-1 text-sm text-[#6B5A4C] dark:text-[#C4B2A0]">Run daily sales, collect credit and review live profit reports in English or Nepali.</p>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#E5D7BC] dark:border-[#3D2E28] py-8 px-4 sm:px-6 pb-[calc(2rem+env(safe-area-inset-bottom))]">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#807060] dark:text-[#B5A391]">
          <span>© 2026 SmartPasal · Chabahil, Kathmandu, Nepal</span>
          <button type="button" onClick={onEnterApp} className="text-[#9B2930] font-semibold hover:underline cursor-pointer">
            Launch workspace
          </button>
        </div>
      </footer>
    </div>
  );
}
