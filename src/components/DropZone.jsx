import { useRef, useState } from 'react';
import { UploadCloud, X, FileText, Image as ImageIcon, AlertCircle, Trash2 } from 'lucide-react';
import { formatBytes, validateFiles } from '../utils/fileHelpers';

export default function DropZone({
  accept = 'application/pdf,.pdf',
  multiple = false,
  files = [],
  onFilesChange,
  title = 'Drag & drop your file here',
  subtitle = 'or click to browse from your device',
  compact = false,
  showList = true,
  hint,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState('');

  const handleIncoming = (fileList) => {
    setValidationError('');
    const { valid, rejected } = validateFiles(fileList, accept);

    if (rejected.length > 0) {
      const names = rejected.map((r) => `${r.file.name} (${r.reason})`).join(', ');
      setValidationError(`Skipped invalid file(s): ${names}`);
    }

    if (valid.length > 0) {
      if (multiple) {
        onFilesChange([...files, ...valid]);
      } else {
        onFilesChange([valid[0]]);
      }
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (e.dataTransfer?.files?.length) {
      handleIncoming(e.dataTransfer.files);
    }
  };

  const removeFile = (index) => {
    const next = files.filter((_, i) => i !== index);
    onFilesChange(next);
  };

  return (
    <div className="w-full">
      <div
        role="button"
        tabIndex={0}
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragEnter={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={(e) => {
          e.preventDefault();
          setDragging(false);
        }}
        onDrop={handleDrop}
        className={`group relative flex flex-col items-center justify-center rounded-2xl border-2 border-dashed text-center transition-all duration-200 cursor-pointer ${
          compact ? 'px-5 py-7' : 'px-6 py-11 sm:py-14'
        } ${
          dragging
            ? 'scale-[1.01] border-[#E53935] bg-red-50/80 shadow-lg shadow-red-500/10 dark:bg-red-950/30'
            : 'border-slate-300 bg-white hover:border-[#E53935]/70 hover:bg-red-50/30 dark:border-slate-700 dark:bg-slate-900/80 dark:hover:border-red-500/60 dark:hover:bg-slate-900'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          multiple={multiple}
          onChange={(e) => {
            if (e.target.files?.length) handleIncoming(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div
          className={`mb-3.5 flex items-center justify-center rounded-2xl transition-transform duration-200 group-hover:scale-110 ${
            compact ? 'h-12 w-12' : 'h-14 w-14'
          } ${
            dragging
              ? 'bg-[#E53935] text-white'
              : 'bg-red-50 text-[#E53935] dark:bg-red-950/50 dark:text-red-400'
          }`}
        >
          <UploadCloud className={compact ? 'h-6 w-6' : 'h-7 w-7'} />
        </div>

        <p className="text-base font-bold text-slate-900 dark:text-white">{title}</p>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>

        <span className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#E53935] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-red-500/25 transition-all group-hover:bg-[#D32F2F]">
          Select {multiple ? 'Files' : 'File'}
        </span>

        {hint && (
          <p className="mt-3 text-xs text-slate-400 dark:text-slate-500">{hint}</p>
        )}
      </div>

      {validationError && (
        <div
          role="alert"
          className="mt-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{validationError}</span>
        </div>
      )}

      {showList && files.length > 0 && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Selected ({files.length})
            </span>
            {files.length > 1 && (
              <button
                type="button"
                onClick={() => onFilesChange([])}
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 transition-colors hover:text-[#E53935] cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Clear all
              </button>
            )}
          </div>
          <ul className="max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-900">
            {files.map((file, idx) => {
              const isImg = file.type?.startsWith('image/');
              return (
                <li
                  key={`${file.name}-${file.size}-${idx}`}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-red-50 text-[#E53935] dark:bg-red-950/40 dark:text-red-400">
                      {isImg ? (
                        <ImageIcon className="h-4 w-4" />
                      ) : (
                        <FileText className="h-4 w-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-800 dark:text-slate-100">
                        {file.name}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {formatBytes(file.size)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFile(idx)}
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-[#E53935] dark:hover:bg-red-950/40 cursor-pointer"
                    aria-label={`Remove ${file.name}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
