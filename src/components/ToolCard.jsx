import ToolIconBadge from './ToolIconBadge';

export default function ToolCard({ tool, onSelect, variant = 'tile' }) {
  // Short clean display names for compact mobile/desktop tiles
  const shortName = tool.shortName || tool.name;

  if (variant === 'plain') {
    return (
      <button
        type="button"
        onClick={() => onSelect(tool.id)}
        aria-label={tool.name}
        title={tool.description}
        className="group flex flex-col items-center justify-center gap-2 rounded-2xl px-2 py-3 text-center transition-all duration-150 hover:bg-slate-50 active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#E53935]/30 dark:hover:bg-slate-800/70 cursor-pointer"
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
      className="group flex h-full flex-col items-center justify-center gap-2.5 rounded-2xl border border-slate-200/75 bg-white px-2.5 py-4 text-center shadow-[0_2px_10px_rgba(15,23,42,0.04)] transition-all duration-200 hover:-translate-y-0.5 hover:border-red-200 hover:shadow-[0_8px_20px_rgba(229,57,53,0.1)] active:scale-95 focus:outline-none focus:ring-2 focus:ring-[#E53935]/35 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-red-800/70 cursor-pointer"
    >
      <ToolIconBadge tool={tool} size="md" />
      <span className="line-clamp-2 text-[12px] font-semibold leading-tight text-slate-800 transition-colors group-hover:text-[#E53935] sm:text-[13px] dark:text-slate-100 dark:group-hover:text-red-400">
        {shortName}
      </span>
    </button>
  );
}
