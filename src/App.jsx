import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  UploadCloud,
  Flame,
  Clock,
  ShieldCheck,
  Zap,
  Globe,
  X,
  FileText,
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

  const popularTools = useMemo(() => TOOLS.filter((t) => t.popular), []);
  const recentTools = useMemo(
    () => recentIds.map((id) => TOOL_MAP[id]).filter(Boolean),
    [recentIds]
  );

  const filteredTools = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCat =
        activeCategory === 'all' ||
        (activeCategory === 'popular' ? tool.popular : tool.category === activeCategory);
      const matchesQuery =
        !q ||
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q);
      return matchesCat && matchesQuery;
    });
  }, [searchQuery, activeCategory]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F6F7F9] text-slate-900 transition-colors dark:bg-[#0B0F19] dark:text-slate-100">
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
          <div className="pb-16">
            {/* Hero section (shown prominently on home) */}
            {view === 'home' && (
              <section className="relative overflow-hidden border-b border-slate-200/70 bg-white dark:border-slate-800/70 dark:bg-slate-950">
                <div className="pointer-events-none absolute -top-24 left-1/2 h-80 w-[720px] -translate-x-1/2 rounded-full bg-[#E53935]/8 blur-3xl dark:bg-[#E53935]/12" />
                <div className="relative mx-auto max-w-7xl px-4 pb-12 pt-12 text-center sm:px-6 sm:pt-16 lg:px-8">
                  <div className="mx-auto inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-3.5 py-1 text-xs font-semibold text-[#E53935] dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300">
                    <Zap className="h-3.5 w-3.5" /> Free • Fast • Private • No Sign-up
                  </div>

                  <h1 className="mx-auto mt-5 max-w-3xl font-[var(--font-display)] text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl dark:text-white">
                    All Your <span className="text-[#E53935]">PDF Tools</span> in One Place
                  </h1>
                  <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 sm:text-lg dark:text-slate-400">
                    Create, convert, edit and manage PDFs easily. Fast, simple and free.
                  </p>

                  {/* Quick Hero Drag & Drop Zone */}
                  <div className="mx-auto mt-8 max-w-2xl">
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
                      className={`group flex flex-col items-center justify-center rounded-3xl border-2 border-dashed p-7 transition-all duration-200 sm:p-9 cursor-pointer ${
                        heroDragging
                          ? 'scale-[1.01] border-[#E53935] bg-red-50 shadow-xl shadow-red-500/10 dark:bg-red-950/40'
                          : 'border-slate-300 bg-[#FAFAFB] hover:border-[#E53935]/70 hover:bg-red-50/30 dark:border-slate-700 dark:bg-slate-900/70 dark:hover:border-red-500/60'
                      }`}
                    >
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
                      <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E53935] text-white shadow-lg shadow-red-500/25 transition-transform group-hover:scale-110">
                        <UploadCloud className="h-6 w-6" />
                      </div>
                      <p className="text-base font-bold text-slate-900 dark:text-white">
                        Drop any PDF, Image, Word, Excel, or PPTX file
                      </p>
                      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        We&apos;ll automatically route you to the right tool — processed locally in
                        your browser.
                      </p>
                    </div>
                  </div>

                  {/* Quick stats / trust strip */}
                  <div className="mx-auto mt-8 flex flex-wrap items-center justify-center gap-6 text-xs font-semibold text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-500" /> Files never leave your
                      device
                    </span>
                    <span className="flex items-center gap-1.5">
                      <FileText className="h-4 w-4 text-[#E53935]" /> 24 Working PDF Tools
                    </span>
                    <span className="flex items-center gap-1.5">
                      <Globe className="h-4 w-4 text-blue-500" /> Works Offline (PWA Ready)
                    </span>
                  </div>
                </div>
              </section>
            )}

            {/* Search bar & tools header */}
            <section className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
              <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                <div>
                  <h2 className="font-[var(--font-display)] text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                    {view === 'tools' ? 'All 24 PDF Tools' : 'Find Your PDF Tool'}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500 dark:text-slate-400">
                    Every tool runs directly in your browser with open-source libraries.
                  </p>
                </div>

                {/* Search Input */}
                <div className="relative w-full md:w-80">
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search PDF tools..."
                    className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-9 text-sm text-slate-900 shadow-xs outline-none transition-colors focus:border-[#E53935] dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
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
              <div className="mt-5 flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = activeCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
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
              <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-4 flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#E53935]" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Recently Used
                  </h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {recentTools.slice(0, 3).map((tool) => (
                    <ToolCard
                      key={`recent-${tool.id}`}
                      tool={tool}
                      onSelect={handleOpenTool}
                      badge="Recent"
                    />
                  ))}
                </div>
              </section>
            )}

            {/* Popular Tools */}
            {view === 'home' && !searchQuery && activeCategory === 'all' && (
              <section className="mx-auto mt-10 max-w-7xl px-4 sm:px-6 lg:px-8">
                <div className="mb-4 flex items-center gap-2">
                  <Flame className="h-4 w-4 text-[#E53935]" />
                  <h2 className="text-base font-bold text-slate-900 dark:text-white">
                    Popular Tools
                  </h2>
                </div>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {popularTools.slice(0, 8).map((tool) => (
                    <ToolCard
                      key={`pop-${tool.id}`}
                      tool={tool}
                      onSelect={handleOpenTool}
                      badge="Popular"
                    />
                  ))}
                </div>
              </section>
            )}

            {/* All PDF Tools Grid */}
            <section className="mx-auto mt-12 max-w-7xl px-4 sm:px-6 lg:px-8">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-base font-bold text-slate-900 dark:text-white">
                  {searchQuery
                    ? `Search Results (${filteredTools.length})`
                    : activeCategory === 'all'
                    ? `All PDF Tools (${filteredTools.length})`
                    : `${CATEGORIES.find((c) => c.id === activeCategory)?.label} Tools (${
                        filteredTools.length
                      })`}
                </h2>
              </div>

              {filteredTools.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center dark:border-slate-800 dark:bg-slate-900">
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
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

      {/* Quick Action Modal when user drops a single PDF onto the Hero */}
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
                  What would you like to do?
                </h3>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  File: {quickPickFiles[0]?.name}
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
