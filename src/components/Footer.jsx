import Logo from './Logo';
import { Shield, Lock, Zap } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white transition-colors dark:border-white/10 dark:bg-[#0D0D12]">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo onClick={() => onNavigate('home')} />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              PDFGEN AI is a fast, free, and privacy-focused PDF toolkit. Create, convert,
              edit, organize, and inspect documents directly in your browser without uploading
              files to external servers.
            </p>
            <div className="mt-5 flex flex-wrap gap-2.5 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-[#E53935] dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-400">
                <Shield className="h-3.5 w-3.5" /> 100% secure Processing in Your device
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 dark:bg-white/5">
                <Lock className="h-3.5 w-3.5 text-[#E53935]" /> No Account Required
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 dark:bg-white/5">
                <Zap className="h-3.5 w-3.5 text-[#E53935]" /> Made by Aman
              </span>
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Popular Tools</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              {[
                ['merge-pdf', 'Merge PDF'],
                ['split-pdf', 'Split PDF'],
                ['compress-pdf', 'Compress PDF'],
                ['image-to-pdf', 'Image to PDF'],
                ['pdf-to-images', 'PDF to Images'],
                ['word-to-pdf', 'Word to PDF'],
              ].map(([id, label]) => (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => onNavigate(`tool:${id}`)}
                    className="transition-colors hover:text-[#E53935] cursor-pointer"
                  >
                    {label}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Company &amp; Legal</h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="transition-colors hover:text-[#E53935] cursor-pointer"
                >
                  About PDFGEN AI
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('privacy')}
                  className="transition-colors hover:text-[#E53935] cursor-pointer"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('terms')}
                  className="transition-colors hover:text-[#E53935] cursor-pointer"
                >
                  Terms and Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="transition-colors hover:text-[#E53935] cursor-pointer"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row dark:border-white/10 dark:text-slate-400">
          <p>Copyright © 2026 PDFGEN AI. All rights reserved.</p>
          <p className="font-semibold text-slate-700 dark:text-slate-300">
            Made by <span className="text-[#E53935]">Aman</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
