export default function Logo({ compact = false, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group flex items-center gap-2.5 text-left focus:outline-none cursor-pointer"
      aria-label="PDFGEN AI Home"
    >
      <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E53935] text-white shadow-md shadow-red-500/25 transition-transform duration-200 group-hover:scale-105">
        <svg viewBox="0 0 32 32" className="h-6 w-6" fill="none" aria-hidden="true">
          <path
            d="M8 5a2 2 0 0 1 2-2h9l7 7v17a2 2 0 0 1-2 2H10a2 2 0 0 1-2-2V5z"
            fill="white"
            fillOpacity="0.95"
          />
          <path d="M19 3l7 7h-5a2 2 0 0 1-2-2V3z" fill="#FFCDD2" />
          <text
            x="17"
            y="22"
            textAnchor="middle"
            fontFamily="Inter, sans-serif"
            fontSize="7.2"
            fontWeight="800"
            fill="#E53935"
          >
            PDF
          </text>
        </svg>
      </div>
      {!compact && (
        <div className="leading-none">
          <span className="block font-[var(--font-display)] text-lg font-extrabold tracking-tight text-slate-900 dark:text-white">
            PDFGEN <span className="text-[#E53935]">AI</span>
          </span>
          <span className="mt-0.5 block text-[10px] font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Free Browser Toolkit
          </span>
        </div>
      )}
    </button>
  );
}
