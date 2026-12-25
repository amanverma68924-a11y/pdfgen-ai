import { useState } from 'react';
import { Menu, Moon, Sun, X, ShieldCheck } from 'lucide-react';
import Logo from './Logo';

const NAV_ITEMS = [
  { id: 'home', label: 'Home' },
  { id: 'tools', label: 'All Tools' },
  { id: 'about', label: 'About' },
  { id: 'contact', label: 'Contact' },
];

export default function Header({ currentView, onNavigate, theme, onToggleTheme }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleNav = (id) => {
    onNavigate(id);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-lg transition-colors dark:border-white/10 dark:bg-[#0B0B0F]/92">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Logo onClick={() => handleNav('home')} />

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const active =
              currentView === item.id ||
              (item.id === 'tools' && currentView.startsWith('tool:'));
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNav(item.id)}
                className={`rounded-xl px-3.5 py-2 text-sm font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-[#E53935] text-white shadow-sm shadow-red-500/25'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2">
          <div className="hidden items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[11px] font-semibold text-[#E53935] sm:flex dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
            <ShieldCheck className="h-3.5 w-3.5" />
            100% secure Processing in Your device
          </div>

          <button
            type="button"
            onClick={onToggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#E53935] hover:text-[#E53935] dark:border-white/15 dark:bg-[#191922] dark:text-slate-200 dark:hover:border-[#E53935] dark:hover:text-red-400 cursor-pointer"
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            title={theme === 'dark' ? 'Switch to Red & White' : 'Switch to Red & Black'}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 md:hidden dark:border-white/15 dark:bg-[#191922] dark:text-slate-200 cursor-pointer"
            aria-label="Toggle navigation menu"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden dark:border-white/10 dark:bg-[#0F0F15]">
          <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => {
              const active =
                currentView === item.id ||
                (item.id === 'tools' && currentView.startsWith('tool:'));
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`rounded-xl px-3.5 py-2.5 text-left text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#E53935] text-white'
                      : 'text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-[#E53935] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 shrink-0" />
                100% secure Processing in Your device
              </span>
            </div>
            <p className="px-3 pt-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Made by <span className="text-[#E53935]">Aman</span>
            </p>
          </nav>
        </div>
      )}
    </header>
  );
}
