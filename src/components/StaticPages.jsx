import { useState } from 'react';
import { ShieldCheck, Lock, Zap, Heart, Mail, CheckCircle2, ArrowLeft } from 'lucide-react';

export function StaticPage({ view, onBack }) {
  const [contactSent, setContactSent] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', message: '' });

  const Wrapper = ({ title, subtitle, children }) => (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8 animate-fade-in-up">
      <button
        type="button"
        onClick={onBack}
        className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 transition-colors hover:text-[#E53935] dark:text-slate-400 cursor-pointer"
      >
        <ArrowLeft className="h-4 w-4" /> Back to Home
      </button>
      <div className="rounded-3xl border border-slate-200 bg-white p-7 shadow-xs sm:p-10 dark:border-slate-800 dark:bg-slate-900">
        <h1 className="font-[var(--font-display)] text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-2 text-base text-slate-600 dark:text-slate-400">{subtitle}</p>
        )}
        <div className="mt-7 space-y-5 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {children}
        </div>
      </div>
    </div>
  );

  if (view === 'about') {
    return (
      <Wrapper
        title="About PDFGEN AI"
        subtitle="Fast, private, browser-based PDF tools built for everyone."
      >
        <p>
          PDFGEN AI is a complete, free PDF utility web application designed so you can create,
          convert, edit, organize, compress, and inspect PDF documents directly in your browser —
          on desktop, tablet, or mobile.
        </p>
        <div className="grid gap-4 pt-2 sm:grid-cols-3">
          {[
            {
              icon: ShieldCheck,
              title: 'Privacy First',
              text: 'All files stay on your device. Processing happens in browser memory via open-source libraries.',
            },
            {
              icon: Zap,
              title: 'Fast & Free',
              text: 'No subscriptions, no watermarks on your exports, no API keys, and no forced accounts.',
            },
            {
              icon: Lock,
              title: 'Open Technologies',
              text: 'Powered by PDF.js, pdf-lib, jsPDF, Mammoth.js, SheetJS, JSZip, and React.',
            },
          ].map((card) => (
            <div
              key={card.title}
              className="rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-950"
            >
              <card.icon className="h-5 w-5 text-[#E53935]" />
              <h3 className="mt-2.5 text-sm font-bold text-slate-900 dark:text-white">
                {card.title}
              </h3>
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{card.text}</p>
            </div>
          ))}
        </div>
        <p className="flex items-center gap-1.5 pt-2 text-xs text-slate-500">
          <Heart className="h-3.5 w-3.5 text-[#E53935]" /> Built as an open, honest PDF utility
          without fake AI claims or paywalls.
        </p>
      </Wrapper>
    );
  }

  if (view === 'privacy') {
    return (
      <Wrapper
        title="Privacy Policy"
        subtitle="Effective Date: December 2026 • Zero-upload architecture"
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          1. Local Browser Processing
        </h2>
        <p>
          PDFGEN AI processes every PDF, image, Word, Excel, PowerPoint, HTML, and text file
          locally inside your web browser using JavaScript. Your documents are never uploaded to
          our servers or third-party AI APIs.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          2. Local Storage &amp; History
        </h2>
        <p>
          We store only lightweight metadata in your browser&apos;s <code>localStorage</code>:
          your light/dark mode preference, recently used tool IDs, and recent processing log
          entries (tool name, output filename, size, and timestamp). File contents are never saved.
          You can clear your history at any time with one click.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          3. No Tracking or Selling of Data
        </h2>
        <p>
          We do not require accounts, collect payment details, or sell user data. Because this app
          runs as a static site, it can be deployed and audited anywhere with zero backend
          dependencies.
        </p>
      </Wrapper>
    );
  }

  if (view === 'terms') {
    return (
      <Wrapper
        title="Terms and Conditions"
        subtitle="Simple, transparent terms for using PDFGEN AI."
      >
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          1. Authorized Use Only
        </h2>
        <p>
          You are solely responsible for the documents you process with PDFGEN AI. Only use tools
          such as <strong>Unlock PDF</strong> on documents you own or have explicit legal
          authorization to access and modify.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          2. Client-Side Conversion Limitations
        </h2>
        <p>
          While PDFGEN AI works hard to preserve document quality, certain complex formats
          (legacy binary <code>.doc</code>/<code>.ppt</code>, complex Office macros, SmartArt,
          and vector-heavy PDFs re-encoded during encryption or compression) may simplify during
          browser-based processing. Always review your output preview before sharing.
        </p>
        <h2 className="text-base font-bold text-slate-900 dark:text-white">
          3. As-Is Software
        </h2>
        <p>
          PDFGEN AI is provided free of charge on an &ldquo;as-is&rdquo; basis without warranties
          of any kind. Keep backups of important original documents before editing.
        </p>
      </Wrapper>
    );
  }

  // Contact
  return (
    <Wrapper
      title="Contact Us"
      subtitle="Questions, bug reports, or feature ideas? Reach out anytime."
    >
      {contactSent ? (
        <div className="flex flex-col items-center rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center dark:border-emerald-900/50 dark:bg-emerald-950/30">
          <CheckCircle2 className="h-10 w-10 text-emerald-600 dark:text-emerald-400" />
          <h3 className="mt-3 text-base font-bold text-emerald-900 dark:text-emerald-200">
            Message Draft Ready
          </h3>
          <p className="mt-1 max-w-md text-xs text-emerald-800/80 dark:text-emerald-300/80">
            Because PDFGEN AI has no external backend server, no data was transmitted over the
            network. Thank you for trying the contact form!
          </p>
          <button
            type="button"
            onClick={() => {
              setContactSent(false);
              setForm({ name: '', email: '', message: '' });
            }}
            className="mt-4 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
          >
            Send Another Note
          </button>
        </div>
      ) : (
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setContactSent(true);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Your Name
              </label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Jane Doe"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E53935] dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Email Address
              </label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="jane@example.com"
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E53935] dark:border-slate-700 dark:bg-slate-950"
              />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Message
            </label>
            <textarea
              rows={4}
              required
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              placeholder="Tell us how we can improve PDFGEN AI..."
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#E53935] dark:border-slate-700 dark:bg-slate-950"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Mail className="h-3.5 w-3.5 text-[#E53935]" /> support@pdfgenai.local
            </span>
            <button
              type="submit"
              className="rounded-xl bg-[#E53935] px-6 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-500/25 transition-colors hover:bg-[#D32F2F] cursor-pointer"
            >
              Send Message
            </button>
          </div>
        </form>
      )}
    </Wrapper>
  );
}
