import React, { useEffect, useState } from 'react';
import {
  Globe,
  MapPin,
  Waves,
  Mountain,
  Compass,
  Coins,
  Landmark,
  Sun,
  Atom,
  HeartPulse,
  Database,
  Play,
  BookOpen,
  RotateCcw,
  ArrowUpRight,
} from 'lucide-react';
import { ANATOMY_DATA } from '../data/anatomyData';
import { COUNTRIES_DATA, REGIONS, getCountriesByRegion } from '../data/countriesData';
import { CURRENCIES_LANGUAGES_DATA } from '../data/currenciesData';
import { DESERTS_ISLANDS_DATA } from '../data/desertsIslandsData';
import { CIVILIZATIONS_DATA } from '../data/historyData';
import { MARITIME_DATA } from '../data/maritimeData';
import { KNOWLEDGE_MODULES } from '../data/modulesRegistry';
import { MOUNTAINS_DATA } from '../data/mountainsData';
import { RIVERS_DATA } from '../data/riversData';
import { SCIENCE_ASTRONOMY_DATA } from '../data/scienceData';
import type { BodySystem } from '../types/anatomy';
import type { CountryMastery, QuizHistoryEntry, Region } from '../types/geography';
import type { SqliteTriviaStats } from '../types/sqliteTrivia';
import { fetchTriviaStats } from '../utils/triviaClient';

interface ModulesHubProps {
  masteryMap: Record<string, CountryMastery>;
  history: QuizHistoryEntry[];
  onStartQuiz: (region?: Region) => void;
  onOpenAtlas: () => void;
  onStartMapQuiz: (region?: Region) => void;
  onOpenMapExplorer: () => void;
  onStartRiversQuiz: (region?: Region) => void;
  onOpenRiversEncyclopedia: () => void;
  onStartMountainsQuiz: (region?: Region) => void;
  onOpenMountainsEncyclopedia: () => void;
  onStartMaritimeQuiz: (region?: Region) => void;
  onOpenMaritimeEncyclopedia: () => void;
  onStartDesertsIslandsQuiz: (region?: Region) => void;
  onOpenDesertsIslandsEncyclopedia: () => void;
  onStartCurrenciesQuiz: (region?: Region) => void;
  onOpenCurrenciesEncyclopedia: () => void;
  onStartHistoryQuiz: (region?: Region) => void;
  onOpenHistoryEncyclopedia: () => void;
  onStartScienceQuiz: () => void;
  onOpenScienceEncyclopedia: () => void;
  onStartAnatomyQuiz: (systemFilter?: 'All' | BodySystem) => void;
  onOpenAnatomyEncyclopedia: (systemFilter?: 'All' | BodySystem) => void;
  onStartSqliteQuiz: (category?: string, subcategory?: string) => void;
  onOpenSqliteExplorer: (category?: string) => void;
  onResetProgress: () => void;
}

const ICON_MAP: Record<string, React.FC<{ className?: string }>> = {
  Globe,
  MapPin,
  Waves,
  Mountain,
  Compass,
  Coins,
  Landmark,
  Sun,
  Atom,
  HeartPulse,
  Database,
};

type CategoryTab = 'All' | 'Geography' | 'Science' | 'History & Culture' | 'Trivia Bank';

const DK_HISTORY_TOPICS = [
  { label: 'World War II', sub: 'World War II (1939–1945)', count: '8,056' },
  { label: 'World War I', sub: 'World War I (1914–1918)', count: '3,760' },
  { label: 'World History', sub: 'World History', count: '5,581' },
  { label: 'Decisive Battles', sub: 'Decisive World Battles', count: '1,656' },
  { label: 'Ancient Civilizations', sub: 'Ancient & Classical: Ancient Egypt', count: '1,340' },
  { label: 'Military History', sub: 'Military History & Warfare', count: '1,309' },
];

export const ModulesHub: React.FC<ModulesHubProps> = ({
  masteryMap,
  history,
  onStartQuiz,
  onOpenAtlas,
  onStartMapQuiz,
  onOpenMapExplorer,
  onStartRiversQuiz,
  onOpenRiversEncyclopedia,
  onStartMountainsQuiz,
  onOpenMountainsEncyclopedia,
  onStartMaritimeQuiz,
  onOpenMaritimeEncyclopedia,
  onStartDesertsIslandsQuiz,
  onOpenDesertsIslandsEncyclopedia,
  onStartCurrenciesQuiz,
  onOpenCurrenciesEncyclopedia,
  onStartHistoryQuiz,
  onOpenHistoryEncyclopedia,
  onStartScienceQuiz,
  onOpenScienceEncyclopedia,
  onStartAnatomyQuiz,
  onOpenAnatomyEncyclopedia,
  onStartSqliteQuiz,
  onOpenSqliteExplorer,
  onResetProgress,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<CategoryTab>('All');
  const [selectedContinent, setSelectedContinent] = useState<Region>('All');
  const [sqliteStats, setSqliteStats] = useState<SqliteTriviaStats | null>(null);

  useEffect(() => {
    if (selectedCategory !== 'Trivia Bank' || sqliteStats) return;
    fetchTriviaStats()
      .then((d) => setSqliteStats(d))
      .catch(() => {});
  }, [selectedCategory, sqliteStats]);

  const isMasteredRecord = (m?: CountryMastery) =>
    Boolean(m && m.streak >= 2 && m.correctCount > m.incorrectCount);

  const masteredCountries = COUNTRIES_DATA.filter((c) => isMasteredRecord(masteryMap[c.cca2])).length;
  const masteredMap = COUNTRIES_DATA.filter((c) => isMasteredRecord(masteryMap[`map_${c.cca2}`])).length;
  const masteredRivers = RIVERS_DATA.filter((r) => isMasteredRecord(masteryMap[`river_${r.id}`])).length;
  const masteredMountains = MOUNTAINS_DATA.filter((mt) =>
    isMasteredRecord(masteryMap[`mountain_${mt.id}`])
  ).length;
  const masteredMaritime = MARITIME_DATA.filter((mr) =>
    isMasteredRecord(masteryMap[`maritime_${mr.id}`])
  ).length;
  const masteredDesertsIslands = DESERTS_ISLANDS_DATA.filter((di) =>
    isMasteredRecord(masteryMap[`landform_${di.id}`])
  ).length;
  const masteredCurrencies = CURRENCIES_LANGUAGES_DATA.filter((cu) =>
    isMasteredRecord(masteryMap[`currency_${cu.cca2}`])
  ).length;
  const masteredHistory = CIVILIZATIONS_DATA.filter((civ) =>
    isMasteredRecord(masteryMap[`history_${civ.id}`])
  ).length;
  const masteredScience = SCIENCE_ASTRONOMY_DATA.filter((sc) =>
    isMasteredRecord(masteryMap[`science_${sc.id}`])
  ).length;
  const masteredAnatomy = ANATOMY_DATA.filter((an) =>
    isMasteredRecord(masteryMap[`anatomy_${an.id}`])
  ).length;

  const sqliteTotalCount = sqliteStats ? sqliteStats.totalQuestions : 66562;

  const totalMastered =
    masteredCountries +
    masteredMap +
    masteredRivers +
    masteredMountains +
    masteredMaritime +
    masteredDesertsIslands +
    masteredCurrencies +
    masteredHistory +
    masteredScience +
    masteredAnatomy;

  const totalPracticedItems = Object.keys(masteryMap).length;
  const totalAnswers = Object.values(masteryMap).reduce(
    (acc, m) => acc + m.correctCount + m.incorrectCount,
    0
  );
  const totalCorrect = Object.values(masteryMap).reduce((acc, m) => acc + m.correctCount, 0);
  const overallAccuracy = totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0;

  const getModuleConfig = (id: string) => {
    switch (id) {
      case 'countries-capitals-flags':
        return {
          mastered: masteredCountries,
          total: COUNTRIES_DATA.length,
          onQuiz: () => onStartQuiz(selectedContinent),
          onStudy: onOpenAtlas,
          studyLabel: 'Atlas',
          iconBg: 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-400',
          btnBg: 'bg-indigo-600 hover:bg-indigo-500 text-white',
          barBg: 'bg-indigo-500',
        };
      case 'world-map-locations':
        return {
          mastered: masteredMap,
          total: 194,
          onQuiz: () => onStartMapQuiz(selectedContinent),
          onStudy: onOpenMapExplorer,
          studyLabel: 'Explore',
          badge: 'New',
          iconBg: 'bg-sky-500/12 text-sky-600 dark:text-sky-400',
          btnBg: 'bg-sky-600 hover:bg-sky-500 text-white',
          barBg: 'bg-sky-500',
        };
      case 'world-rivers-lakes':
        return {
          mastered: masteredRivers,
          total: RIVERS_DATA.length,
          onQuiz: () => onStartRiversQuiz(selectedContinent),
          onStudy: onOpenRiversEncyclopedia,
          studyLabel: 'Study',
          iconBg: 'bg-cyan-500/12 text-cyan-600 dark:text-cyan-400',
          btnBg: 'bg-cyan-600 hover:bg-cyan-500 text-white',
          barBg: 'bg-cyan-500',
        };
      case 'mountain-ranges-peaks':
        return {
          mastered: masteredMountains,
          total: MOUNTAINS_DATA.length,
          onQuiz: () => onStartMountainsQuiz(selectedContinent),
          onStudy: onOpenMountainsEncyclopedia,
          studyLabel: 'Study',
          iconBg: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
          btnBg: 'bg-emerald-600 hover:bg-emerald-500 text-white',
          barBg: 'bg-emerald-500',
        };
      case 'straits-canals-seas':
        return {
          mastered: masteredMaritime,
          total: MARITIME_DATA.length,
          onQuiz: () => onStartMaritimeQuiz(selectedContinent),
          onStudy: onOpenMaritimeEncyclopedia,
          studyLabel: 'Study',
          iconBg: 'bg-blue-500/12 text-blue-600 dark:text-blue-400',
          btnBg: 'bg-blue-600 hover:bg-blue-500 text-white',
          barBg: 'bg-blue-500',
        };
      case 'deserts-islands':
        return {
          mastered: masteredDesertsIslands,
          total: DESERTS_ISLANDS_DATA.length,
          onQuiz: () => onStartDesertsIslandsQuiz(selectedContinent),
          onStudy: onOpenDesertsIslandsEncyclopedia,
          studyLabel: 'Study',
          iconBg: 'bg-orange-500/12 text-orange-600 dark:text-orange-400',
          btnBg: 'bg-orange-600 hover:bg-orange-500 text-white',
          barBg: 'bg-orange-500',
        };
      case 'currencies-languages':
        return {
          mastered: masteredCurrencies,
          total: CURRENCIES_LANGUAGES_DATA.length,
          onQuiz: () => onStartCurrenciesQuiz(selectedContinent),
          onStudy: onOpenCurrenciesEncyclopedia,
          studyLabel: 'Study',
          iconBg: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
          btnBg: 'bg-amber-600 hover:bg-amber-500 text-white',
          barBg: 'bg-amber-500',
        };
      case 'historical-empires-eras':
        return {
          mastered: masteredHistory,
          total: CIVILIZATIONS_DATA.length,
          onQuiz: () => onStartHistoryQuiz(selectedContinent),
          onStudy: onOpenHistoryEncyclopedia,
          studyLabel: 'Study',
          iconBg: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
          btnBg: 'bg-rose-600 hover:bg-rose-500 text-white',
          barBg: 'bg-rose-500',
        };
      case 'science-astronomy':
        return {
          mastered: masteredScience,
          total: SCIENCE_ASTRONOMY_DATA.length,
          onQuiz: onStartScienceQuiz,
          onStudy: onOpenScienceEncyclopedia,
          studyLabel: 'Study',
          iconBg: 'bg-purple-500/12 text-purple-600 dark:text-purple-400',
          btnBg: 'bg-purple-600 hover:bg-purple-500 text-white',
          barBg: 'bg-purple-500',
        };
      case 'sqlite-trivia-megabank':
        return {
          mastered: history.filter((h) => h.questionType.startsWith('SQLite GK')).length,
          total: sqliteTotalCount,
          onQuiz: () => onStartSqliteQuiz('All', 'All'),
          onStudy: () => onOpenSqliteExplorer('All'),
          studyLabel: 'Browse',
          iconBg: 'bg-violet-500/12 text-violet-600 dark:text-violet-400',
          btnBg: 'bg-violet-600 hover:bg-violet-500 text-white',
          barBg: 'bg-violet-500',
        };
      case 'human-anatomy-systems':
      default:
        return {
          mastered: masteredAnatomy,
          total: ANATOMY_DATA.length,
          onQuiz: () => onStartAnatomyQuiz('All'),
          onStudy: () => onOpenAnatomyEncyclopedia('All'),
          studyLabel: 'Study',
          iconBg: 'bg-teal-500/12 text-teal-600 dark:text-teal-400',
          btnBg: 'bg-teal-600 hover:bg-teal-500 text-white',
          barBg: 'bg-teal-500',
        };
    }
  };

  const filteredModules = KNOWLEDGE_MODULES.filter((mod) => {
    if (selectedCategory === 'All') return true;
    if (selectedCategory === 'Geography') return mod.category === 'Geography';
    if (selectedCategory === 'Science') return mod.category === 'Science';
    if (selectedCategory === 'History & Culture')
      return (
        (mod.category === 'History' || mod.category === 'Culture & Arts') &&
        mod.id !== 'sqlite-trivia-megabank'
      );
    return false;
  });

  const tabs: { id: CategoryTab; label: string }[] = [
    { id: 'All', label: 'All' },
    { id: 'Geography', label: 'Geography' },
    { id: 'History & Culture', label: 'History & Culture' },
    { id: 'Science', label: 'Science' },
    { id: 'Trivia Bank', label: 'Trivia Bank' },
  ];

  return (
    <div className="space-y-8">
      {/* Minimal Header + Inline Stats */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            Practice Modules
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Pick a topic to start practicing or open its study deck.
          </p>
        </div>

        {/* Clean, compact progress strip */}
        <div className="flex items-center gap-4 text-xs font-medium text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-xl px-4 py-2.5 self-start sm:self-auto shadow-xs">
          <div>
            <span className="font-bold text-slate-900 dark:text-white">{totalMastered}</span>{' '}
            mastered
          </div>
          <span className="w-px h-3.5 bg-slate-200 dark:bg-slate-800" />
          <div>
            <span className="font-bold text-emerald-600 dark:text-emerald-400">
              {overallAccuracy}%
            </span>{' '}
            accuracy
          </div>
          {totalPracticedItems > 0 && (
            <>
              <span className="w-px h-3.5 bg-slate-200 dark:bg-slate-800" />
              <button
                onClick={onResetProgress}
                title="Reset progress"
                className="inline-flex items-center gap-1 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="sr-only sm:not-sr-only">Reset</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Category Filter Pills + Optional Continent Bar for Geography */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800/90 pb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {tabs.map((tab) => {
            const active = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setSelectedCategory(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {selectedCategory === 'Geography' && (
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs text-slate-400 dark:text-slate-500 mr-1">Region:</span>
            {REGIONS.map((r) => (
              <button
                key={r}
                onClick={() => setSelectedContinent(r)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                  selectedContinent === r
                    ? 'bg-indigo-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {r}
                {r !== 'All' && (
                  <span className="opacity-70 ml-1">{getCountriesByRegion(r).length}</span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Dedicated Clean Trivia Bank View */}
      {selectedCategory === 'Trivia Bank' ? (
        <div className="space-y-6">
          <div className="rounded-2xl bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-xs">
            <div>
              <div className="flex items-center gap-2 text-violet-600 dark:text-violet-400 text-xs font-semibold uppercase tracking-wider">
                <Database className="w-4 h-4" />
                Offline SQLite Bank
              </div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white mt-1">
                {sqliteTotalCount.toLocaleString()} General Knowledge Questions
              </h2>
            </div>

            <div className="flex items-center gap-2.5">
              <button
                onClick={() => onStartSqliteQuiz('All', 'All')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-sm font-semibold transition cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                Start Quiz
              </button>
              <button
                onClick={() => onOpenSqliteExplorer('All')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold transition cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                Browse
              </button>
            </div>
          </div>

          {/* History Subtopics */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              History Collections
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              {DK_HISTORY_TOPICS.map((item) => (
                <button
                  key={item.sub}
                  onClick={() => onStartSqliteQuiz('History & Politics', item.sub)}
                  className="group p-4 rounded-xl bg-white dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-500/60 text-left transition cursor-pointer flex flex-col justify-between gap-2"
                >
                  <span className="font-semibold text-sm text-slate-900 dark:text-white group-hover:text-violet-600 dark:group-hover:text-violet-300 transition">
                    {item.label}
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center justify-between">
                    {item.count} Qs
                    <ArrowUpRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition" />
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          {sqliteStats && (
            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                By Domain
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {sqliteStats.categories.map((cat) => (
                  <button
                    key={cat.category}
                    onClick={() => onStartSqliteQuiz(cat.category, 'All')}
                    className="group p-4 rounded-xl bg-white dark:bg-slate-900/75 border border-slate-200 dark:border-slate-800 hover:border-violet-400 dark:hover:border-violet-500/60 text-left transition cursor-pointer flex items-center justify-between"
                  >
                    <span className="font-semibold text-sm text-slate-900 dark:text-white truncate pr-2">
                      {cat.category}
                    </span>
                    <span className="text-xs font-mono text-slate-500 dark:text-slate-400 shrink-0">
                      {cat.count.toLocaleString()}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        /* Clean, Airy Module Cards Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredModules.map((mod) => {
            const Icon = ICON_MAP[mod.iconName] || Globe;
            const cfg = getModuleConfig(mod.id);
            const isSqlite = mod.id === 'sqlite-trivia-megabank';
            const pct = isSqlite
              ? 100
              : Math.round((cfg.mastered / Math.max(1, cfg.total)) * 100);

            return (
              <div
                key={mod.id}
                className="group rounded-2xl p-5 bg-white dark:bg-slate-900/80 border border-slate-200/90 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 hover:shadow-md dark:hover:shadow-none transition flex flex-col justify-between gap-5"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${cfg.iconBg}`}>
                      <Icon className="w-5 h-5" />
                    </div>

                    <div className="flex items-center gap-2">
                      {cfg.badge && (
                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-sky-500/15 text-sky-600 dark:text-sky-300">
                          {cfg.badge}
                        </span>
                      )}
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400 tabular-nums">
                        {isSqlite
                          ? `${(cfg.total / 1000).toFixed(1)}k Qs`
                          : `${cfg.mastered}/${cfg.total}`}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-snug">
                      {mod.title}
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>
                </div>

                <div className="space-y-3.5">
                  <div className="w-full h-1 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${cfg.barBg}`}
                      style={{ width: `${Math.max(isSqlite ? 100 : pct, pct > 0 ? 4 : 0)}%` }}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      onClick={cfg.onQuiz}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl font-semibold text-xs transition cursor-pointer ${cfg.btnBg}`}
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      Practice
                    </button>

                    <button
                      onClick={cfg.onStudy}
                      className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-100 dark:bg-slate-800/90 hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-semibold text-xs transition cursor-pointer"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      {cfg.studyLabel}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
