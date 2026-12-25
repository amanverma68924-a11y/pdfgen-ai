import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  UploadCloud,
  Flame,
  Clock,
  ShieldCheck,
  X,
  Home,
  Wrench,
  Plus,
} from 'lucide-react';
import Header from './components/Header';
import Footer from './components/Footer';
import ToolCard from './components/ToolCard';
import ToolWorkspace from './components/ToolWorkspace';
import HistoryPanel from './components/HistoryPanel';
import { StaticPage } from './components/StaticPages';
import { CATEGORIES, TOOLS, TOOL_MAP } from './data/tools';
import {
  clearHistory,
  getHistory,
  getRecentTools,
  getSavedTheme,
  recordRecentTool,
  saveHistoryItem,
  saveTheme,
} from './utils/fileHelpers';

// Exact 6 Popular tools displayed in the elevated Popular card
const POPULAR_IDS = [
  'image-to-pdf',
  'pdf-to-images',
  'word-to-pdf',
  'merge-pdf',
  'compress-pdf',
  'protect-pdf',
];

export default function App() {
  const [view, setView] = useState('home'); // 'home' | 'tools' | 'about' | 'contact' | 'privacy' | 'terms' | 'tool:<id>'
  const [theme, setTheme] = useState(() => getSavedTheme());
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [history, setHistory] = useState(() => getHistory());
  const [recentIds, setRecentIds] = useState(() => getRecentTools());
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

  const popularTools = useMemo(
    () => POPULAR_IDS.map((id) => TOOL_MAP[id]).filter(Boolean),
    []
  );
  const recentTools = useMemo(
    () => recentIds.map((id) => TOOL_MAP[id]).filter(Boolean),
    [recentIds]
  );

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCat =
        activeCategory === 'all' ||
        (activeCategory === 'popular'
          ? POPULAR_IDS.includes(tool.id)
          : tool.category === activeCategory);
      const matchesQuery =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, activeCategory]);

  // Hidden shared input used by both hero auto-detect zone and mobile "+" button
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
    <div className="flex min-h-screen flex-col bg-[#F5F6F8] pb-20 text-slate-900 transition-colors md:pb-0 dark:bg-[#0B0F19] dark:text-slate-100">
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
        ) : (
          <div className="pb-14">
            {/* Hero banner inspired by clean red mobile PDF utility apps */}
            {view === 'home' && (
              <section className="relative overflow-hidden bg-gradient-to-br from-[#E53935] via-[#D32F2F] to-[#B71C1C] text-white">
                {/* Subtle geometric pattern circles */}
                <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10" />
                <div className="pointer-events-none absolute -left-20 bottom-0 h-56 w-56 rounded-full bg-white/8" />

                <div className="relative mx-auto max-w-5xl px-4 pb-16 pt-8 text-center sm:px-6 sm:pt-10 lg:px-8">
                  {/* Exact user-requested trust tag */}
                  <div className="mx-auto inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-1.5 text-[11px] font-semibold tracking-wide text-white backdrop-blur-sm sm:text-xs">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
                    100% secure Processing in Your device
                  </div>

                  <h1 className="mx-auto mt-4 max-w-2xl font-[var(--font-display)] text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
                    All Your PDF Tools in One Place
                  </h1>
                  <p className="mx-auto mt-2.5 max-w-xl text-sm text-red-50/90 sm:text-base">
                    Drop any file to detect automatically — fast, simple &amp; free.
                  </p>

                  {/* Auto-detect Drag & Drop bar */}
                  <div className="mx-auto mt-6 max-w-xl">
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
                      className={`group flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed px-4 py-3.5 text-left transition-all duration-200 sm:px-5 cursor-pointer ${
                        heroDragging
                          ? 'scale-[1.02] border-white bg-white/25 shadow-xl'
                          : 'border-white/50 bg-white/12 backdrop-blur-md hover:border-white hover:bg-white/20'
                      }`}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#E53935] shadow-md transition-transform group-hover:scale-105">
                          <UploadCloud className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-white">
                            Auto-Detect &amp; Open Any File
                          </p>
                          <p className="truncate text-[11px] text-red-50/85">
                            PDF, JPG, PNG, DOCX, XLSX, PPTX, HTML, TXT
                          </p>
                        </div>
                      </div>
                      <span className="shrink-0 rounded-xl bg-white px-3.5 py-2 text-xs font-bold text-[#E53935] shadow-sm transition-colors group-hover:bg-red-50">
                        Select
                      </span>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {/* Elevated Popular Tools Card (matching reference screenshot: 6 tools, 3 cols x 2 rows) */}
            {view === 'home' && !searchQuery && activeCategory === 'all' && (
              <section className="relative z-10 mx-auto -mt-10 max-w-5xl px-4 sm:px-6 lg:px-8">
                <div className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-[0_12px_36px_rgba(15,23,42,0.08)] sm:p-6 dark:border-slate-800 dark:bg-slate-900">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="flex items-center gap-2 text-base font-extrabold text-slate-900 sm:text-lg dark:text-white">
                      <Flame className="h-4.5 w-4.5 text-[#E53935]" />
                      Popular
                    </h2>
                    <button
                      type="button"
                      onClick={() => navigate('tools')}
                      className="text-xs font-bold text-[#E53935] hover:underline cursor-pointer"
                    >
                      View all →
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:grid-cols-6">
                    {popularTools.map((tool) => (
                      <ToolCard
                        key={`pop-${tool.id}`}
                        tool={tool}
                        onSelect={handleOpenTool}
                        variant="plain"
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Search bar & category filter pills */}
            <section className="mx-auto max-w-5xl px-4 pt-8 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="font-[var(--font-display)] text-xl font-extrabold tracking-tight text-slate-900 sm:text-2xl dark:text-white">
                    {view === 'tools' ? 'All Tools' : 'Tools'}
                  </h2>
                  {view === 'tools' && (
                    <p className="mt-0.5 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      100% secure Processing in Your device
                    </p>
                  )}
                </div>

                {/* Search Input */}
                <div className="relative w-full sm:w-72">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search PDF tools..."
                    className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-xs outline-none transition-colors focus:border-[#E53935] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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

              {/* Category Filter Pills */}
              <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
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
                          : 'border border-slate-200 bg-white text-slate-600 hover:border-red-300 hover:text-[#E53935] dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </section>

            {/* Recently Used Tools */}
            {view === 'home' && !searchQuery && activeCategory === 'all' && recentTools.length > 0 && (
              <section className="mx-auto mt-7 max-w-5xl px-4 sm:px-6 lg:px-8">
                <div className="mb-3 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#E53935]" />
                  <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    Recently Used
                  </h2>
                </div>
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-6">
                  {recentTools.slice(0, 6).map((tool) => (
                    <ToolCard
                      key={`recent-${tool.id}`}
                      tool={tool}
                      onSelect={handleOpenTool}
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Clean Icon Tile Grid for All 24 PDF Tools */}
            <section className="mx-auto mt-7 max-w-5xl px-4 sm:px-6 lg:px-8">
              {(searchQuery || activeCategory !== 'all') && (
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-bold text-slate-700 dark:text-slate-300">
                    {searchQuery
                      ? `Search Results (${filteredTools.length})`
                      : `${CATEGORIES.find((c) => c.id === activeCategory)?.label} (${
                          filteredTools.length
                        })`}
                  </h2>
                </div>
              )}

              {filteredTools.length === 0 ? (
                <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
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
                <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3.5 md:grid-cols-5 lg:grid-cols-6">
                  {filteredTools.map((tool) => (
                    <ToolCard key={tool.id} tool={tool} onSelect={handleOpenTool} />
                  ))}
                </div>
              )}
            </section>

            {/* Local History Panel */}
            <HistoryPanel
              history={history}
              onClear={handleClearHistory}
              onOpenTool={handleOpenTool}
            />
          </div>
        )}
      </main>

      {/* Mobile Bottom Navigation Bar matching reference screenshot */}
      <nav
        aria-label="Mobile bottom navigation"
        className="fixed inset-x-0 bottom-0 z-40 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 px-6 backdrop-blur-md md:hidden dark:border-slate-800 dark:bg-slate-950/95"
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
          className="-mt-7 flex h-14 w-14 items-center justify-center rounded-full bg-[#E53935] text-white shadow-lg shadow-red-500/35 ring-4 ring-white transition-transform active:scale-95 dark:ring-slate-950 cursor-pointer"
        >
          <Plus className="h-7 w-7" strokeWidth={2.5} />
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          onClick={() => setQuickPickFiles(null)}
        >
          <div
            className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900 animate-fade-in-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
                  PDF Detected — Choose Tool
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {quickPickFiles[0]?.name}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickPickFiles(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 cursor-pointer"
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
                  className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left text-xs font-bold text-slate-800 transition-colors hover:border-[#E53935] hover:bg-red-50 hover:text-[#E53935] dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:border-red-500 cursor-pointer"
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
