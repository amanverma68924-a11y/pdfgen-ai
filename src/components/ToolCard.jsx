import ToolIconBadge from './ToolIconBadge';

export default function ToolCard({ tool, onSelect, variant = 'tile' }) {
  const shortName = tool.shortName || tool.name;

  // Circular quick-action button matching the sleek dark Home 4x2 icon grid
  if (variant === 'circle') {
    return (
      <button
        type="button"
        onClick={() => onSelect(tool.id)}
        aria-label={tool.name}
        title={tool.description}
        className="group flex flex-col items-center gap-2 text-center transition-transform active:scale-95 focus:outline-none cursor-pointer"
      >
        <div className="flex h-16 w-16 items-center justify-center rounded-full border border-slate-200 bg-white shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[#E53935]/60 group-hover:shadow-md group-hover:shadow-red-500/15 sm:h-[70px] sm:w-[70px] dark:border-white/10 dark:bg-[#191922] dark:group-hover:border-[#E53935]/70 dark:group-hover:bg-[#22161A]">
          <ToolIconBadge tool={tool} size="md" />
        </div>
        <span className="line-clamp-2 max-w-[82px] text-[11.5px] font-semibold leading-tight text-slate-800 transition-colors group-hover:text-[#E53935] sm:text-xs dark:text-slate-100 dark:group-hover:text-red-400">
          {shortName}
        </span>
      </button>
    );
  }

  if (variant === 'plain') {
    return (
      <button
        type="button"
        onClick={() => onSelect(tool.id)}
        aria-label={tool.name}
        title={tool.description}
        className="group flex flex-col items-center justify-center gap-2 rounded-2xl px-2 py-3 text-center transition-all duration-150 hover:bg-red-50/70 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#E53935]/30 dark:hover:bg-white/5 cursor-pointer"
      >
        <ToolIconBadge tool={tool} size="lg" />
        <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-slate-800 transition-colors group-hover:text-[#E53935] sm:text-[13px] dark:text-slate-100 dark:group-hover:text-red-400">
          {shortName}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => onSelect(tool.id)}
      aria-label={tool.name}
      title={tool.description}
      className="group flex h-full flex-col items-center justify-center gap-2.5 rounded-2xl border border-slate-200 bg-white px-2.5 py-4 text-center shadow-xs transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E53935]/60 hover:shadow-md hover:shadow-red-500/10 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#E53935]/35 dark:border-white/10 dark:bg-[#171720] dark:hover:border-[#E53935]/70 dark:hover:bg-[#1F1519] cursor-pointer"
    >
      <ToolIconBadge tool={tool} size="md" />
      <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-slate-800 transition-colors group-hover:text-[#E53935] sm:text-[13px] dark:text-slate-100 dark:group-hover:text-red-400">
        {shortName}
      </span>
    </button>
  );
}
