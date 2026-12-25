import Icon from './Icon';
import { ArrowRight } from 'lucide-react';

export default function ToolCard({ tool, onSelect, badge }) {
  return (
    <button
      type="button"
      onClick={() => onSelect(tool.id)}
      aria-label={tool.name}
      className="group relative flex h-full flex-col rounded-2xl border border-slate-200/90 bg-white p-5 text-left shadow-xs transition-all duration-200 hover:-translate-y-1 hover:border-red-300 hover:shadow-lg hover:shadow-red-500/8 focus:outline-none focus:ring-2 focus:ring-[#E53935]/40 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-red-800/80 cursor-pointer"
    >
      <div className="flex items-start justify-between gap-2">
        <div
          className="flex h-11 w-11 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110"
          style={{
            backgroundColor: `${tool.color}15`,
            color: tool.color,
          }}
        >
          <Icon name={tool.icon} className="h-5 w-5" />
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
          {badge || tool.category}
        </span>
      </div>

      <h3 className="mt-4 text-[15px] font-bold text-slate-900 transition-colors group-hover:text-[#E53935] dark:text-white dark:group-hover:text-red-400">
        {tool.name}
      </h3>
      <p className="mt-1.5 flex-1 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
        {tool.description}
      </p>

      <div className="mt-4 flex items-center text-xs font-semibold text-[#E53935] opacity-80 transition-all group-hover:opacity-100">
        Open tool
        <ArrowRight className="ml-1 h-3.5 w-3.5 transition-transform group-hover:translate-x-1" />
      </div>
    </button>
  );
}
