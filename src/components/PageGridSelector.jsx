import { ArrowLeft, ArrowRight, RotateCw, Trash2, Check } from 'lucide-react';

export default function PageGridSelector({
  thumbnails = [],
  mode = 'select', // 'select' | 'delete' | 'rotate' | 'reorder'
  selectedIndices = [],
  onToggleSelect,
  rotations = {},
  onRotatePage,
  order = [],
  onMovePage,
}) {
  if (!thumbnails.length) return null;

  const items =
    mode === 'reorder'
      ? order.map((origIdx, pos) => ({
          thumb: thumbnails.find((t) => t.index === origIdx) || thumbnails[origIdx],
          origIdx,
          pos,
        }))
      : thumbnails.map((thumb, pos) => ({ thumb, origIdx: thumb.index, pos }));

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
      {items.map(({ thumb, origIdx, pos }) => {
        if (!thumb) return null;
        const isSelected = selectedIndices.includes(origIdx);
        const angle = rotations[origIdx] || 0;

        return (
          <div
            key={`${origIdx}-${pos}`}
            onClick={() => {
              if (mode === 'select' || mode === 'delete') onToggleSelect?.(origIdx);
            }}
            className={`group relative flex flex-col overflow-hidden rounded-xl border-2 bg-white transition-all dark:bg-slate-900 ${
              mode === 'select' || mode === 'delete' ? 'cursor-pointer' : ''
            } ${
              mode === 'delete' && isSelected
                ? 'border-[#E53935] ring-2 ring-red-500/20'
                : mode === 'select' && isSelected
                ? 'border-emerald-500 ring-2 ring-emerald-500/20'
                : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
            }`}
          >
            {/* Preview image */}
            <div className="relative flex aspect-[3/4] items-center justify-center overflow-hidden bg-slate-50 p-2 dark:bg-slate-950">
              <img
                src={thumb.dataUrl}
                alt={`Page ${thumb.pageNumber}`}
                className="max-h-full max-w-full rounded shadow-xs transition-transform duration-300"
                style={{
                  transform: `rotate(${angle}deg)`,
                  opacity: mode === 'delete' && isSelected ? 0.35 : 1,
                }}
              />

              {/* Badges */}
              {mode === 'delete' && isSelected && (
                <div className="absolute inset-0 flex items-center justify-center bg-red-500/15">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#E53935] text-white shadow">
                    <Trash2 className="h-4 w-4" />
                  </span>
                </div>
              )}

              {mode === 'select' && isSelected && (
                <div className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                  <Check className="h-3.5 w-3.5" />
                </div>
              )}

              {mode === 'rotate' && angle !== 0 && (
                <span className="absolute right-2 top-2 rounded-full bg-[#E53935] px-2 py-0.5 text-[10px] font-bold text-white shadow">
                  {angle}°
                </span>
              )}
            </div>

            {/* Footer controls */}
            <div className="flex items-center justify-between border-t border-slate-100 px-2.5 py-2 dark:border-slate-800">
              <span className="text-xs font-bold text-slate-700 dark:text-slate-300">
                {mode === 'reorder' ? `#${pos + 1} (p.${thumb.pageNumber})` : `Page ${thumb.pageNumber}`}
              </span>

              {mode === 'rotate' && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRotatePage?.(origIdx);
                  }}
                  className="inline-flex items-center gap-1 rounded-md bg-red-50 px-2 py-1 text-[11px] font-semibold text-[#E53935] hover:bg-red-100 dark:bg-red-950/50 dark:text-red-300 cursor-pointer"
                  title="Rotate 90° clockwise"
                >
                  <RotateCw className="h-3 w-3" /> 90°
                </button>
              )}

              {mode === 'reorder' && (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    disabled={pos === 0}
                    onClick={() => onMovePage?.(pos, pos - 1)}
                    className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
                    aria-label="Move page earlier"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={pos === items.length - 1}
                    onClick={() => onMovePage?.(pos, pos + 1)}
                    className="rounded p-1 text-slate-600 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
                    aria-label="Move page later"
                  >
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
