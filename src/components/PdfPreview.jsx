import { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  ZoomOut,
  Loader2,
  Lock,
  AlertTriangle,
} from 'lucide-react';
import { loadPdfJsDocument } from '../utils/pdfEngine';

export default function PdfPreview({ source, password, maxHeightClass = 'max-h-[540px]' }) {
  const canvasRef = useRef(null);
  const [pdfDoc, setPdfDoc] = useState(null);
  const [pageNum, setPageNum] = useState(1);
  const [numPages, setNumPages] = useState(0);
  const [scale, setScale] = useState(1.1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [renderTaskKey, setRenderTaskKey] = useState(0);

  useEffect(() => {
    let active = true;
    let docInstance = null;

    async function load() {
      if (!source) {
        setPdfDoc(null);
        setNumPages(0);
        return;
      }
      setLoading(true);
      setError('');
      setNeedsPassword(false);
      try {
        const buffer = await source.arrayBuffer();
        docInstance = await loadPdfJsDocument(buffer, password);
        if (!active) {
          await docInstance.destroy();
          return;
        }
        setPdfDoc(docInstance);
        setNumPages(docInstance.numPages);
        setPageNum(1);
        setRenderTaskKey((k) => k + 1);
      } catch (err) {
        if (!active) return;
        if (err?.name === 'PasswordException') {
          setNeedsPassword(true);
        } else {
          setError(err?.message || 'Unable to render PDF preview.');
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      if (docInstance) docInstance.destroy().catch(() => {});
    };
  }, [source, password]);

  useEffect(() => {
    let cancelled = false;
    let renderTask = null;

    async function renderPage() {
      if (!pdfDoc || !canvasRef.current) return;
      try {
        const page = await pdfDoc.getPage(pageNum);
        const viewport = page.getViewport({ scale });
        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        const ratio = window.devicePixelRatio || 1;
        canvas.width = Math.floor(viewport.width * ratio);
        canvas.height = Math.floor(viewport.height * ratio);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, viewport.width, viewport.height);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
        if (!cancelled) page.cleanup();
      } catch (err) {
        if (err?.name !== 'RenderingCancelledException' && !cancelled) {
          setError('Preview rendering error.');
        }
      }
    }

    renderPage();
    return () => {
      cancelled = true;
      if (renderTask) renderTask.cancel();
    };
  }, [pdfDoc, pageNum, scale, renderTaskKey]);

  if (needsPassword) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-amber-200 bg-amber-50 p-10 text-center dark:border-amber-900/50 dark:bg-amber-950/30">
        <Lock className="mb-3 h-10 w-10 text-amber-600 dark:text-amber-400" />
        <h4 className="text-sm font-bold text-amber-900 dark:text-amber-200">
          Password-Protected PDF
        </h4>
        <p className="mt-1 max-w-sm text-xs text-amber-800/80 dark:text-amber-300/80">
          This PDF is encrypted and requires its password to preview. That confirms your password
          protection is active!
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-red-200 bg-red-50 p-8 text-center dark:border-red-900/50 dark:bg-red-950/30">
        <AlertTriangle className="mb-2 h-8 w-8 text-[#E53935]" />
        <p className="text-sm font-semibold text-red-700 dark:text-red-300">{error}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-100 dark:border-slate-800 dark:bg-slate-900">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={pageNum <= 1 || loading}
            onClick={() => setPageNum((p) => Math.max(1, p - 1))}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
            aria-label="Previous page"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <span className="min-w-[74px] text-center text-xs font-semibold text-slate-700 dark:text-slate-300">
            {numPages > 0 ? `${pageNum} / ${numPages}` : '—'}
          </span>
          <button
            type="button"
            disabled={pageNum >= numPages || loading}
            onClick={() => setPageNum((p) => Math.min(numPages, p + 1))}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer disabled:cursor-not-allowed"
            aria-label="Next page"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setScale((s) => Math.max(0.5, +(s - 0.15).toFixed(2)))}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Zoom out"
          >
            <ZoomOut className="h-4 w-4" />
          </button>
          <span className="w-12 text-center text-xs font-semibold text-slate-600 dark:text-slate-300">
            {Math.round(scale * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setScale((s) => Math.min(2.4, +(s + 0.15).toFixed(2)))}
            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Zoom in"
          >
            <ZoomIn className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Canvas Viewport */}
      <div className={`relative flex justify-center overflow-auto p-4 ${maxHeightClass}`}>
        {loading && (
          <div className="flex items-center gap-2 py-16 text-sm font-medium text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#E53935]" />
            Rendering preview...
          </div>
        )}
        <canvas
          ref={canvasRef}
          className={`rounded-md shadow-md ${loading ? 'hidden' : 'block'}`}
        />
      </div>
    </div>
  );
}
