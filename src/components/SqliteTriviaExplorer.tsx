import React, { useCallback, useEffect, useState } from 'react';
import {
  Database,
  Search,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  RefreshCw,
  X,
  Layers,
  Tag,
} from 'lucide-react';
import type {
  SqliteBrowseResponse,
  SqliteTriviaQuestion,
  SqliteTriviaStats,
} from '../types/sqliteTrivia';
import { fetchTriviaBrowse, fetchTriviaStats } from '../utils/triviaClient';

interface SqliteTriviaExplorerProps {
  initialCategory?: string;
  onStartQuiz: (category: string, subcategory?: string) => void;
}

export const SqliteTriviaExplorer: React.FC<SqliteTriviaExplorerProps> = ({
  initialCategory = 'All',
  onStartQuiz,
}) => {
  const [stats, setStats] = useState<SqliteTriviaStats | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>(initialCategory);
  const [selectedSubcategory, setSelectedSubcategory] = useState<string>('All');
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [debouncedQuery, setDebouncedQuery] = useState<string>('');
  const [page, setPage] = useState<number>(1);
  const [browseData, setBrowseData] = useState<SqliteBrowseResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFetchingOnline, setIsFetchingOnline] = useState<boolean>(false);
  const [hideAnswers, setHideAnswers] = useState<boolean>(false);
  const [revealedIds, setRevealedIds] = useState<Record<number, boolean>>({});

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadStats = useCallback(async () => {
    try {
      const data = await fetchTriviaStats();
      setStats(data);
    } catch {
      // ignore fetch error
    }
  }, []);

  const loadBrowsePage = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await fetchTriviaBrowse({
        category: selectedCategory,
        subcategory: selectedSubcategory,
        difficulty: selectedDifficulty,
        q: debouncedQuery,
        page,
        pageSize: 24,
      });
      setBrowseData(data);
    } catch {
      // ignore error
    } finally {
      setIsLoading(false);
    }
  }, [selectedCategory, selectedSubcategory, selectedDifficulty, debouncedQuery, page]);

  useEffect(() => {
    let active = true;
    fetchTriviaStats()
      .then((data) => {
        if (active) setStats(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchTriviaBrowse({
      category: selectedCategory,
      subcategory: selectedSubcategory,
      difficulty: selectedDifficulty,
      q: debouncedQuery,
      page,
      pageSize: 24,
    })
      .then((data) => {
        if (active) {
          setBrowseData(data);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (active) setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, selectedSubcategory, selectedDifficulty, debouncedQuery, page]);

  const handleFetchMoreOnline = async () => {
    setIsFetchingOnline(true);
    try {
      const res = await fetch('/api/trivia/fetch-online', { method: 'POST' });
      if (res.ok) {
        await loadStats();
        await loadBrowsePage();
      }
    } finally {
      setIsFetchingOnline(false);
    }
  };

  const availableSubcategories =
    stats?.subcategories.filter(
      (s) => selectedCategory === 'All' || s.category === selectedCategory
    ) || [];

  const totalPages = browseData ? Math.max(1, Math.ceil(browseData.total / browseData.pageSize)) : 1;

  return (
    <div className="space-y-6">
      {/* Top SQLite Database Banner & Controls */}
      <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-5 sm:p-6 shadow-lg space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-2.5 py-0.5 rounded-full bg-violet-500/15 border border-violet-500/30 text-violet-300 text-xs font-semibold mb-1.5">
              <Database className="w-3.5 h-3.5" />
              SQLite Question Bank • {stats ? stats.totalQuestions.toLocaleString() : '33,579'} Verified Questions
            </div>
            <h2 className="text-2xl font-bold text-white">
              General Knowledge Trivia Explorer
            </h2>
            <p className="text-slate-400 text-sm mt-0.5">
              Lazy-loaded JSON trivia chunks — only downloads the topic you browse or practice.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            {import.meta.env.DEV && (
              <button
                onClick={handleFetchMoreOnline}
                disabled={isFetchingOnline}
                className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-violet-400 ${isFetchingOnline ? 'animate-spin' : ''}`} />
                {isFetchingOnline ? 'Syncing Online...' : 'Fetch +50 Online (Local)'}
              </button>
            )}

            <button
              onClick={() => onStartQuiz(selectedCategory, selectedSubcategory)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm transition shadow-md shadow-violet-950/50 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              Quiz {selectedCategory === 'All' ? 'All Categories' : selectedCategory} (
              {browseData ? browseData.total.toLocaleString() : '...'})
            </button>
          </div>
        </div>

        {/* Category Pills */}
        {stats && (
          <div className="space-y-2.5 pt-2 border-t border-slate-800/80">
            <div className="text-xs font-semibold text-slate-400 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-violet-400" />
              Filter by Domain Category:
            </div>
            <div className="flex flex-wrap gap-1.5">
              <button
                onClick={() => {
                  setSelectedCategory('All');
                  setSelectedSubcategory('All');
                  setPage(1);
                }}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === 'All'
                    ? 'bg-violet-600 text-white shadow-sm'
                    : 'bg-slate-950/70 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                All Domains ({stats.totalQuestions.toLocaleString()})
              </button>

              {stats.categories.map((cat) => {
                const active = selectedCategory === cat.category;
                return (
                  <button
                    key={cat.category}
                    onClick={() => {
                      setSelectedCategory(cat.category);
                      setSelectedSubcategory('All');
                      setPage(1);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                      active
                        ? 'bg-violet-600 text-white shadow-sm'
                        : 'bg-slate-950/70 text-slate-400 hover:text-white border border-slate-800'
                    }`}
                  >
                    {cat.category}{' '}
                    <span className="opacity-75 ml-0.5">({cat.count.toLocaleString()})</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Subcategory & Search Bar */}
        <div className="flex flex-col lg:flex-row gap-3 pt-1">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Full-text SQLite search across 33,500+ questions and answers..."
              className="w-full pl-10 pr-9 py-2.5 bg-slate-950 border border-slate-800 rounded-xl text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-violet-500 transition"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter by Subcategory"
              value={selectedSubcategory}
              onChange={(e) => {
                setSelectedSubcategory(e.target.value);
                setPage(1);
              }}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-medium rounded-xl px-3 py-2.5 focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              <option value="All">All Sub-Topics ({availableSubcategories.length})</option>
              {availableSubcategories.map((sub) => (
                <option key={`${sub.category}-${sub.subcategory}`} value={sub.subcategory}>
                  {sub.subcategory} ({sub.count.toLocaleString()})
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by Difficulty"
              value={selectedDifficulty}
              onChange={(e) => {
                setSelectedDifficulty(e.target.value);
                setPage(1);
              }}
              className="bg-slate-950 border border-slate-800 text-slate-200 text-xs font-medium rounded-xl px-3 py-2.5 focus:outline-none focus:border-violet-500 cursor-pointer"
            >
              <option value="All">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>

            <button
              onClick={() => {
                setHideAnswers((v) => !v);
                setRevealedIds({});
              }}
              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border transition cursor-pointer ${
                hideAnswers
                  ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                  : 'bg-slate-950/70 border-slate-800 text-slate-300 hover:border-slate-700'
              }`}
            >
              {hideAnswers ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              {hideAnswers ? 'Answers Hidden (Click to peek)' : 'Self-Test Mode (Hide Answers)'}
            </button>
          </div>
        </div>
      </div>

      {/* Pagination & Results Counter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-1 text-xs text-slate-400">
        <div>
          Matching SQLite Rows:{' '}
          <strong className="text-white">
            {browseData ? browseData.total.toLocaleString() : '...'}
          </strong>{' '}
          questions • Page <strong className="text-white">{page}</strong> of{' '}
          <strong className="text-white">{totalPages.toLocaleString()}</strong>
        </div>

        <div className="flex items-center gap-2">
          <button
            disabled={page <= 1 || isLoading}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            Previous
          </button>

          <button
            disabled={page >= totalPages || isLoading}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
          >
            Next
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Questions Grid */}
      {isLoading ? (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 text-sm">
          Querying SQLite database...
        </div>
      ) : !browseData || browseData.items.length === 0 ? (
        <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center space-y-2">
          <Database className="w-8 h-8 text-slate-600 mx-auto" />
          <p className="text-slate-300 font-semibold">No questions matched your SQLite query</p>
          <p className="text-slate-500 text-xs">Try clearing your search term or switching categories.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {browseData.items.map((item: SqliteTriviaQuestion) => {
            const isRevealed = Boolean(revealedIds[item.id]);
            const shouldMask = hideAnswers && !isRevealed;

            return (
              <div
                key={item.id}
                onClick={() => {
                  if (hideAnswers) {
                    setRevealedIds((prev) => ({ ...prev, [item.id]: !prev[item.id] }));
                  }
                }}
                className="bg-slate-900/75 hover:bg-slate-900 border border-slate-800/90 hover:border-violet-500/40 rounded-2xl p-5 flex flex-col justify-between space-y-4 transition shadow-sm"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-violet-500/15 text-violet-300 font-semibold">
                      <Tag className="w-3 h-3" />
                      {item.subcategory}
                    </span>
                    <span className="font-mono text-slate-500">#{item.id}</span>
                  </div>

                  <p className="text-sm font-semibold text-white leading-relaxed whitespace-pre-line">
                    {item.question}
                  </p>
                </div>

                <div className="space-y-2.5 pt-2 border-t border-slate-800/70">
                  {shouldMask ? (
                    <div className="py-3 px-3 rounded-xl bg-slate-950/90 border border-slate-800 text-center text-xs text-amber-300 cursor-pointer">
                      Click card to reveal answer & choices
                    </div>
                  ) : (
                    <>
                      <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-3 py-2 text-xs">
                        <span className="text-slate-400">Answer: </span>
                        <strong className="text-emerald-300">{item.answer}</strong>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {item.choices
                          .filter((c) => c !== item.answer)
                          .slice(0, 3)
                          .map((c) => (
                            <span
                              key={c}
                              className="px-2 py-0.5 rounded bg-slate-950 text-slate-400 text-[11px] border border-slate-800/80"
                            >
                              {c}
                            </span>
                          ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
