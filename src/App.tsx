import { Suspense, lazy, useState } from 'react';
import {
  Globe,
  MapPin,
  Play,
  BookOpen,
  Waves,
  Mountain,
  Compass,
  Coins,
  Landmark,
  Sun,
  Moon,
  Atom,
  HeartPulse,
  Database,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import { ModulesHub } from './components/ModulesHub';
import type { MapRegion } from './data/worldMapData';
import { useProgressStorage } from './hooks/useProgressStorage';
import { useTheme } from './hooks/useTheme';
import type { BodySystem } from './types/anatomy';
import type { Region } from './types/geography';
import type { ScienceCategory } from './types/science';

// Code-split every module so the initial page load stays tiny and heavy data
// (world-atlas 50m TopoJSON, encyclopedias, quiz engines) only loads on demand.
const QuizArena = lazy(() =>
  import('./components/QuizArena').then((m) => ({ default: m.QuizArena }))
);
const AtlasExplorer = lazy(() =>
  import('./components/AtlasExplorer').then((m) => ({ default: m.AtlasExplorer }))
);
const MapLocationsQuizArena = lazy(() =>
  import('./components/MapLocationsQuizArena').then((m) => ({
    default: m.MapLocationsQuizArena,
  }))
);
const MapLocationsExplorer = lazy(() =>
  import('./components/MapLocationsExplorer').then((m) => ({
    default: m.MapLocationsExplorer,
  }))
);
const RiversQuizArena = lazy(() =>
  import('./components/RiversQuizArena').then((m) => ({ default: m.RiversQuizArena }))
);
const RiversExplorer = lazy(() =>
  import('./components/RiversExplorer').then((m) => ({ default: m.RiversExplorer }))
);
const MountainsQuizArena = lazy(() =>
  import('./components/MountainsQuizArena').then((m) => ({ default: m.MountainsQuizArena }))
);
const MountainsExplorer = lazy(() =>
  import('./components/MountainsExplorer').then((m) => ({ default: m.MountainsExplorer }))
);
const MaritimeQuizArena = lazy(() =>
  import('./components/MaritimeQuizArena').then((m) => ({ default: m.MaritimeQuizArena }))
);
const MaritimeExplorer = lazy(() =>
  import('./components/MaritimeExplorer').then((m) => ({ default: m.MaritimeExplorer }))
);
const DesertsIslandsQuizArena = lazy(() =>
  import('./components/DesertsIslandsQuizArena').then((m) => ({
    default: m.DesertsIslandsQuizArena,
  }))
);
const DesertsIslandsExplorer = lazy(() =>
  import('./components/DesertsIslandsExplorer').then((m) => ({
    default: m.DesertsIslandsExplorer,
  }))
);
const CurrenciesQuizArena = lazy(() =>
  import('./components/CurrenciesQuizArena').then((m) => ({ default: m.CurrenciesQuizArena }))
);
const CurrenciesExplorer = lazy(() =>
  import('./components/CurrenciesExplorer').then((m) => ({ default: m.CurrenciesExplorer }))
);
const HistoryQuizArena = lazy(() =>
  import('./components/HistoryQuizArena').then((m) => ({ default: m.HistoryQuizArena }))
);
const HistoryExplorer = lazy(() =>
  import('./components/HistoryExplorer').then((m) => ({ default: m.HistoryExplorer }))
);
const ScienceQuizArena = lazy(() =>
  import('./components/ScienceQuizArena').then((m) => ({ default: m.ScienceQuizArena }))
);
const ScienceExplorer = lazy(() =>
  import('./components/ScienceExplorer').then((m) => ({ default: m.ScienceExplorer }))
);
const AnatomyQuizArena = lazy(() =>
  import('./components/AnatomyQuizArena').then((m) => ({ default: m.AnatomyQuizArena }))
);
const AnatomyExplorer = lazy(() =>
  import('./components/AnatomyExplorer').then((m) => ({ default: m.AnatomyExplorer }))
);
const SqliteTriviaQuizArena = lazy(() =>
  import('./components/SqliteTriviaQuizArena').then((m) => ({
    default: m.SqliteTriviaQuizArena,
  }))
);
const SqliteTriviaExplorer = lazy(() =>
  import('./components/SqliteTriviaExplorer').then((m) => ({
    default: m.SqliteTriviaExplorer,
  }))
);

function toInitialMapRegion(region?: Region): MapRegion {
  if (!region || region === 'All') return 'Europe';
  if (region === 'Americas') return 'South America';
  return region;
}

type ActiveTab =
  | 'hub'
  | 'quiz'
  | 'atlas'
  | 'map-quiz'
  | 'map-atlas'
  | 'rivers-quiz'
  | 'rivers-atlas'
  | 'mountains-quiz'
  | 'mountains-atlas'
  | 'maritime-quiz'
  | 'maritime-atlas'
  | 'deserts-islands-quiz'
  | 'deserts-islands-atlas'
  | 'currencies-quiz'
  | 'currencies-atlas'
  | 'history-quiz'
  | 'history-atlas'
  | 'science-quiz'
  | 'science-atlas'
  | 'anatomy-quiz'
  | 'anatomy-atlas'
  | 'sqlite-quiz'
  | 'sqlite-atlas';

const MODULE_META: Record<
  Exclude<ActiveTab, 'hub'>,
  {
    title: string;
    quizTab: ActiveTab;
    studyTab: ActiveTab;
    studyLabel?: string;
    accentBg: string;
    icon: React.FC<{ className?: string }>;
  }
> = {
  quiz: {
    title: 'Countries & Flags',
    quizTab: 'quiz',
    studyTab: 'atlas',
    studyLabel: 'Atlas',
    accentBg: 'bg-indigo-600',
    icon: Globe,
  },
  atlas: {
    title: 'Countries & Flags',
    quizTab: 'quiz',
    studyTab: 'atlas',
    studyLabel: 'Atlas',
    accentBg: 'bg-indigo-600',
    icon: Globe,
  },
  'map-quiz': {
    title: 'Countries by Location',
    quizTab: 'map-quiz',
    studyTab: 'map-atlas',
    studyLabel: 'Explore Map',
    accentBg: 'bg-sky-600',
    icon: MapPin,
  },
  'map-atlas': {
    title: 'Countries by Location',
    quizTab: 'map-quiz',
    studyTab: 'map-atlas',
    studyLabel: 'Explore Map',
    accentBg: 'bg-sky-600',
    icon: MapPin,
  },
  'rivers-quiz': {
    title: 'World Rivers',
    quizTab: 'rivers-quiz',
    studyTab: 'rivers-atlas',
    accentBg: 'bg-cyan-600',
    icon: Waves,
  },
  'rivers-atlas': {
    title: 'World Rivers',
    quizTab: 'rivers-quiz',
    studyTab: 'rivers-atlas',
    accentBg: 'bg-cyan-600',
    icon: Waves,
  },
  'mountains-quiz': {
    title: 'Mountains & Peaks',
    quizTab: 'mountains-quiz',
    studyTab: 'mountains-atlas',
    accentBg: 'bg-emerald-600',
    icon: Mountain,
  },
  'mountains-atlas': {
    title: 'Mountains & Peaks',
    quizTab: 'mountains-quiz',
    studyTab: 'mountains-atlas',
    accentBg: 'bg-emerald-600',
    icon: Mountain,
  },
  'maritime-quiz': {
    title: 'Straits & Seas',
    quizTab: 'maritime-quiz',
    studyTab: 'maritime-atlas',
    accentBg: 'bg-blue-600',
    icon: Compass,
  },
  'maritime-atlas': {
    title: 'Straits & Seas',
    quizTab: 'maritime-quiz',
    studyTab: 'maritime-atlas',
    accentBg: 'bg-blue-600',
    icon: Compass,
  },
  'deserts-islands-quiz': {
    title: 'Deserts & Islands',
    quizTab: 'deserts-islands-quiz',
    studyTab: 'deserts-islands-atlas',
    accentBg: 'bg-orange-600',
    icon: Sun,
  },
  'deserts-islands-atlas': {
    title: 'Deserts & Islands',
    quizTab: 'deserts-islands-quiz',
    studyTab: 'deserts-islands-atlas',
    accentBg: 'bg-orange-600',
    icon: Sun,
  },
  'currencies-quiz': {
    title: 'Currencies & Languages',
    quizTab: 'currencies-quiz',
    studyTab: 'currencies-atlas',
    accentBg: 'bg-amber-600',
    icon: Coins,
  },
  'currencies-atlas': {
    title: 'Currencies & Languages',
    quizTab: 'currencies-quiz',
    studyTab: 'currencies-atlas',
    accentBg: 'bg-amber-600',
    icon: Coins,
  },
  'history-quiz': {
    title: 'Civilizations & Empires',
    quizTab: 'history-quiz',
    studyTab: 'history-atlas',
    accentBg: 'bg-rose-600',
    icon: Landmark,
  },
  'history-atlas': {
    title: 'Civilizations & Empires',
    quizTab: 'history-quiz',
    studyTab: 'history-atlas',
    accentBg: 'bg-rose-600',
    icon: Landmark,
  },
  'science-quiz': {
    title: 'Science & Astronomy',
    quizTab: 'science-quiz',
    studyTab: 'science-atlas',
    accentBg: 'bg-purple-600',
    icon: Atom,
  },
  'science-atlas': {
    title: 'Science & Astronomy',
    quizTab: 'science-quiz',
    studyTab: 'science-atlas',
    accentBg: 'bg-purple-600',
    icon: Atom,
  },
  'anatomy-quiz': {
    title: 'Human Body',
    quizTab: 'anatomy-quiz',
    studyTab: 'anatomy-atlas',
    accentBg: 'bg-teal-600',
    icon: HeartPulse,
  },
  'anatomy-atlas': {
    title: 'Human Body',
    quizTab: 'anatomy-quiz',
    studyTab: 'anatomy-atlas',
    accentBg: 'bg-teal-600',
    icon: HeartPulse,
  },
  'sqlite-quiz': {
    title: 'Trivia Bank',
    quizTab: 'sqlite-quiz',
    studyTab: 'sqlite-atlas',
    studyLabel: 'Browse',
    accentBg: 'bg-violet-600',
    icon: Database,
  },
  'sqlite-atlas': {
    title: 'Trivia Bank',
    quizTab: 'sqlite-quiz',
    studyTab: 'sqlite-atlas',
    studyLabel: 'Browse',
    accentBg: 'bg-violet-600',
    icon: Database,
  },
};

const ModuleLoader = () => (
  <div className="flex items-center justify-center py-24 text-slate-500 dark:text-slate-400 gap-2.5 text-sm font-medium">
    <Loader2 className="w-5 h-5 animate-spin text-indigo-500" />
    Loading module...
  </div>
);

export function App() {
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<ActiveTab>('hub');
  const [quizRegion, setQuizRegion] = useState<Region>('All');
  const [mapRegion, setMapRegion] = useState<MapRegion>('Europe');
  const [riversRegion, setRiversRegion] = useState<Region>('All');
  const [mountainsRegion, setMountainsRegion] = useState<Region>('All');
  const [maritimeRegion, setMaritimeRegion] = useState<Region>('All');
  const [desertsIslandsRegion, setDesertsIslandsRegion] = useState<Region>('All');
  const [currenciesRegion, setCurrenciesRegion] = useState<Region>('All');
  const [historyRegion, setHistoryRegion] = useState<Region>('All');
  const [scienceCategory, setScienceCategory] = useState<'All' | ScienceCategory>('All');
  const [anatomySystem, setAnatomySystem] = useState<'All' | BodySystem>('All');
  const [sqliteCategory, setSqliteCategory] = useState<string>('All');
  const [sqliteSubcategory, setSqliteSubcategory] = useState<string>('All');

  const { masteryMap, history, recordAnswer, recordQuizSession, resetProgress } =
    useProgressStorage();

  const handleStartQuizWithRegion = (region: Region = 'All') => {
    setQuizRegion(region);
    setActiveTab('quiz');
  };

  const handleStartMapQuizFromHub = (region: Region = 'All') => {
    setMapRegion(toInitialMapRegion(region));
    setActiveTab('map-quiz');
  };

  const handleStartMapQuizWithMapRegion = (region: MapRegion) => {
    setMapRegion(region);
    setActiveTab('map-quiz');
  };

  const handleStartRiversQuizWithRegion = (region: Region = 'All') => {
    setRiversRegion(region);
    setActiveTab('rivers-quiz');
  };

  const handleStartMountainsQuizWithRegion = (region: Region = 'All') => {
    setMountainsRegion(region);
    setActiveTab('mountains-quiz');
  };

  const handleStartMaritimeQuizWithRegion = (region: Region = 'All') => {
    setMaritimeRegion(region);
    setActiveTab('maritime-quiz');
  };

  const handleStartDesertsIslandsQuizWithRegion = (region: Region = 'All') => {
    setDesertsIslandsRegion(region);
    setActiveTab('deserts-islands-quiz');
  };

  const handleStartCurrenciesQuizWithRegion = (region: Region = 'All') => {
    setCurrenciesRegion(region);
    setActiveTab('currencies-quiz');
  };

  const handleStartHistoryQuizWithRegion = (region: Region = 'All') => {
    setHistoryRegion(region);
    setActiveTab('history-quiz');
  };

  const handleStartScienceQuizWithCategory = (category: 'All' | ScienceCategory = 'All') => {
    setScienceCategory(category);
    setActiveTab('science-quiz');
  };

  const handleStartAnatomyQuizWithSystem = (systemFilter: 'All' | BodySystem = 'All') => {
    setAnatomySystem(systemFilter);
    setActiveTab('anatomy-quiz');
  };

  const handleOpenAnatomyDeckWithSystem = (systemFilter: 'All' | BodySystem = 'All') => {
    setAnatomySystem(systemFilter);
    setActiveTab('anatomy-atlas');
  };

  const handleStartSqliteQuiz = (category = 'All', subcategory = 'All') => {
    setSqliteCategory(category);
    setSqliteSubcategory(subcategory);
    setActiveTab('sqlite-quiz');
  };

  const handleOpenSqliteExplorer = (category = 'All') => {
    setSqliteCategory(category);
    setActiveTab('sqlite-atlas');
  };

  const currentModuleMeta = activeTab !== 'hub' ? MODULE_META[activeTab] : null;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col transition-colors duration-200">
      {/* Minimal, Uncluttered Top Bar */}
      <header className="sticky top-0 z-40 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-3">
          {/* Left: Brand or Back + Module Name */}
          <div className="flex items-center gap-3 min-w-0">
            {currentModuleMeta ? (
              <button
                onClick={() => setActiveTab('hub')}
                className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer shrink-0"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline">Modules</span>
              </button>
            ) : (
              <button
                onClick={() => setActiveTab('hub')}
                className="flex items-center gap-2.5 text-left group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-xs">
                  <Globe className="w-4 h-4" />
                </div>
                <span className="font-extrabold text-base tracking-tight text-slate-900 dark:text-white">
                  OMNIS
                </span>
              </button>
            )}

            {currentModuleMeta && (
              <>
                <span className="text-slate-300 dark:text-slate-700">/</span>
                <span className="font-bold text-sm text-slate-900 dark:text-white truncate">
                  {currentModuleMeta.title}
                </span>
              </>
            )}
          </div>

          {/* Right: Practice/Study Toggle + Theme Switcher */}
          <div className="flex items-center gap-2 shrink-0">
            {currentModuleMeta && (
              <div className="flex items-center bg-slate-100 dark:bg-slate-900 p-1 rounded-xl border border-slate-200 dark:border-slate-800">
                <button
                  onClick={() => setActiveTab(currentModuleMeta.quizTab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    activeTab === currentModuleMeta.quizTab
                      ? `${currentModuleMeta.accentBg} text-white shadow-xs`
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <Play className="w-3 h-3 fill-current" />
                  Practice
                </button>
                <button
                  onClick={() => setActiveTab(currentModuleMeta.studyTab)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                    activeTab === currentModuleMeta.studyTab
                      ? `${currentModuleMeta.accentBg} text-white shadow-xs`
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  <BookOpen className="w-3 h-3" />
                  {currentModuleMeta.studyLabel ?? 'Study'}
                </button>
              </div>
            )}

            {/* Theme Toggle Button */}
            <button
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-900 hover:bg-slate-200 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white transition cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {activeTab === 'hub' && (
          <ModulesHub
            masteryMap={masteryMap}
            history={history}
            onStartQuiz={handleStartQuizWithRegion}
            onOpenAtlas={() => setActiveTab('atlas')}
            onStartMapQuiz={handleStartMapQuizFromHub}
            onOpenMapExplorer={() => setActiveTab('map-atlas')}
            onStartRiversQuiz={handleStartRiversQuizWithRegion}
            onOpenRiversEncyclopedia={() => setActiveTab('rivers-atlas')}
            onStartMountainsQuiz={handleStartMountainsQuizWithRegion}
            onOpenMountainsEncyclopedia={() => setActiveTab('mountains-atlas')}
            onStartMaritimeQuiz={handleStartMaritimeQuizWithRegion}
            onOpenMaritimeEncyclopedia={() => setActiveTab('maritime-atlas')}
            onStartDesertsIslandsQuiz={handleStartDesertsIslandsQuizWithRegion}
            onOpenDesertsIslandsEncyclopedia={() => setActiveTab('deserts-islands-atlas')}
            onStartCurrenciesQuiz={handleStartCurrenciesQuizWithRegion}
            onOpenCurrenciesEncyclopedia={() => setActiveTab('currencies-atlas')}
            onStartHistoryQuiz={handleStartHistoryQuizWithRegion}
            onOpenHistoryEncyclopedia={() => setActiveTab('history-atlas')}
            onStartScienceQuiz={() => handleStartScienceQuizWithCategory('All')}
            onOpenScienceEncyclopedia={() => setActiveTab('science-atlas')}
            onStartAnatomyQuiz={handleStartAnatomyQuizWithSystem}
            onOpenAnatomyEncyclopedia={handleOpenAnatomyDeckWithSystem}
            onStartSqliteQuiz={handleStartSqliteQuiz}
            onOpenSqliteExplorer={handleOpenSqliteExplorer}
            onResetProgress={resetProgress}
          />
        )}

        {activeTab !== 'hub' && (
          <Suspense fallback={<ModuleLoader />}>
            {activeTab === 'quiz' && (
              <QuizArena
                key={quizRegion}
                initialRegion={quizRegion}
                masteryMap={masteryMap}
                onRecordAnswer={recordAnswer}
                onRecordSession={recordQuizSession}
                onSwitchToAtlas={() => setActiveTab('atlas')}
              />
            )}

            {activeTab === 'map-quiz' && (
              <MapLocationsQuizArena
                key={mapRegion}
                initialRegion={mapRegion}
                masteryMap={masteryMap}
                onRecordAnswer={recordAnswer}
                onRecordSession={recordQuizSession}
                onSwitchToExplorer={() => setActiveTab('map-atlas')}
              />
            )}

            {activeTab === 'map-atlas' && (
              <MapLocationsExplorer
                masteryMap={masteryMap}
                onStartRegionPractice={handleStartMapQuizWithMapRegion}
              />
            )}

            {/* Legacy Modules wrapped in theme-adapt for crisp light & dark mode support */}
            {activeTab !== 'quiz' &&
              activeTab !== 'map-quiz' &&
              activeTab !== 'map-atlas' && (
                <div className="theme-adapt">
                  {activeTab === 'atlas' && (
                    <AtlasExplorer
                      masteryMap={masteryMap}
                      onStartRegionQuiz={handleStartQuizWithRegion}
                    />
                  )}

                  {activeTab === 'rivers-quiz' && (
                    <RiversQuizArena
                      key={riversRegion}
                      initialRegion={riversRegion}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('rivers-atlas')}
                    />
                  )}

                  {activeTab === 'rivers-atlas' && (
                    <RiversExplorer
                      masteryMap={masteryMap}
                      onStartRegionQuiz={handleStartRiversQuizWithRegion}
                    />
                  )}

                  {activeTab === 'mountains-quiz' && (
                    <MountainsQuizArena
                      key={mountainsRegion}
                      initialRegion={mountainsRegion}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('mountains-atlas')}
                    />
                  )}

                  {activeTab === 'mountains-atlas' && (
                    <MountainsExplorer
                      masteryMap={masteryMap}
                      onStartRegionQuiz={handleStartMountainsQuizWithRegion}
                    />
                  )}

                  {activeTab === 'maritime-quiz' && (
                    <MaritimeQuizArena
                      key={maritimeRegion}
                      initialRegion={maritimeRegion}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('maritime-atlas')}
                    />
                  )}

                  {activeTab === 'maritime-atlas' && (
                    <MaritimeExplorer
                      masteryMap={masteryMap}
                      onStartRegionQuiz={handleStartMaritimeQuizWithRegion}
                    />
                  )}

                  {activeTab === 'deserts-islands-quiz' && (
                    <DesertsIslandsQuizArena
                      key={desertsIslandsRegion}
                      initialRegion={desertsIslandsRegion}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('deserts-islands-atlas')}
                    />
                  )}

                  {activeTab === 'deserts-islands-atlas' && (
                    <DesertsIslandsExplorer
                      masteryMap={masteryMap}
                      onStartRegionQuiz={handleStartDesertsIslandsQuizWithRegion}
                    />
                  )}

                  {activeTab === 'currencies-quiz' && (
                    <CurrenciesQuizArena
                      key={currenciesRegion}
                      initialRegion={currenciesRegion}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('currencies-atlas')}
                    />
                  )}

                  {activeTab === 'currencies-atlas' && (
                    <CurrenciesExplorer
                      masteryMap={masteryMap}
                      onStartRegionQuiz={handleStartCurrenciesQuizWithRegion}
                    />
                  )}

                  {activeTab === 'history-quiz' && (
                    <HistoryQuizArena
                      key={historyRegion}
                      initialRegion={historyRegion}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('history-atlas')}
                    />
                  )}

                  {activeTab === 'history-atlas' && (
                    <HistoryExplorer
                      masteryMap={masteryMap}
                      onStartRegionQuiz={handleStartHistoryQuizWithRegion}
                    />
                  )}

                  {activeTab === 'science-quiz' && (
                    <ScienceQuizArena
                      key={scienceCategory}
                      initialCategory={scienceCategory}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('science-atlas')}
                    />
                  )}

                  {activeTab === 'science-atlas' && (
                    <ScienceExplorer
                      masteryMap={masteryMap}
                      onStartQuiz={handleStartScienceQuizWithCategory}
                    />
                  )}

                  {activeTab === 'anatomy-quiz' && (
                    <AnatomyQuizArena
                      key={anatomySystem}
                      initialSystem={anatomySystem}
                      masteryMap={masteryMap}
                      onRecordAnswer={recordAnswer}
                      onRecordSession={recordQuizSession}
                      onSwitchToEncyclopedia={() => setActiveTab('anatomy-atlas')}
                    />
                  )}

                  {activeTab === 'anatomy-atlas' && (
                    <AnatomyExplorer
                      key={anatomySystem}
                      initialSystem={anatomySystem}
                      masteryMap={masteryMap}
                      onStartQuiz={handleStartAnatomyQuizWithSystem}
                    />
                  )}

                  {activeTab === 'sqlite-quiz' && (
                    <SqliteTriviaQuizArena
                      key={`${sqliteCategory}-${sqliteSubcategory}`}
                      initialCategory={sqliteCategory}
                      initialSubcategory={sqliteSubcategory}
                      onRecordSession={recordQuizSession}
                      onSwitchToExplorer={handleOpenSqliteExplorer}
                    />
                  )}

                  {activeTab === 'sqlite-atlas' && (
                    <SqliteTriviaExplorer
                      key={sqliteCategory}
                      initialCategory={sqliteCategory}
                      onStartQuiz={handleStartSqliteQuiz}
                    />
                  )}
                </div>
              )}
          </Suspense>
        )}
      </main>

      {/* Subtle Minimal Footer */}
      <footer className="border-t border-slate-200/70 dark:border-slate-900 py-4 text-center text-xs text-slate-400 dark:text-slate-600">
        OMNIS · Offline General Knowledge & Interactive Maps
      </footer>
    </div>
  );
}

export default App;
