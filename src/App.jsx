import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  UploadCloud,
  ShieldCheck,
  X,
  Home,
  Wrench,
  Plus,
  LayoutGrid,
  Trash2,
  FileText,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import Header from './components/Header';
import Footer from './components/Footer';
import ToolCard from './components/ToolCard';
import ToolWorkspace from './components/ToolWorkspace';
import { StaticPage } from './components/StaticPages';
import { CATEGORIES, TOOLS, TOOL_MAP } from './data/tools';
import {
  clearHistory,
  formatBytes,
  getHistory,
  getRecentTools,
  getSavedTheme,
  recordRecentTool,
  saveHistoryItem,
  saveTheme,
} from './utils/fileHelpers';

// 7 quick circular tools + "More" circle = exact 4x2 grid matching reference screenshot
const HOME_QUICK_IDS = [
  'image-to-pdf',
  'pdf-to-images',
  'merge-pdf',
  'compress-pdf',
  'word-to-pdf',
  'split-pdf',
  'protect-pdf',
];

export default function App() {
  const [view, setView] = useState('home'); // 'home' | 'tools' | 'about' | 'contact' | 'privacy' | 'terms' | 'tool:<id>'
  const [theme, setTheme] = useState(() => getSavedTheme());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [history, setHistory] = useState(() => getHistory());
  const [, setRecentIds] = useState(() => getRecentTools());
  const [pendingFiles, setPendingFiles] = useState([]);
  const [quickPickFiles, setQuickPickFiles] = useState(null);
  const [heroDragging, setHeroDragging] = useState(false);
  const heroInputRef = useRef(null);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [view]);

  const navigate = (nextView, filesToPass = []) => {
    setPendingFiles(filesToPass);
    setQuickPickFiles(null);
    setView(nextView);
    if (nextView.startsWith('tool:')) {
      const id = nextView.slice(5);
      setRecentIds(recordRecentTool(id));
    }
  };

  const handleOpenTool = (toolId, filesToPass = []) => {
    if (TOOL_MAP[toolId]) navigate(`tool:${toolId}`, filesToPass);
  };

  const handleComplete = (entry) => {
    setHistory(saveHistoryItem(entry));
  };

  const handleClearHistory = () => {
    setHistory(clearHistory());
  };

  // Automatically detect file type and route straight to the matching tool
  const handleQuickDrop = (fileList) => {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    const first = files[0];
    const name = first.name.toLowerCase();

    if (files.every((f) => f.type?.startsWith('image/') || /\.(jpe?g|png|webp)$/i.test(f.name))) {
      handleOpenTool('image-to-pdf', files);
    } else if (name.endsWith('.docx')) {
      handleOpenTool('word-to-pdf', [first]);
    } else if (/\.(xlsx|xls|csv)$/i.test(name)) {
      handleOpenTool('excel-to-pdf', [first]);
    } else if (name.endsWith('.pptx')) {
      handleOpenTool('pptx-to-pdf', [first]);
    } else if (/\.(html?|htm)$/i.test(name)) {
      handleOpenTool('html-to-pdf', [first]);
    } else if (/\.(txt|md)$/i.test(name)) {
      handleOpenTool('text-to-pdf', [first]);
    } else if (files.length > 1 && files.every((f) => f.name.toLowerCase().endsWith('.pdf'))) {
      handleOpenTool('merge-pdf', files);
    } else if (name.endsWith('.pdf')) {
      setQuickPickFiles(files);
    } else {
      handleOpenTool('pdf-preview', [first]);
    }
  };

  const activeTool = view.startsWith('tool:') ? TOOL_MAP[view.slice(5)] : null;

  const quickTools = useMemo(
    () => HOME_QUICK_IDS.map((id) => TOOL_MAP[id]).filter(Boolean),
    []
  );

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCat =
        activeCategory === 'all' ||
        (activeCategory === 'popular'
          ? HOME_QUICK_IDS.includes(tool.id)
          : tool.category === activeCategory);
      const matchesQuery =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, activeCategory]);

  // Shared hidden file input for hero auto-detect zone and mobile "+" FAB
  const hiddenQuickInput = (
    <input
      ref={heroInputRef}
      type="file"
      multiple
      accept=".pdf,.jpg,.jpeg,.png,.webp,.docx,.xlsx,.xls,.csv,.pptx,.html,.htm,.txt,.md"
      className="hidden"
      onChange={(e) => {
        handleQuickDrop(e.target.files);
        e.target.value = '';
      }}
    />
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F5F7] pb-20 text-slate-900 transition-colors md:pb-0 dark:bg-[#0B0B0F] dark:text-slate-100">
      {hiddenQuickInput}

      <Header
        currentView={view}
        onNavigate={(v) => navigate(v)}
        theme={theme}
        onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
      />

      <main className="flex-1">
        {activeTool ? (
          <ToolWorkspace
            tool={activeTool}
            initialFiles={pendingFiles}
            onBack={() => navigate('tools')}
            onComplete={handleComplete}
          />
        ) : ['about', 'contact', 'privacy', 'terms'].includes(view) ? (
          <StaticPage view={view} onBack={() => navigate('home')} />
        ) : view === 'home' ? (
          <div className="flex min-h-[calc(100vh-4rem)] flex-col">
            {/* TOP HOME SECTION — Sleek dark obsidian (or crisp white) with 4x2 circular tools */}
            <section className="mx-auto w-full max-w-5xl px-4 pb-7 pt-5 sm:px-6 lg:px-8">
              {/* Top Title + Exact Tags */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="font-[var(--font-display)] text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                    Home
                  </h1>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[10.5px] font-bold text-[#E53935] dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-400">
                      <ShieldCheck className="h-3 w-3 shrink-0" />
                      100% secure Processing in Your device
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white px-2.5 py-0.5 text-[10.5px] font-bold text-slate-700 dark:border-white/10 dark:bg-[#191922] dark:text-slate-300">
                      <Sparkles className="h-3 w-3 text-[#E53935]" />
                      Made by <span className="text-[#E53935]">Aman</span>
                    </span>
                  </div>
                </div>

                {/* Quick search button on Home */}
                <button
                  type="button"
                  onClick={() => navigate('tools')}
                  aria-label="Search all PDF tools"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 transition-colors hover:border-[#E53935] hover:text-[#E53935] dark:border-white/15 dark:bg-[#191922] dark:text-slate-200 cursor-pointer"
                >
                  <Search className="h-4.5 w-4.5" />
                </button>
              </div>

              {/* 4-column x 2-row Circular Quick Tools Grid (matches reference screenshot) */}
              <div className="mt-7 grid grid-cols-4 gap-x-2 gap-y-5 sm:gap-x-6 sm:gap-y-6">
                {quickTools.map((tool) => (
                  <ToolCard
                    key={`quick-${tool.id}`}
                    tool={tool}
                    onSelect={handleOpenTool}
                    variant="circle"
                  />
                ))}

                {/* 8th circle: "More" button opens all 24 tools */}
                <button
                  type="button"
                  onClick={() => navigate('tools')}
                  aria-label="More PDF tools"
                  className="group flex flex-col items-center gap-2 text-center transition-transform active:scale-95 focus:outline-none cursor-pointer"
                >
                  <div className="flex h-16 w-16 items-center justify-center rounded-full border border-red-200 bg-red-50 text-[#E53935] shadow-sm transition-all duration-200 group-hover:-translate-y-0.5 group-hover:bg-[#E53935] group-hover:text-white group-hover:shadow-md group-hover:shadow-red-500/25 sm:h-[70px] sm:w-[70px] dark:border-red-900/50 dark:bg-[#241317] dark:text-red-400 dark:group-hover:bg-[#E53935] dark:group-hover:text-white">
                    <LayoutGrid className="h-6 w-6" />
                  </div>
                  <span className="text-[11.5px] font-semibold leading-tight text-slate-800 transition-colors group-hover:text-[#E53935] sm:text-xs dark:text-slate-100 dark:group-hover:text-red-400">
                    More
                  </span>
                </button>
              </div>
            </section>

            {/* RAISED ROUNDED BOTTOM SHEET ("All (N)") matching reference screenshot */}
            <section className="flex-1 rounded-t-[28px] border-t border-slate-200/80 bg-white shadow-[0_-8px_30px_rgba(0,0,0,0.06)] dark:border-white/10 dark:bg-[#14141B] dark:shadow-[0_-12px_40px_rgba(0,0,0,0.45)]">
              <div className="mx-auto max-w-5xl px-4 pb-12 pt-6 sm:px-6 lg:px-8">
                {/* Panel Header */}
                <div className="mb-4 flex items-center justify-between gap-2">
                  <div className="flex items-baseline gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900 sm:text-xl dark:text-white">
                      All
                    </h2>
                    <span className="text-sm font-semibold text-slate-500 dark:text-slate-400">
                      ({history.length})
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {history.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearHistory}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:border-[#E53935] hover:text-[#E53935] dark:border-white/10 dark:text-slate-300 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Clear
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => navigate('tools')}
                      className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-bold text-[#E53935] transition-colors hover:bg-red-100 dark:bg-red-950/50 dark:text-red-400 cursor-pointer"
                    >
                      All 24 Tools
                    </button>
                  </div>
                </div>

                {/* Compact Auto-Detect Drop Bar */}
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => heroInputRef.current?.click()}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      heroInputRef.current?.click();
                    }
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setHeroDragging(true);
                  }}
                  onDragLeave={() => setHeroDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setHeroDragging(false);
                    handleQuickDrop(e.dataTransfer?.files);
                  }}
                  className={`group mb-5 flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed px-4 py-3.5 transition-all cursor-pointer ${
                    heroDragging
                      ? 'scale-[1.01] border-[#E53935] bg-red-50 dark:bg-red-950/35'
                      : 'border-red-200 bg-red-50/40 hover:border-[#E53935] hover:bg-red-50/80 dark:border-red-900/50 dark:bg-[#1C1417] dark:hover:border-[#E53935]'
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E53935] text-white shadow-md shadow-red-500/25 transition-transform group-hover:scale-105">
                      <UploadCloud className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                        Auto-Detect &amp; Open Any File
                      </p>
                      <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                        Drop PDF, JPG, PNG, DOCX, XLSX, PPTX, HTML or TXT
                      </p>
                    </div>
                  </div>
                  <span className="shrink-0 rounded-xl bg-[#E53935] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors group-hover:bg-[#C62828]">
                    Select
                  </span>
                </div>

                {/* Recent Files List matching reference screenshot card layout */}
                {history.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 px-6 py-10 text-center dark:border-white/10 dark:bg-[#1B1B24]">
                    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-[#E53935] dark:bg-red-950/50 dark:text-red-400">
                      <FileText className="h-6 w-6" />
                    </div>
                    <p className="text-sm font-bold text-slate-800 dark:text-white">
                      No recent files yet
                    </p>
                    <p className="mt-1 max-w-xs text-xs text-slate-500 dark:text-slate-400">
                      Tap any circular tool above or press <strong className="text-[#E53935]">+</strong> to import a document. Your processed files appear here locally.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {history.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white p-3 transition-colors hover:border-[#E53935]/50 dark:border-white/10 dark:bg-[#1C1C26] dark:hover:border-[#E53935]/60"
                      >
                        <div className="flex min-w-0 items-center gap-3.5">
                          {/* Mini PDF thumbnail badge */}
                          <div className="relative flex h-14 w-12 shrink-0 flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 shadow-xs dark:border-white/10 dark:bg-white">
                            <span className="absolute right-0 top-0 rounded-bl-md rounded-tr-xl bg-[#E53935] px-1.5 py-0.5 text-[8px] font-extrabold text-white">
                              PDF
                            </span>
                            <FileText className="mt-2 h-5 w-5 text-[#E53935]" />
                          </div>

                          <div className="min-w-0">
                            <p className="truncate text-sm font-bold text-slate-900 dark:text-white">
                              {item.outputName || item.toolName}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                              <span className="rounded-md bg-red-50 px-1.5 py-0.5 text-[10px] font-bold text-[#E53935] dark:bg-red-950/50 dark:text-red-400">
                                {item.toolName}
                              </span>
                              <span>
                                {new Date(item.timestamp).toLocaleString([], {
                                  month: '2-digit',
                                  day: '2-digit',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                              {item.outputSize ? <span>{formatBytes(item.outputSize)}</span> : null}
                            </div>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleOpenTool(item.toolId)}
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 text-slate-500 transition-colors hover:border-[#E53935] hover:text-[#E53935] dark:border-white/10 dark:text-slate-300 cursor-pointer"
                          title={`Open ${item.toolName}`}
                          aria-label={`Open ${item.toolName}`}
                        >
                          <ArrowUpRight className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          </div>
        ) : (
          /* ALL 24 TOOLS VIEW */
          <div className="mx-auto max-w-5xl px-4 pb-16 pt-8 sm:px-6 lg:px-8">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h1 className="font-[var(--font-display)] text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl dark:text-white">
                  All PDF Tools ({filteredTools.length})
                </h1>
                <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold text-[#E53935] dark:text-red-400">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  100% secure Processing in Your device • Made by Aman
                </p>
              </div>

              <div className="relative w-full sm:w-72">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search PDF tools..."
                  className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-xs outline-none transition-colors focus:border-[#E53935] dark:border-white/15 dark:bg-[#171720] dark:text-slate-100"
                  aria-label="Search PDF tools"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-0.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    aria-label="Clear search"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>
            </div>

            {/* Category Pills */}
            <div className="mt-5 flex gap-2 overflow-x-auto pb-1">
              {CATEGORIES.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setActiveCategory(cat.id)}
                    className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#E53935] text-white shadow-sm shadow-red-500/25'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-[#E53935] hover:text-[#E53935] dark:border-white/10 dark:bg-[#171720] dark:text-slate-300'
                    }`}
                  >
                    {cat.label}
                  </button>
                );
              })}
            </div>

            {filteredTools.length === 0 ? (
              <div className="mt-6 rounded-3xl border border-slate-200 bg-white p-12 text-center dark:border-white/10 dark:bg-[#171720]">
                <p className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                  No tools matched &ldquo;{searchQuery}&rdquo;.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setActiveCategory('all');
                  }}
                  className="mt-3 text-xs font-bold text-[#E53935] hover:underline cursor-pointer"
                >
                  Show all 24 tools
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3.5 md:grid-cols-5 lg:grid-cols-6">
                {filteredTools.map((tool) => (
                  <ToolCard key={tool.id} tool={tool} onSelect={handleOpenTool} />
                ))}
              </div>
            )}
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar matching reference screenshot */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 px-6 backdrop-blur-md md:hidden dark:border-white/10 dark:bg-[#111118]/95"
      >
        <button
          type="button"
          onClick={() => navigate('home')}
          className={`flex flex-col items-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            view === 'home' ? 'text-[#E53935]' : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Home className="h-5 w-5" />
          Home
        </button>

        <button
          type="button"
          onClick={() => heroInputRef.current?.click()}
          aria-label="Auto-detect and open file"
          className="-mt-8 flex h-14 w-14 items-center justify-center rounded-full bg-[#E53935] text-white shadow-lg shadow-red-600/45 ring-4 ring-white transition-transform active:scale-95 dark:ring-[#0B0B0F] cursor-pointer"
        >
          <Plus className="h-7 w-7" strokeWidth={2.6} />
        </button>

        <button
          type="button"
          onClick={() => navigate('tools')}
          className={`flex flex-col items-center gap-0.5 text-[11px] font-semibold transition-colors cursor-pointer ${
            view === 'tools' || view.startsWith('tool:')
              ? 'text-[#E53935]'
              : 'text-slate-500 dark:text-slate-400'
          }`}
        >
          <Wrench className="h-5 w-5" />
          Tools
        </button>
      </nav>

      {/* Quick Action Modal when user drops/picks a single PDF */}
      {quickPickFiles && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setQuickPickFiles(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-white/10 dark:bg-[#16161F] animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  PDF Detected — Choose Tool
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-500 dark:text-slate-400">
                  {quickPickFiles[0]?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickPickFiles(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-2.5">
              {[
                ['pdf-preview', 'Preview & Download'],
                ['compress-pdf', 'Compress PDF'],
                ['split-pdf', 'Split PDF'],
                ['rotate-pdf', 'Rotate Pages'],
                ['pdf-to-images', 'PDF to Images'],
                ['add-watermark', 'Add Watermark'],
                ['protect-pdf', 'Protect with Password'],
                ['pdf-to-text', 'Extract Text'],
              ].map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleOpenTool(id, quickPickFiles)}
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-bold text-slate-800 transition-colors hover:border-[#E53935] hover:bg-red-50 hover:text-[#E53935] dark:border-white/10 dark:bg-[#1F1F2B] dark:text-slate-100 dark:hover:border-[#E53935] dark:hover:bg-[#2A161A] cursor-pointer"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      <Footer onNavigate={(v) => navigate(v)} />
    </div>
  );
}
