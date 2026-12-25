import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Download,
  RotateCcw,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Info,
  Copy,
  Check,
  Shuffle,
  ArrowUpDown,
  RotateCw,
  ShieldAlert,
  FileText,
  Sparkles,
} from 'lucide-react';
import Icon from './Icon';
import DropZone from './DropZone';
import PdfPreview from './PdfPreview';
import PageGridSelector from './PageGridSelector';
import {
  formatBytes,
  downloadBlob,
  parsePageRanges,
  readFileAsText,
} from '../utils/fileHelpers';
import {
  addImagesToPdf,
  addPageNumbers,
  addTextToPdf,
  addWatermark,
  compressPdf,
  deletePdfPages,
  excelToPdf,
  extractPdfPages,
  htmlToPdf,
  imagesToPdf,
  mergePdfs,
  pdfToImages,
  pdfToText,
  pptxToPdf,
  protectPdf,
  readPdfMetadata,
  renderPdfThumbnails,
  reorderPdfPages,
  rotatePdf,
  splitPdf,
  textToPdf,
  unlockPdf,
  updatePdfMetadata,
  wordToPdf,
} from '../utils/pdfEngine';

const VISUAL_PAGE_TOOLS = new Set([
  'rotate-pdf',
  'delete-pdf-pages',
  'extract-pdf-pages',
  'reorder-pdf-pages',
  'rearrange-pdf-pages',
]);

export default function ToolWorkspace({ tool, initialFiles = [], onBack, onComplete }) {
  const [files, setFiles] = useState(initialFiles);
  const [overlayImage, setOverlayImage] = useState([]);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  // Thumbnail state for visual page tools
  const [thumbnails, setThumbnails] = useState([]);
  const [totalPages, setTotalPages] = useState(0);
  const [loadingThumbs, setLoadingThumbs] = useState(false);
  const [selectedPages, setSelectedPages] = useState([]);
  const [rotations, setRotations] = useState({});
  const [pageOrder, setPageOrder] = useState([]);

  // Tool options
  const [imgOptions, setImgOptions] = useState({
    pageSize: 'a4',
    orientation: 'auto',
    margin: 24,
    fitMode: 'contain',
  });
  const [pdfImgOptions, setPdfImgOptions] = useState({
    format: 'png',
    scale: 2.0,
    quality: 0.92,
  });
  const [splitOptions, setSplitOptions] = useState({
    mode: 'each',
    ranges: '1-2',
    everyN: 2,
  });
  const [compressLevel, setCompressLevel] = useState('balanced');
  const [extractRangeInput, setExtractRangeInput] = useState('');
  const [watermark, setWatermark] = useState({
    text: 'CONFIDENTIAL',
    fontSize: 48,
    opacity: 0.25,
    angle: -45,
    color: '#E53935',
    position: 'center',
  });
  const [pageNumOpt, setPageNumOpt] = useState({
    position: 'bottom-center',
    format: 'page-of-total',
    startNumber: 1,
    fontSize: 11,
    margin: 24,
    color: '#334155',
  });
  const [addTextOpt, setAddTextOpt] = useState({
    text: 'Approved by PDFGEN AI',
    pageMode: 'first',
    targetPage: 1,
    xPercent: 10,
    yPercent: 12,
    fontSize: 16,
    color: '#E53935',
    bold: true,
  });
  const [protectOpt, setProtectOpt] = useState({
    userPassword: '',
    ownerPassword: '',
    allowPrint: true,
    allowCopy: false,
    allowModify: false,
  });
  const [unlockPassword, setUnlockPassword] = useState('');
  const [unlockAuthorized, setUnlockAuthorized] = useState(false);

  const [textDocTitle, setTextDocTitle] = useState('');
  const [textDocBody, setTextDocBody] = useState(
    'Welcome to PDFGEN AI!\n\nType or paste your content here, or upload a .txt / .md file above to convert it into a crisp, printable PDF document.'
  );
  const [textDocOpt, setTextDocOpt] = useState({
    fontSize: 12,
    fontFamily: 'helvetica',
    pageSize: 'a4',
    lineHeight: 1.5,
  });

  const [excelOrientation, setExcelOrientation] = useState('landscape');

  const [htmlInput, setHtmlInput] = useState(
    `<div style="font-family: Arial, sans-serif;">
  <h1 style="color: #E53935; margin-bottom: 6px;">Invoice #2026-001</h1>
  <p style="color: #64748b; margin-top: 0;">Generated locally with PDFGEN AI</p>
  <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
  <table style="width: 100%; border-collapse: collapse;">
    <thead>
      <tr style="background: #f8fafc;">
        <th style="padding: 8px; border: 1px solid #cbd5e1;">Item</th>
        <th style="padding: 8px; border: 1px solid #cbd5e1;">Qty</th>
        <th style="padding: 8px; border: 1px solid #cbd5e1;">Price</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td style="padding: 8px; border: 1px solid #cbd5e1;">PDF Design Package</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1;">1</td>
        <td style="padding: 8px; border: 1px solid #cbd5e1;">Free</td>
      </tr>
    </tbody>
  </table>
</div>`
  );
  const [htmlPageSize, setHtmlPageSize] = useState('a4');

  const [overlayOpt, setOverlayOpt] = useState({
    pageMode: 'first',
    targetPage: 1,
    xPercent: 65,
    yPercent: 10,
    widthPercent: 25,
    opacity: 1,
  });

  const [metadata, setMetadata] = useState(null);
  const [metaDraft, setMetaDraft] = useState({
    title: '',
    author: '',
    subject: '',
    keywords: '',
    creator: '',
  });

  // Reset state when switching tools
  useEffect(() => {
    setFiles(initialFiles);
    setOverlayImage([]);
    setResult(null);
    setError('');
    setProgress(0);
    setThumbnails([]);
    setTotalPages(0);
    setSelectedPages([]);
    setRotations({});
    setPageOrder([]);
    setMetadata(null);
    setExtractRangeInput('');
  }, [tool.id]);

  // Load thumbnails for visual page tools
  useEffect(() => {
    let active = true;
    async function loadThumbs() {
      if (!VISUAL_PAGE_TOOLS.has(tool.id) || !files[0]) {
        setThumbnails([]);
        setTotalPages(0);
        return;
      }
      setLoadingThumbs(true);
      setError('');
      try {
        const { thumbs, totalPages: count } = await renderPdfThumbnails(files[0], {
          scale: 0.34,
          maxPages: 60,
        });
        if (!active) return;
        setThumbnails(thumbs);
        setTotalPages(count);
        setSelectedPages([]);
        setRotations({});
        setPageOrder(thumbs.map((t) => t.index));
      } catch (err) {
        if (!active) return;
        setError(
          err?.name === 'PasswordException'
            ? 'This PDF is password-protected. Please unlock it first using Unlock PDF.'
            : err?.message || 'Failed to read PDF pages.'
        );
      } finally {
        if (active) setLoadingThumbs(false);
      }
    }
    loadThumbs();
    return () => {
      active = false;
    };
  }, [tool.id, files]);

  // Auto-load metadata when file uploaded in Metadata Viewer
  useEffect(() => {
    let active = true;
    async function loadMeta() {
      if (tool.id !== 'pdf-metadata' || !files[0]) {
        setMetadata(null);
        return;
      }
      setError('');
      try {
        const info = await readPdfMetadata(files[0]);
        if (!active) return;
        setMetadata(info);
        setMetaDraft({
          title: info.title,
          author: info.author,
          subject: info.subject,
          keywords: info.keywords,
          creator: info.creator,
        });
      } catch (err) {
        if (active) setError(err?.message || 'Could not inspect PDF metadata.');
      }
    }
    loadMeta();
    return () => {
      active = false;
    };
  }, [tool.id, files]);

  // Load uploaded text or HTML directly into editor
  const handleFilesChange = async (nextFiles) => {
    setFiles(nextFiles);
    setResult(null);
    setError('');
    if (tool.id === 'text-to-pdf' && nextFiles[0]) {
      try {
        const txt = await readFileAsText(nextFiles[0]);
        setTextDocBody(txt);
        setTextDocTitle(nextFiles[0].name.replace(/\.[^.]+$/, ''));
      } catch (err) {
        setError(err.message);
      }
    } else if (tool.id === 'html-to-pdf' && nextFiles[0]) {
      try {
        const html = await readFileAsText(nextFiles[0]);
        setHtmlInput(html);
      } catch (err) {
        setError(err.message);
      }
    }
  };

  const resetAll = () => {
    setFiles([]);
    setOverlayImage([]);
    setResult(null);
    setError('');
    setProgress(0);
    setThumbnails([]);
    setSelectedPages([]);
    setRotations({});
    setPageOrder([]);
    setMetadata(null);
    setExtractRangeInput('');
  };

  const toggleSelectPage = (idx) => {
    setSelectedPages((prev) =>
      prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx].sort((a, b) => a - b)
    );
  };

  const rotateSinglePage = (idx) => {
    setRotations((prev) => ({
      ...prev,
      [idx]: ((prev[idx] || 0) + 90) % 360,
    }));
  };

  const rotateAllPages = (delta = 90) => {
    const next = {};
    thumbnails.forEach((t) => {
      next[t.index] = ((rotations[t.index] || 0) + delta) % 360;
    });
    setRotations(next);
  };

  const movePageOrder = (fromPos, toPos) => {
    setPageOrder((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromPos, 1);
      next.splice(toPos, 0, moved);
      return next;
    });
  };

  const runTool = async () => {
    setError('');
    setResult(null);
    setProgress(0);

    try {
      if (!tool.noFileRequired && !files.length) {
        throw new Error('Please upload a file first.');
      }

      setProcessing(true);
      let out = null;

      switch (tool.id) {
        case 'image-to-pdf':
          out = await imagesToPdf(files, imgOptions, setProgress);
          break;
        case 'pdf-to-images':
          out = await pdfToImages(files[0], pdfImgOptions, setProgress);
          break;
        case 'merge-pdf':
          out = await mergePdfs(files, setProgress);
          break;
        case 'split-pdf':
          out = await splitPdf(files[0], splitOptions, setProgress);
          break;
        case 'compress-pdf':
          out = await compressPdf(files[0], { level: compressLevel }, setProgress);
          break;
        case 'rotate-pdf': {
          const hasRotation = Object.values(rotations).some((a) => a % 360 !== 0);
          if (!hasRotation) {
            throw new Error('Please rotate at least one page before saving.');
          }
          out = await rotatePdf(files[0], rotations, setProgress);
          break;
        }
        case 'delete-pdf-pages':
          if (!selectedPages.length) {
            throw new Error('Click at least one page thumbnail to mark it for deletion.');
          }
          out = await deletePdfPages(files[0], selectedPages, setProgress);
          break;
        case 'extract-pdf-pages': {
          const indices = extractRangeInput.trim()
            ? parsePageRanges(extractRangeInput, totalPages)
            : selectedPages;
          out = await extractPdfPages(files[0], indices, setProgress);
          break;
        }
        case 'reorder-pdf-pages':
        case 'rearrange-pdf-pages':
          out = await reorderPdfPages(files[0], pageOrder, setProgress);
          break;
        case 'add-watermark':
          out = await addWatermark(files[0], watermark, setProgress);
          break;
        case 'add-page-numbers':
          out = await addPageNumbers(files[0], pageNumOpt, setProgress);
          break;
        case 'add-text-to-pdf':
          out = await addTextToPdf(files[0], addTextOpt, setProgress);
          break;
        case 'protect-pdf':
          out = await protectPdf(files[0], protectOpt, setProgress);
          break;
        case 'unlock-pdf':
          if (!unlockAuthorized) {
            throw new Error(
              'Please confirm that you own or are authorized to unlock this PDF document.'
            );
          }
          out = await unlockPdf(files[0], unlockPassword, setProgress);
          break;
        case 'pdf-to-text':
          out = await pdfToText(files[0], setProgress);
          break;
        case 'text-to-pdf':
          out = await textToPdf(textDocBody, { ...textDocOpt, title: textDocTitle }, setProgress);
          break;
        case 'word-to-pdf':
          out = await wordToPdf(files[0], setProgress);
          break;
        case 'excel-to-pdf':
          out = await excelToPdf(files[0], { orientation: excelOrientation }, setProgress);
          break;
        case 'pptx-to-pdf':
          out = await pptxToPdf(files[0], setProgress);
          break;
        case 'html-to-pdf':
          out = await htmlToPdf(
            htmlInput,
            { filename: files[0]?.name || 'html-document.html', pageSize: htmlPageSize },
            setProgress
          );
          break;
        case 'add-images-to-pdf':
          out = await addImagesToPdf(files[0], overlayImage[0], overlayOpt, setProgress);
          break;
        case 'pdf-metadata':
          out = await updatePdfMetadata(files[0], metaDraft, setProgress);
          break;
        case 'pdf-preview':
          out = {
            blob: files[0],
            filename: files[0].name,
            type: 'pdf',
          };
          setProgress(100);
          break;
        default:
          throw new Error('Unknown tool selected.');
      }

      setResult(out);
      onComplete?.({
        toolId: tool.id,
        toolName: tool.name,
        outputName: out.filename,
        outputSize: out.blob?.size || 0,
      });
    } catch (err) {
      setError(err?.message || 'An unexpected error occurred while processing your file.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCopyText = async () => {
    if (!result?.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const isVisual = VISUAL_PAGE_TOOLS.has(tool.id);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 animate-fade-in-up">
      {/* Top breadcrumb */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:border-red-300 hover:text-[#E53935] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" /> All Tools
        </button>

        {(files.length > 0 || result) && (
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold text-slate-600 transition-colors hover:border-red-300 hover:text-[#E53935] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" /> Reset / Start Over
          </button>
        )}
      </div>

      {/* Header card */}
      <div className="mb-6 rounded-3xl border border-slate-200 bg-white p-6 shadow-xs sm:p-8 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
          <div
            className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl"
            style={{ backgroundColor: `${tool.color}18`, color: tool.color }}
          >
            <Icon name={tool.icon} className="h-7 w-7" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-[var(--font-display)] text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                {tool.name}
              </h1>
              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                {tool.category}
              </span>
            </div>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{tool.description}</p>
          </div>
        </div>

        {tool.note && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs leading-relaxed text-blue-800 dark:border-blue-900/50 dark:bg-blue-950/30 dark:text-blue-200">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-blue-600 dark:text-blue-400" />
            <span>{tool.note}</span>
          </div>
        )}
      </div>

      {/* Main Workspace */}
      <div className="space-y-6">
        {/* Upload Area */}
        <DropZone
          accept={tool.accept}
          multiple={tool.multiple}
          files={files}
          onFilesChange={handleFilesChange}
          compact={tool.noFileRequired || files.length > 0}
          title={
            tool.noFileRequired
              ? `Optional: upload a ${tool.id === 'html-to-pdf' ? '.html' : '.txt/.md'} file`
              : `Drop your ${tool.multiple ? 'files' : 'file'} here`
          }
          subtitle={
            tool.multiple
              ? 'Drag & drop multiple files, or click to select from your device'
              : 'Processed 100% locally in your browser — never uploaded'
          }
          hint={`Accepted formats: ${tool.accept
            .split(',')
            .filter((t) => t.startsWith('.'))
            .join(', ')
            .toUpperCase()}`}
        />

        {/* Visual Page Grid for Rotate / Delete / Extract / Reorder / Rearrange */}
        {isVisual && files[0] && (
          <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {tool.id === 'rotate-pdf' && 'Click Rotate on individual pages or rotate all'}
                  {tool.id === 'delete-pdf-pages' && 'Click pages you want to remove'}
                  {tool.id === 'extract-pdf-pages' && 'Click pages to extract (or enter range below)'}
                  {(tool.id === 'reorder-pdf-pages' || tool.id === 'rearrange-pdf-pages') &&
                    'Use arrow buttons to rearrange page order'}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {loadingThumbs
                    ? 'Generating page thumbnails...'
                    : `${totalPages} total page(s) loaded${
                        tool.id === 'delete-pdf-pages' || tool.id === 'extract-pdf-pages'
                          ? ` • ${selectedPages.length} selected`
                          : ''
                      }`}
                </p>
              </div>

              {tool.id === 'rotate-pdf' && thumbnails.length > 0 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => rotateAllPages(90)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-semibold text-[#E53935] hover:bg-red-100 dark:bg-red-950/50 cursor-pointer"
                  >
                    <RotateCw className="h-3.5 w-3.5" /> Rotate All +90°
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotations({})}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                  >
                    Reset Angles
                  </button>
                </div>
              )}

              {(tool.id === 'reorder-pdf-pages' || tool.id === 'rearrange-pdf-pages') &&
                thumbnails.length > 0 && (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setPageOrder((prev) => [...prev].reverse())}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <ArrowUpDown className="h-3.5 w-3.5" /> Reverse Order
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPageOrder((prev) => [...prev].sort(() => Math.random() - 0.5))
                      }
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                    >
                      <Shuffle className="h-3.5 w-3.5" /> Shuffle
                    </button>
                    <button
                      type="button"
                      onClick={() => setPageOrder(thumbnails.map((t) => t.index))}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      Original Order
                    </button>
                  </div>
                )}
            </div>

            {tool.id === 'extract-pdf-pages' && (
              <div className="mb-4">
                <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Optional: Enter page range (overrides clicks)
                </label>
                <input
                  type="text"
                  value={extractRangeInput}
                  onChange={(e) => setExtractRangeInput(e.target.value)}
                  placeholder="e.g. 1-3, 5, 7"
                  className="w-full max-w-xs rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-[#E53935] dark:border-slate-700 dark:bg-slate-950"
                />
              </div>
            )}

            {loadingThumbs ? (
              <div className="flex items-center justify-center gap-2 py-12 text-sm text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-[#E53935]" />
                Loading page thumbnails...
              </div>
            ) : (
              <PageGridSelector
                thumbnails={thumbnails}
                mode={
                  tool.id === 'rotate-pdf'
                    ? 'rotate'
                    : tool.id === 'delete-pdf-pages'
                    ? 'delete'
                    : tool.id === 'extract-pdf-pages'
                    ? 'select'
                    : 'reorder'
                }
                selectedIndices={selectedPages}
                onToggleSelect={toggleSelectPage}
                rotations={rotations}
                onRotatePage={rotateSinglePage}
                order={pageOrder}
                onMovePage={movePageOrder}
              />
            )}
          </div>
        )}

        {/* Tool-specific Settings Panel */}
        <ToolOptionsPanel
          toolId={tool.id}
          files={files}
          overlayImage={overlayImage}
          setOverlayImage={setOverlayImage}
          overlayOpt={overlayOpt}
          setOverlayOpt={setOverlayOpt}
          imgOptions={imgOptions}
          setImgOptions={setImgOptions}
          pdfImgOptions={pdfImgOptions}
          setPdfImgOptions={setPdfImgOptions}
          splitOptions={splitOptions}
          setSplitOptions={setSplitOptions}
          compressLevel={compressLevel}
          setCompressLevel={setCompressLevel}
          watermark={watermark}
          setWatermark={setWatermark}
          pageNumOpt={pageNumOpt}
          setPageNumOpt={setPageNumOpt}
          addTextOpt={addTextOpt}
          setAddTextOpt={setAddTextOpt}
          protectOpt={protectOpt}
          setProtectOpt={setProtectOpt}
          unlockPassword={unlockPassword}
          setUnlockPassword={setUnlockPassword}
          unlockAuthorized={unlockAuthorized}
          setUnlockAuthorized={setUnlockAuthorized}
          textDocTitle={textDocTitle}
          setTextDocTitle={setTextDocTitle}
          textDocBody={textDocBody}
          setTextDocBody={setTextDocBody}
          textDocOpt={textDocOpt}
          setTextDocOpt={setTextDocOpt}
          excelOrientation={excelOrientation}
          setExcelOrientation={setExcelOrientation}
          htmlInput={htmlInput}
          setHtmlInput={setHtmlInput}
          htmlPageSize={htmlPageSize}
          setHtmlPageSize={setHtmlPageSize}
          metadata={metadata}
          metaDraft={metaDraft}
          setMetaDraft={setMetaDraft}
        />

        {/* Direct Preview for PDF Preview tool */}
        {tool.id === 'pdf-preview' && files[0] && !result && (
          <div className="space-y-3">
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">Live PDF Preview</h2>
            <PdfPreview source={files[0]} />
          </div>
        )}

        {/* Error Alert */}
        {error && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
          >
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div>
              <p className="font-bold">Could not complete action</p>
              <p className="mt-0.5 text-xs">{error}</p>
            </div>
          </div>
        )}

        {/* Action Button & Progress */}
        {tool.id !== 'pdf-preview' && (
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                {processing
                  ? `Processing locally in your browser... ${progress}%`
                  : 'Ready to process locally. Zero external uploads.'}
              </div>
              <button
                type="button"
                disabled={processing || (!tool.noFileRequired && !files.length)}
                onClick={runTool}
                className="inline-flex min-w-[180px] items-center justify-center gap-2 rounded-xl bg-[#E53935] px-6 py-3 text-sm font-bold text-white shadow-md shadow-red-500/25 transition-all hover:bg-[#D32F2F] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" /> Processing...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    {tool.id === 'pdf-metadata' ? 'Save Updated Metadata' : `Run ${tool.name}`}
                  </>
                )}
              </button>
            </div>

            {processing && (
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-[#E53935] transition-all duration-300"
                  style={{ width: `${Math.max(progress, 8)}%` }}
                />
              </div>
            )}
          </div>
        )}

        {/* Result Card */}
        {result && (
          <div className="rounded-3xl border border-emerald-200 bg-white p-6 shadow-sm sm:p-7 dark:border-emerald-900/50 dark:bg-slate-900 animate-fade-in-up">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <CheckCircle2 className="h-6 w-6" />
                </div>
                <div>
                  <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                    Ready to Download!
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    {result.filename} • {formatBytes(result.blob.size)}
                    {result.pageCount ? ` • ${result.pageCount} page(s)` : ''}
                    {result.splitCount ? ` • ${result.splitCount} PDFs in ZIP` : ''}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {result.type === 'text' && (
                  <button
                    type="button"
                    onClick={handleCopyText}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                    {copied ? 'Copied!' : 'Copy Text'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => downloadBlob(result.blob, result.filename)}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#E53935] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-red-500/25 transition-colors hover:bg-[#D32F2F] cursor-pointer"
                >
                  <Download className="h-4 w-4" /> Download File
                </button>
              </div>
            </div>

            {/* Compression stats */}
            {tool.id === 'compress-pdf' && result.originalSize && (
              <div className="mt-5 grid grid-cols-3 gap-3 rounded-2xl bg-slate-50 p-4 text-center dark:bg-slate-950">
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Original</p>
                  <p className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">
                    {formatBytes(result.originalSize)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Compressed</p>
                  <p className="mt-0.5 text-sm font-extrabold text-emerald-600 dark:text-emerald-400">
                    {formatBytes(result.newSize)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-500">Difference</p>
                  <p
                    className={`mt-0.5 text-sm font-extrabold ${
                      result.savedPercent > 0 ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {result.savedPercent > 0
                      ? `-${result.savedPercent}% smaller`
                      : `Already optimal`}
                  </p>
                </div>
              </div>
            )}

            {/* Preview area */}
            {result.type === 'pdf' && (
              <div className="mt-5">
                <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Preview Before Downloading
                </p>
                <PdfPreview source={result.blob} />
              </div>
            )}

            {result.type === 'text' && (
              <div className="mt-5">
                <textarea
                  readOnly
                  value={result.text}
                  rows={12}
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
                />
              </div>
            )}

            {result.type === 'images' && result.images?.length > 0 && (
              <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {result.images.slice(0, 12).map((img) => (
                  <div
                    key={img.name}
                    className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-950"
                  >
                    <img
                      src={img.previewUrl}
                      alt={img.name}
                      className="aspect-[3/4] w-full object-contain p-1.5"
                    />
                    <div className="flex items-center justify-between border-t border-slate-200 px-2.5 py-1.5 dark:border-slate-800">
                      <span className="text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        Page {img.pageNumber}
                      </span>
                      <button
                        type="button"
                        onClick={() => downloadBlob(img.blob, img.name)}
                        className="text-[11px] font-bold text-[#E53935] hover:underline cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Standalone download button for pdf-preview */}
        {tool.id === 'pdf-preview' && files[0] && (
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => downloadBlob(files[0], files[0].name)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#E53935] px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-red-500/25 hover:bg-[#D32F2F] cursor-pointer"
            >
              <Download className="h-4 w-4" /> Download {files[0].name}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function Label({ children }) {
  return (
    <label className="mb-1.5 block text-xs font-semibold text-slate-700 dark:text-slate-300">
      {children}
    </label>
  );
}

const inputCls =
  'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition-colors focus:border-[#E53935] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100';

function ToolOptionsPanel(props) {
  const { toolId } = props;

  const Card = ({ title, children }) => (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900">
      <h2 className="mb-4 text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
        {title}
      </h2>
      {children}
    </div>
  );

  if (toolId === 'image-to-pdf') {
    const { imgOptions, setImgOptions } = props;
    return (
      <Card title="Page Layout Options">
        <div className="grid gap-4 sm:grid-cols-4">
          <div>
            <Label>Page Size</Label>
            <select
              className={inputCls}
              value={imgOptions.pageSize}
              onChange={(e) => setImgOptions({ ...imgOptions, pageSize: e.target.value })}
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
              <option value="legal">Legal</option>
              <option value="fit">Fit to Image</option>
            </select>
          </div>
          <div>
            <Label>Orientation</Label>
            <select
              className={inputCls}
              value={imgOptions.orientation}
              onChange={(e) => setImgOptions({ ...imgOptions, orientation: e.target.value })}
            >
              <option value="auto">Auto (match image)</option>
              <option value="portrait">Portrait</option>
              <option value="landscape">Landscape</option>
            </select>
          </div>
          <div>
            <Label>Fit Mode</Label>
            <select
              className={inputCls}
              value={imgOptions.fitMode}
              onChange={(e) => setImgOptions({ ...imgOptions, fitMode: e.target.value })}
            >
              <option value="contain">Contain (no crop)</option>
              <option value="stretch">Fill page</option>
            </select>
          </div>
          <div>
            <Label>Margin (pt): {imgOptions.margin}</Label>
            <input
              type="range"
              min="0"
              max="64"
              value={imgOptions.margin}
              onChange={(e) => setImgOptions({ ...imgOptions, margin: Number(e.target.value) })}
              className="mt-2 w-full accent-[#E53935]"
            />
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'pdf-to-images') {
    const { pdfImgOptions, setPdfImgOptions } = props;
    return (
      <Card title="Export Image Settings">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label>Image Format</Label>
            <select
              className={inputCls}
              value={pdfImgOptions.format}
              onChange={(e) => setPdfImgOptions({ ...pdfImgOptions, format: e.target.value })}
            >
              <option value="png">PNG (lossless)</option>
              <option value="jpg">JPG (smaller files)</option>
            </select>
          </div>
          <div>
            <Label>Resolution Scale</Label>
            <select
              className={inputCls}
              value={pdfImgOptions.scale}
              onChange={(e) => setPdfImgOptions({ ...pdfImgOptions, scale: Number(e.target.value) })}
            >
              <option value={1.5}>Standard (1.5×)</option>
              <option value={2.0}>High (2×)</option>
              <option value={2.5}>Ultra (2.5×)</option>
            </select>
          </div>
          <div>
            <Label>JPG Quality: {Math.round(pdfImgOptions.quality * 100)}%</Label>
            <input
              type="range"
              min="0.5"
              max="1"
              step="0.05"
              value={pdfImgOptions.quality}
              onChange={(e) =>
                setPdfImgOptions({ ...pdfImgOptions, quality: Number(e.target.value) })
              }
              className="mt-2 w-full accent-[#E53935]"
            />
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'split-pdf') {
    const { splitOptions, setSplitOptions } = props;
    return (
      <Card title="Split Mode">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>How to split</Label>
            <select
              className={inputCls}
              value={splitOptions.mode}
              onChange={(e) => setSplitOptions({ ...splitOptions, mode: e.target.value })}
            >
              <option value="each">Extract every page as separate PDF (ZIP)</option>
              <option value="every">Split every N pages (ZIP)</option>
              <option value="ranges">Split by custom ranges</option>
            </select>
          </div>
          {splitOptions.mode === 'every' && (
            <div>
              <Label>Pages per file</Label>
              <input
                type="number"
                min="1"
                className={inputCls}
                value={splitOptions.everyN}
                onChange={(e) =>
                  setSplitOptions({ ...splitOptions, everyN: Math.max(1, Number(e.target.value)) })
                }
              />
            </div>
          )}
          {splitOptions.mode === 'ranges' && (
            <div>
              <Label>Ranges (comma separated)</Label>
              <input
                type="text"
                placeholder="e.g. 1-2, 3-5, 6"
                className={inputCls}
                value={splitOptions.ranges}
                onChange={(e) => setSplitOptions({ ...splitOptions, ranges: e.target.value })}
              />
            </div>
          )}
        </div>
      </Card>
    );
  }

  if (toolId === 'compress-pdf') {
    const { compressLevel, setCompressLevel } = props;
    return (
      <Card title="Compression Strength">
        <div className="grid gap-3 sm:grid-cols-3">
          {[
            ['extreme', 'Maximum Compression', 'Lowest file size (~1.0× DPI, 42% JPEG)'],
            ['balanced', 'Balanced (Recommended)', 'Great clarity & savings (~1.35× DPI, 62%)'],
            ['light', 'Light Compression', 'High clarity (~1.7× DPI, 80% JPEG)'],
          ].map(([id, title, desc]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCompressLevel(id)}
              className={`rounded-2xl border-2 p-4 text-left transition-all cursor-pointer ${
                compressLevel === id
                  ? 'border-[#E53935] bg-red-50/70 dark:bg-red-950/30'
                  : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
              }`}
            >
              <p className="text-sm font-bold text-slate-900 dark:text-white">{title}</p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{desc}</p>
            </button>
          ))}
        </div>
      </Card>
    );
  }

  if (toolId === 'add-watermark') {
    const { watermark, setWatermark } = props;
    return (
      <Card title="Watermark Style">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <Label>Watermark Text</Label>
            <input
              type="text"
              className={inputCls}
              value={watermark.text}
              onChange={(e) => setWatermark({ ...watermark, text: e.target.value })}
            />
          </div>
          <div>
            <Label>Placement</Label>
            <select
              className={inputCls}
              value={watermark.position}
              onChange={(e) => setWatermark({ ...watermark, position: e.target.value })}
            >
              <option value="center">Center Diagonal</option>
              <option value="tile">Tiled Pattern</option>
              <option value="top">Top Header</option>
              <option value="bottom">Bottom Footer</option>
            </select>
          </div>
          <div>
            <Label>Font Size: {watermark.fontSize}pt</Label>
            <input
              type="range"
              min="16"
              max="96"
              value={watermark.fontSize}
              onChange={(e) => setWatermark({ ...watermark, fontSize: Number(e.target.value) })}
              className="mt-2 w-full accent-[#E53935]"
            />
          </div>
          <div>
            <Label>Opacity: {Math.round(watermark.opacity * 100)}%</Label>
            <input
              type="range"
              min="0.08"
              max="0.9"
              step="0.02"
              value={watermark.opacity}
              onChange={(e) => setWatermark({ ...watermark, opacity: Number(e.target.value) })}
              className="mt-2 w-full accent-[#E53935]"
            />
          </div>
          <div>
            <Label>Color</Label>
            <input
              type="color"
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1 dark:border-slate-700"
              value={watermark.color}
              onChange={(e) => setWatermark({ ...watermark, color: e.target.value })}
            />
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'add-page-numbers') {
    const { pageNumOpt, setPageNumOpt } = props;
    return (
      <Card title="Page Numbering Options">
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <Label>Position</Label>
            <select
              className={inputCls}
              value={pageNumOpt.position}
              onChange={(e) => setPageNumOpt({ ...pageNumOpt, position: e.target.value })}
            >
              <option value="bottom-center">Bottom Center</option>
              <option value="bottom-right">Bottom Right</option>
              <option value="bottom-left">Bottom Left</option>
              <option value="top-center">Top Center</option>
              <option value="top-right">Top Right</option>
              <option value="top-left">Top Left</option>
            </select>
          </div>
          <div>
            <Label>Format</Label>
            <select
              className={inputCls}
              value={pageNumOpt.format}
              onChange={(e) => setPageNumOpt({ ...pageNumOpt, format: e.target.value })}
            >
              <option value="page-of-total">Page 1 of N</option>
              <option value="slash">1 / N</option>
              <option value="dash">- 1 -</option>
              <option value="simple">1</option>
            </select>
          </div>
          <div>
            <Label>Start Number</Label>
            <input
              type="number"
              min="1"
              className={inputCls}
              value={pageNumOpt.startNumber}
              onChange={(e) =>
                setPageNumOpt({ ...pageNumOpt, startNumber: Math.max(1, Number(e.target.value)) })
              }
            />
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'add-text-to-pdf') {
    const { addTextOpt, setAddTextOpt } = props;
    return (
      <Card title="Text Annotation Details">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="sm:col-span-3">
            <Label>Text to Insert</Label>
            <textarea
              rows={2}
              className={inputCls}
              value={addTextOpt.text}
              onChange={(e) => setAddTextOpt({ ...addTextOpt, text: e.target.value })}
            />
          </div>
          <div>
            <Label>Apply To</Label>
            <select
              className={inputCls}
              value={addTextOpt.pageMode}
              onChange={(e) => setAddTextOpt({ ...addTextOpt, pageMode: e.target.value })}
            >
              <option value="first">Specific Page</option>
              <option value="all">All Pages</option>
            </select>
          </div>
          {addTextOpt.pageMode === 'first' && (
            <div>
              <Label>Page Number</Label>
              <input
                type="number"
                min="1"
                className={inputCls}
                value={addTextOpt.targetPage}
                onChange={(e) =>
                  setAddTextOpt({ ...addTextOpt, targetPage: Math.max(1, Number(e.target.value)) })
                }
              />
            </div>
          )}
          <div>
            <Label>Color</Label>
            <input
              type="color"
              className="h-10 w-full cursor-pointer rounded-xl border border-slate-300 bg-white p-1 dark:border-slate-700"
              value={addTextOpt.color}
              onChange={(e) => setAddTextOpt({ ...addTextOpt, color: e.target.value })}
            />
          </div>
          <div>
            <Label>Horizontal Position (X): {addTextOpt.xPercent}%</Label>
            <input
              type="range"
              min="2"
              max="85"
              value={addTextOpt.xPercent}
              onChange={(e) => setAddTextOpt({ ...addTextOpt, xPercent: Number(e.target.value) })}
              className="mt-2 w-full accent-[#E53935]"
            />
          </div>
          <div>
            <Label>Vertical Position (Y from top): {addTextOpt.yPercent}%</Label>
            <input
              type="range"
              min="2"
              max="92"
              value={addTextOpt.yPercent}
              onChange={(e) => setAddTextOpt({ ...addTextOpt, yPercent: Number(e.target.value) })}
              className="mt-2 w-full accent-[#E53935]"
            />
          </div>
          <div>
            <Label>Font Size: {addTextOpt.fontSize}pt</Label>
            <input
              type="range"
              min="8"
              max="48"
              value={addTextOpt.fontSize}
              onChange={(e) => setAddTextOpt({ ...addTextOpt, fontSize: Number(e.target.value) })}
              className="mt-2 w-full accent-[#E53935]"
            />
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'protect-pdf') {
    const { protectOpt, setProtectOpt } = props;
    return (
      <Card title="Password & Permissions">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label>Open Password (Required)</Label>
            <input
              type="password"
              placeholder="Enter strong password"
              className={inputCls}
              value={protectOpt.userPassword}
              onChange={(e) => setProtectOpt({ ...protectOpt, userPassword: e.target.value })}
            />
          </div>
          <div>
            <Label>Owner Password (Optional)</Label>
            <input
              type="password"
              placeholder="Defaults to user password"
              className={inputCls}
              value={protectOpt.ownerPassword}
              onChange={(e) => setProtectOpt({ ...protectOpt, ownerPassword: e.target.value })}
            />
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-5 text-xs font-medium text-slate-700 dark:text-slate-300">
          {[
            ['allowPrint', 'Allow printing'],
            ['allowCopy', 'Allow copying text'],
            ['allowModify', 'Allow modifying'],
          ].map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={protectOpt[key]}
                onChange={(e) => setProtectOpt({ ...protectOpt, [key]: e.target.checked })}
                className="h-4 w-4 rounded accent-[#E53935]"
              />
              {label}
            </label>
          ))}
        </div>
      </Card>
    );
  }

  if (toolId === 'unlock-pdf') {
    const { unlockPassword, setUnlockPassword, unlockAuthorized, setUnlockAuthorized } = props;
    return (
      <Card title="Authorized PDF Unlock">
        <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Only unlock documents that you own or have explicit authorization to access. The valid
            current password is required.
          </span>
        </div>
        <div className="max-w-md space-y-3">
          <div>
            <Label>Current PDF Password</Label>
            <input
              type="password"
              placeholder="Enter authorized password"
              className={inputCls}
              value={unlockPassword}
              onChange={(e) => setUnlockPassword(e.target.value)}
            />
          </div>
          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={unlockAuthorized}
              onChange={(e) => setUnlockAuthorized(e.target.checked)}
              className="h-4 w-4 rounded accent-[#E53935]"
            />
            I confirm I am authorized to unlock this document.
          </label>
        </div>
      </Card>
    );
  }

  if (toolId === 'text-to-pdf') {
    const { textDocTitle, setTextDocTitle, textDocBody, setTextDocBody, textDocOpt, setTextDocOpt } =
      props;
    return (
      <Card title="Document Editor">
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="sm:col-span-2">
              <Label>Document Title (Optional)</Label>
              <input
                type="text"
                placeholder="e.g. Meeting Notes"
                className={inputCls}
                value={textDocTitle}
                onChange={(e) => setTextDocTitle(e.target.value)}
              />
            </div>
            <div>
              <Label>Font</Label>
              <select
                className={inputCls}
                value={textDocOpt.fontFamily}
                onChange={(e) => setTextDocOpt({ ...textDocOpt, fontFamily: e.target.value })}
              >
                <option value="helvetica">Helvetica (Sans)</option>
                <option value="times">Times (Serif)</option>
                <option value="courier">Courier (Mono)</option>
              </select>
            </div>
            <div>
              <Label>Font Size: {textDocOpt.fontSize}pt</Label>
              <input
                type="number"
                min="8"
                max="28"
                className={inputCls}
                value={textDocOpt.fontSize}
                onChange={(e) =>
                  setTextDocOpt({ ...textDocOpt, fontSize: Math.max(8, Number(e.target.value)) })
                }
              />
            </div>
          </div>
          <div>
            <Label>Content</Label>
            <textarea
              rows={9}
              className={`${inputCls} font-mono text-xs leading-relaxed`}
              value={textDocBody}
              onChange={(e) => setTextDocBody(e.target.value)}
            />
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'excel-to-pdf') {
    const { excelOrientation, setExcelOrientation } = props;
    return (
      <Card title="Spreadsheet Layout">
        <div className="max-w-xs">
          <Label>Page Orientation</Label>
          <select
            className={inputCls}
            value={excelOrientation}
            onChange={(e) => setExcelOrientation(e.target.value)}
          >
            <option value="landscape">Landscape (Recommended for wide tables)</option>
            <option value="portrait">Portrait</option>
          </select>
        </div>
      </Card>
    );
  }

  if (toolId === 'html-to-pdf') {
    const { htmlInput, setHtmlInput, htmlPageSize, setHtmlPageSize } = props;
    return (
      <Card title="HTML Markup">
        <div className="space-y-4">
          <div className="max-w-xs">
            <Label>Output Page Size</Label>
            <select
              className={inputCls}
              value={htmlPageSize}
              onChange={(e) => setHtmlPageSize(e.target.value)}
            >
              <option value="a4">A4</option>
              <option value="letter">US Letter</option>
            </select>
          </div>
          <div>
            <Label>HTML / Inline CSS</Label>
            <textarea
              rows={9}
              className={`${inputCls} font-mono text-xs`}
              value={htmlInput}
              onChange={(e) => setHtmlInput(e.target.value)}
            />
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'add-images-to-pdf') {
    const { overlayImage, setOverlayImage, overlayOpt, setOverlayOpt } = props;
    return (
      <Card title="Image Overlay Settings">
        <div className="grid gap-5 lg:grid-cols-2">
          <div>
            <Label>1. Choose image (logo, signature, photo)</Label>
            <DropZone
              accept="image/png,image/jpeg,image/webp,.png,.jpg,.jpeg,.webp"
              multiple={false}
              compact
              files={overlayImage}
              onFilesChange={setOverlayImage}
              title="Drop image to overlay"
              subtitle="PNG (transparent), JPG, or WebP"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Apply To</Label>
              <select
                className={inputCls}
                value={overlayOpt.pageMode}
                onChange={(e) => setOverlayOpt({ ...overlayOpt, pageMode: e.target.value })}
              >
                <option value="first">Specific Page</option>
                <option value="all">All Pages</option>
              </select>
            </div>
            {overlayOpt.pageMode === 'first' && (
              <div>
                <Label>Page #</Label>
                <input
                  type="number"
                  min="1"
                  className={inputCls}
                  value={overlayOpt.targetPage}
                  onChange={(e) =>
                    setOverlayOpt({
                      ...overlayOpt,
                      targetPage: Math.max(1, Number(e.target.value)),
                    })
                  }
                />
              </div>
            )}
            <div>
              <Label>X Position: {overlayOpt.xPercent}%</Label>
              <input
                type="range"
                min="0"
                max="85"
                value={overlayOpt.xPercent}
                onChange={(e) => setOverlayOpt({ ...overlayOpt, xPercent: Number(e.target.value) })}
                className="mt-2 w-full accent-[#E53935]"
              />
            </div>
            <div>
              <Label>Y Position: {overlayOpt.yPercent}%</Label>
              <input
                type="range"
                min="0"
                max="85"
                value={overlayOpt.yPercent}
                onChange={(e) => setOverlayOpt({ ...overlayOpt, yPercent: Number(e.target.value) })}
                className="mt-2 w-full accent-[#E53935]"
              />
            </div>
            <div>
              <Label>Width: {overlayOpt.widthPercent}% of page</Label>
              <input
                type="range"
                min="5"
                max="85"
                value={overlayOpt.widthPercent}
                onChange={(e) =>
                  setOverlayOpt({ ...overlayOpt, widthPercent: Number(e.target.value) })
                }
                className="mt-2 w-full accent-[#E53935]"
              />
            </div>
            <div>
              <Label>Opacity: {Math.round(overlayOpt.opacity * 100)}%</Label>
              <input
                type="range"
                min="0.1"
                max="1"
                step="0.05"
                value={overlayOpt.opacity}
                onChange={(e) => setOverlayOpt({ ...overlayOpt, opacity: Number(e.target.value) })}
                className="mt-2 w-full accent-[#E53935]"
              />
            </div>
          </div>
        </div>
      </Card>
    );
  }

  if (toolId === 'pdf-metadata' && props.metadata) {
    const { metadata, metaDraft, setMetaDraft } = props;
    return (
      <Card title="Document Metadata & Properties">
        <div className="mb-5 grid grid-cols-2 gap-3 rounded-2xl bg-slate-50 p-4 text-xs sm:grid-cols-4 dark:bg-slate-950">
          <div>
            <p className="font-semibold text-slate-500">File Size</p>
            <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
              {formatBytes(metadata.fileSize)}
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-500">Pages</p>
            <p className="mt-0.5 font-bold text-slate-900 dark:text-white">{metadata.pageCount}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-500">Page Dimensions</p>
            <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
              {metadata.pageDimensions}
            </p>
          </div>
          <div>
            <p className="font-semibold text-slate-500">Encrypted</p>
            <p className="mt-0.5 font-bold text-slate-900 dark:text-white">
              {metadata.isEncrypted ? 'Yes' : 'No'}
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {[
            ['title', 'Title'],
            ['author', 'Author'],
            ['subject', 'Subject'],
            ['keywords', 'Keywords (comma separated)'],
            ['creator', 'Creator Application'],
          ].map(([key, label]) => (
            <div key={key}>
              <Label>{label}</Label>
              <input
                type="text"
                className={inputCls}
                value={metaDraft[key]}
                onChange={(e) => setMetaDraft({ ...metaDraft, [key]: e.target.value })}
              />
            </div>
          ))}
          <div>
            <Label>Producer (Read-only)</Label>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <FileText className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{metadata.producer || '—'}</span>
            </div>
          </div>
        </div>
      </Card>
    );
  }

  return null;
}
