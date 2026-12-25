import { History, Trash2, CheckCircle2, FileText } from 'lucide-react';
import { formatBytes } from '../utils/fileHelpers';

export default function HistoryPanel({ history = [], onClear, onOpenTool }) {
  if (!history.length) return null;

  return (
    <section className="mx-auto mt-14 max-w-7xl px-4 sm:px-6 lg:px-8">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-[#E53935] dark:bg-red-950/40 dark:text-red-400">
              <History className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Local Processing History
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Stored only in your browser — never uploaded anywhere.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-red-300 hover:bg-red-50 hover:text-[#E53935] dark:border-slate-700 dark:text-slate-300 dark:hover:bg-red-950/40 cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear History
          </button>
        </div>

        <ul className="divide-y divide-slate-100 dark:divide-slate-800">
          {history.slice(0, 8).map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() => onOpenTool?.(item.toolId)}
                    className="font-semibold text-slate-900 hover:text-[#E53935] dark:text-slate-100 cursor-pointer"
                  >
                    {item.toolName}
                  </button>
                  <p className="flex items-center gap-1.5 truncate text-xs text-slate-500 dark:text-slate-400">
                    <FileText className="h-3 w-3 shrink-0" />
                    <span className="truncate">{item.outputName}</span>
                    {item.outputSize ? `• ${formatBytes(item.outputSize)}` : ''}
                  </p>
                </div>
              </div>
              <span className="text-xs text-slate-400">
                {new Date(item.timestamp).toLocaleString([], {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
