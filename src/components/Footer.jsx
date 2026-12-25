import Logo from './Logo';
import { Shield, Lock, Zap } from 'lucide-react';

export default function Footer({ onNavigate }) {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white transition-colors dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <Logo onClick={() => onNavigate('home')} />
            <p className="mt-4 max-w-md text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              PDFGEN AI is a fast, free, and privacy-focused PDF toolkit. Create, convert,
              edit, organize, and inspect documents directly in your browser without uploading
              files to external servers.
            </p>
            <div className="mt-5 flex flex-wrap gap-3 text-xs font-medium text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900">
                <Shield className="h-3.5 w-3.5 text-[#E53935]" /> Zero Uploads
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900">
                <Lock className="h-3.5 w-3.5 text-[#E53935]" /> No Account Required
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-3 py-1 dark:bg-slate-900">
                <Zap className="h-3.5 w-3.5 text-[#E53935]" /> Open-Source Powered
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

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-200 pt-6 text-xs text-slate-500 sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>Copyright © 2026 PDFGEN AI. All rights reserved.</p>
          <p>Built with React, PDF.js, pdf-lib, jsPDF, Mammoth.js, SheetJS &amp; JSZip.</p>
        </div>
      </div>
    </footer>
  );
}
