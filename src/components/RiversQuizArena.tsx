import React, { useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  Flame,
  ArrowRight,
  Waves,
  Navigation,
  Compass,
  Globe,
  Ruler,
  Shuffle,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { REGIONS, isAnswerMatch } from '../data/countriesData';
import { getRiversByRegion } from '../data/riversData';
import type { CountryMastery, QuizFormat, Region } from '../types/geography';
import type {
  RiverData,
  RiverQuizConfig,
  RiverQuizQuestion,
  RiverQuizQuestionType,
} from '../types/rivers';
import { generateRiverQuizQuestions } from '../utils/riverQuizGenerator';
import { CountryFlag } from './CountryFlag';

interface RiversQuizArenaProps {
  initialRegion?: Region;
  masteryMap: Record<string, CountryMastery>;
  onRecordAnswer: (masteryKey: string, isCorrect: boolean) => void;
  onRecordSession: (session: {
    questionType: string;
    format: QuizFormat;
    region: Region;
    score: number;
    total: number;
    durationSeconds: number;
  }) => void;
  onSwitchToEncyclopedia: () => void;
}

const RIVER_QUESTION_TYPES: {
  id: RiverQuizQuestionType;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'river-to-mouth',
    title: 'River → Outflow Sea',
    subtitle: 'Identify which ocean, sea, gulf, or basin a major river empties into',
    icon: Navigation,
  },
  {
    id: 'river-to-country',
    title: 'River → Primary Country',
    subtitle: 'Match the world river to its primary country and riparian basin',
    icon: Globe,
  },
  {
    id: 'city-or-fact-to-river',
    title: 'Cities & Basin Clues → River',
    subtitle: 'Given famous cities, capitals, and geographic clues, identify the river',
    icon: Waves,
  },
  {
    id: 'river-to-source',
    title: 'River → Headwaters Source',
    subtitle: 'Identify the mountain range, glacier, or lake where the river originates',
    icon: Compass,
  },
  {
    id: 'longer-river',
    title: 'Which River is Longest?',
    subtitle: 'Compare 4 world rivers and pick the one with the greatest length (km)',
    icon: Ruler,
  },
  {
    id: 'mixed',
    title: 'Mixed Rivers Challenge',
    subtitle: 'Dynamic blend of outflows, countries, sources, cities, and river lengths',
    icon: Shuffle,
  },
];

interface MissedRiverRecord {
  question: RiverQuizQuestion;
  userAnswer: string;
  correctAnswer: string;
}

export const RiversQuizArena: React.FC<RiversQuizArenaProps> = ({
  initialRegion = 'All',
  masteryMap,
  onRecordAnswer,
  onRecordSession,
  onSwitchToEncyclopedia,
}) => {
  const [config, setConfig] = useState<RiverQuizConfig>({
    questionType: 'mixed',
    format: 'multiple-choice',
    region: initialRegion,
    length: 10,
    onlyNeedsPractice: false,
  });

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<RiverQuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [missedRecords, setMissedRecords] = useState<MissedRiverRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  const startNewQuiz = (customQuestions?: RiverQuizQuestion[]) => {
    const generated = customQuestions ?? generateRiverQuizQuestions(config, masteryMap);
    if (generated.length === 0) return;

    setQuestions(generated);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setBestSessionStreak(0);
    setSelectedOptionId(null);
    setTypedInput('');
    setIsSubmitted(false);
    setWasCorrect(false);
    setMissedRecords([]);
    setStartTime(Date.now());
    setPhase('active');
  };

  useEffect(() => {
    if (phase === 'active' && currentQuestion?.format === 'typing' && !isSubmitted) {
      inputRef.current?.focus();
    }
  }, [phase, currentIndex, currentQuestion, isSubmitted]);

  const getExpectedAnswerLabel = (q: RiverQuizQuestion): string => {
    switch (q.type) {
      case 'river-to-mouth':
        return q.targetRiver.mouth;
      case 'river-to-country':
        return q.targetRiver.primaryCountry;
      case 'river-to-source':
        return q.targetRiver.source;
      case 'city-or-fact-to-river':
      case 'longer-river':
        return `${q.targetRiver.name} (${q.targetRiver.lengthKm.toLocaleString()} km)`;
    }
  };

  const getOptionLabel = (q: RiverQuizQuestion, option: RiverData): string => {
    switch (q.type) {
      case 'river-to-mouth':
        return option.mouth;
      case 'river-to-country':
        return option.primaryCountry;
      case 'river-to-source':
        return option.source;
      case 'city-or-fact-to-river':
      case 'longer-river':
        return option.name;
    }
  };

  const handleOptionSelect = (option: RiverData) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = option.id === currentQuestion.targetRiver.id;
    setSelectedOptionId(option.id);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`river_${currentQuestion.targetRiver.id}`, correct);

    if (correct) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestSessionStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
      setMissedRecords((prev) => [
        ...prev,
        {
          question: currentQuestion,
          userAnswer: getOptionLabel(currentQuestion, option),
          correctAnswer: getExpectedAnswerLabel(currentQuestion),
        },
      ]);
    }
  };

  const handleTypingSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentQuestion) return;

    if (isSubmitted) {
      handleNextQuestion();
      return;
    }

    if (!typedInput.trim()) return;

    let acceptedList: string[] = [];
    switch (currentQuestion.type) {
      case 'river-to-mouth':
        acceptedList = [currentQuestion.targetRiver.mouth, ...currentQuestion.targetRiver.acceptedMouths];
        break;
      case 'river-to-country':
        acceptedList = [
          currentQuestion.targetRiver.primaryCountry,
          ...currentQuestion.targetRiver.countries,
        ];
        break;
      case 'river-to-source':
        acceptedList = [
          currentQuestion.targetRiver.source,
          ...currentQuestion.targetRiver.acceptedSources,
        ];
        break;
      case 'city-or-fact-to-river':
      case 'longer-river':
        acceptedList = [currentQuestion.targetRiver.name, ...currentQuestion.targetRiver.altNames];
        break;
    }

    const correct = isAnswerMatch(typedInput, acceptedList);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`river_${currentQuestion.targetRiver.id}`, correct);

    if (correct) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestSessionStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
      setMissedRecords((prev) => [
        ...prev,
        {
          question: currentQuestion,
          userAnswer: typedInput.trim(),
          correctAnswer: getExpectedAnswerLabel(currentQuestion),
        },
      ]);
    }
  };

  const handleGiveUpTyping = () => {
    if (isSubmitted || !currentQuestion) return;
    setIsSubmitted(true);
    setWasCorrect(false);
    setStreak(0);
    onRecordAnswer(`river_${currentQuestion.targetRiver.id}`, false);
    setMissedRecords((prev) => [
      ...prev,
      {
        question: currentQuestion,
        userAnswer: '(Skipped)',
        correctAnswer: getExpectedAnswerLabel(currentQuestion),
      },
    ]);
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOptionId(null);
      setTypedInput('');
      setIsSubmitted(false);
      setWasCorrect(false);
    } else {
      const duration = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      setElapsedSeconds(duration);
      onRecordSession({
        questionType: `Rivers: ${config.questionType}`,
        format: config.format,
        region: config.region,
        score,
        total: questions.length,
        durationSeconds: duration,
      });
      setPhase('summary');

      if (score / questions.length >= 0.8) {
        try {
          confetti({
            particleCount: 70,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {
          // ignore confetti errors
        }
      }
    }
  };

  useEffect(() => {
    if (phase !== 'active' || !isSubmitted) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNextQuestion();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  // ============================================================================
  // RENDER: SETUP SCREEN
  // ============================================================================
  if (phase === 'setup') {
    const regionPoolCount = getRiversByRegion(config.region).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
                Geography Module 02 • World Rivers
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Configure Your World Rivers Quiz
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Test your knowledge of major global rivers, outflow seas, headwater sources, cities, and lengths.
              </p>
            </div>
            <button
              onClick={onSwitchToEncyclopedia}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer self-start"
            >
              <BookOpen className="w-4 h-4 text-cyan-400" />
              Study Rivers Deck First
            </button>
          </div>

          {/* 1. Question Type */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              1. Select River Question Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {RIVER_QUESTION_TYPES.map((opt) => {
                const Icon = opt.icon;
                const active = config.questionType === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        questionType: opt.id,
                        format: opt.id === 'longer-river' ? 'multiple-choice' : prev.format,
                      }))
                    }
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-cyan-600/15 border-cyan-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`p-2 rounded-lg ${
                          active ? 'bg-cyan-600 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {active && (
                        <span className="text-[11px] font-semibold text-cyan-300 bg-cyan-500/10 px-2 py-0.5 rounded-full">
                          Selected
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="font-semibold text-sm text-white">{opt.title}</div>
                      <div className="text-xs text-slate-400 mt-1 leading-relaxed">
                        {opt.subtitle}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Answer Format & 3. Deck Length */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                2. Answer Format
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'multiple-choice' }))}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    config.format === 'multiple-choice'
                      ? 'bg-cyan-600/15 border-cyan-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <LayoutGrid className="w-4 h-4 text-cyan-400" />
                    Multiple Choice
                  </div>
                  <p className="text-xs text-slate-400 mt-1">4 smart regional options</p>
                </button>

                <button
                  disabled={config.questionType === 'longer-river'}
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'typing' }))}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    config.questionType === 'longer-river'
                      ? 'opacity-40 cursor-not-allowed bg-slate-950/30 border-slate-800'
                      : config.format === 'typing'
                      ? 'bg-cyan-600/15 border-cyan-500 text-white cursor-pointer'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    Typing Recall
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Type river, country, or sea</p>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                3. Number of Questions
              </label>
              <div className="grid grid-cols-4 gap-2.5">
                {([10, 20, 35, 'all'] as const).map((len) => {
                  const active = config.length === len;
                  const label = len === 'all' ? `All (${regionPoolCount})` : `${len}`;
                  return (
                    <button
                      key={len}
                      onClick={() => setConfig((prev) => ({ ...prev, length: len }))}
                      className={`py-3 px-2 rounded-xl border text-center font-semibold text-sm transition cursor-pointer ${
                        active
                          ? 'bg-cyan-600 border-cyan-500 text-white shadow-sm'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Continent Filter */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              4. Region / Continent Filter
            </label>
            <div className="flex flex-wrap gap-2">
              {REGIONS.map((region) => {
                const count = getRiversByRegion(region).length;
                const active = config.region === region;
                return (
                  <button
                    key={region}
                    onClick={() => setConfig((prev) => ({ ...prev, region }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-cyan-600 border-cyan-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {region} <span className="opacity-75 ml-1">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Start CTA */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(config.onlyNeedsPractice)}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, onlyNeedsPractice: e.target.checked }))
                }
                className="w-4 h-4 rounded accent-cyan-500"
              />
              <span>Prioritize unpracticed or previously missed rivers</span>
            </label>

            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-base shadow-lg shadow-cyan-950/60 transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Launch Rivers Quiz
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ============================================================================
  // RENDER: SUMMARY SCREEN
  // ============================================================================
  if (phase === 'summary') {
    const accuracy = questions.length > 0 ? Math.round((score / questions.length) * 100) : 0;

    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center mx-auto text-cyan-400">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-cyan-400">
              World Rivers Session Complete
            </span>
            <h2 className="text-3xl font-bold text-white mt-1">
              You scored {score} / {questions.length} ({accuracy}%)
            </h2>
            <p className="text-slate-400 text-sm mt-1">
              Completed in {elapsedSeconds}s • Best streak: {bestSessionStreak} in a row
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>

            {missedRecords.length > 0 && (
              <button
                onClick={() => startNewQuiz(missedRecords.map((m) => m.question))}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-semibold text-sm transition cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                Retry {missedRecords.length} Missed Rivers
              </button>
            )}

            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition cursor-pointer"
            >
              Change Quiz Settings
            </button>
          </div>
        </div>

        {missedRecords.length > 0 && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Review Missed Rivers</h3>
            <div className="divide-y divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <CountryFlag
                      cca2={rec.question.targetRiver.primaryCountryCca2}
                      countryName={rec.question.targetRiver.primaryCountry}
                      size="sm"
                    />
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {rec.question.targetRiver.name} River ({rec.question.targetRiver.lengthKm.toLocaleString()} km)
                      </div>
                      <div className="text-xs text-slate-400">
                        Outflow: <strong className="text-slate-200">{rec.question.targetRiver.mouth}</strong> • Source:{' '}
                        {rec.question.targetRiver.source}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs sm:text-right">
                    <div className="text-rose-400">Your answer: {rec.userAnswer}</div>
                    <div className="text-emerald-400 font-medium">
                      Correct: {rec.correctAnswer}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  }

  // ============================================================================
  // RENDER: ACTIVE QUIZ QUESTION
  // ============================================================================
  if (!currentQuestion) return null;

  const progressPct = Math.round(((currentIndex + (isSubmitted ? 1 : 0)) / questions.length) * 100);
  const target = currentQuestion.targetRiver;

  const renderPromptHeader = () => {
    switch (currentQuestion.type) {
      case 'river-to-mouth':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs font-semibold text-cyan-300">
              {target.region} • {target.lengthKm.toLocaleString()} km
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Outflow & Drainage Basin
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Into which body of water does the <span className="text-cyan-400">{target.name} River</span> empty?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Flows through: {target.countries.join(', ')}
              </p>
            </div>
          </div>
        );

      case 'river-to-country':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs font-semibold text-cyan-300">
              {target.region} • Outflow: {target.mouth}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Primary Country Identification
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Which country is the primary home of the <span className="text-cyan-400">{target.name} River</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Major cities along its course: {target.majorCities.join(', ')}
              </p>
            </div>
          </div>
        );

      case 'city-or-fact-to-river':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="flex items-center gap-2">
              <CountryFlag
                cca2={target.primaryCountryCca2}
                countryName={target.primaryCountry}
                size="sm"
              />
              <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs font-semibold text-cyan-300">
                {target.region} • {target.subregion}
              </span>
            </div>
            <div className="max-w-2xl space-y-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-cyan-400">
                Identify the World River from Clues
              </span>
              <p className="text-base sm:text-lg text-slate-200 font-medium bg-slate-950/70 border border-slate-800 rounded-xl p-4 leading-relaxed">
                “{target.notableFact}”
              </p>
              <p className="text-xs text-slate-400">
                Cities on its banks: <strong className="text-slate-200">{target.majorCities.join(', ')}</strong> • Empties into:{' '}
                <strong className="text-slate-200">{target.mouth}</strong>
              </p>
            </div>
          </div>
        );

      case 'river-to-source':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-500/30 text-xs font-semibold text-cyan-300">
              {target.region} • Empties into {target.mouth}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
                Headwaters & Source
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Where does the <span className="text-cyan-400">{target.name} River</span> originate?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Primary country: {target.primaryCountry} ({target.lengthKm.toLocaleString()} km)
              </p>
            </div>
          </div>
        );

      case 'longer-river':
        return (
          <div className="flex flex-col items-center text-center space-y-2">
            <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
              River Length Comparison
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white">
              Which of these four world rivers is the <span className="text-amber-400">longest</span>?
            </h3>
            <p className="text-xs text-slate-400">
              Select the river with the greatest total length in kilometers
            </p>
          </div>
        );
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Quiz HUD Bar */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-4">
        <button
          onClick={() => setPhase('setup')}
          className="text-xs font-medium text-slate-400 hover:text-white transition cursor-pointer"
        >
          ← Quit Quiz
        </button>

        <div className="flex items-center gap-4 text-xs font-semibold">
          <span className="text-slate-300">
            Question <strong className="text-white">{currentIndex + 1}</strong> / {questions.length}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
            Score: {score}
          </span>
          <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-300 border border-amber-500/30 flex items-center gap-1">
            <Flame className="w-3.5 h-3.5" />
            Streak: {streak}
          </span>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="w-full h-2 bg-slate-900 rounded-full overflow-hidden border border-slate-800">
        <div
          className="h-full bg-cyan-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
        {renderPromptHeader()}

        {/* Multiple Choice Options */}
        {currentQuestion.format === 'multiple-choice' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQuestion.options.map((option) => {
              const isTarget = option.id === target.id;
              const isSelected = selectedOptionId === option.id;

              let btnStyle =
                'bg-slate-950/70 border-slate-800 hover:border-cyan-500/60 hover:bg-slate-900 text-slate-100';
              if (isSubmitted) {
                if (isTarget) {
                  btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-200';
                } else if (isSelected && !isTarget) {
                  btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-200';
                } else {
                  btnStyle = 'bg-slate-950/40 border-slate-800/60 text-slate-500 opacity-65';
                }
              }

              const mainLabel = getOptionLabel(currentQuestion, option);

              return (
                <button
                  key={option.id}
                  disabled={isSubmitted}
                  onClick={() => handleOptionSelect(option)}
                  className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {(currentQuestion.type === 'river-to-country' ||
                      currentQuestion.type === 'longer-river') && (
                      <CountryFlag
                        cca2={option.primaryCountryCca2}
                        countryName={option.primaryCountry}
                        size="sm"
                      />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm sm:text-base leading-snug">
                        {mainLabel}
                      </div>
                      {isSubmitted && currentQuestion.type === 'longer-river' && (
                        <div className="text-xs font-mono text-cyan-300 mt-0.5">
                          {option.lengthKm.toLocaleString()} km ({option.region})
                        </div>
                      )}
                      {isSubmitted && currentQuestion.type !== 'longer-river' && (
                        <div className="text-xs opacity-75 truncate mt-0.5">
                          {option.name} River ({option.primaryCountry})
                        </div>
                      )}
                    </div>
                  </div>

                  {isSubmitted && isTarget && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  {isSubmitted && isSelected && !isTarget && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Typing Recall Mode */}
        {currentQuestion.format === 'typing' && (
          <form onSubmit={handleTypingSubmit} className="space-y-4 max-w-lg mx-auto">
            <input
              ref={inputRef}
              type="text"
              disabled={isSubmitted}
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={
                currentQuestion.type === 'river-to-mouth'
                  ? 'Type the sea, gulf, or ocean (e.g. Black Sea)...'
                  : currentQuestion.type === 'river-to-country'
                  ? 'Type a country the river flows through...'
                  : currentQuestion.type === 'river-to-source'
                  ? 'Type the source mountain range or lake...'
                  : 'Type the river name (e.g. Danube)...'
              }
              className={`w-full px-4 py-3.5 rounded-xl bg-slate-950 border-2 text-base text-white placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-700 focus:border-cyan-500'
                  : wasCorrect
                  ? 'border-emerald-500 bg-emerald-950/20'
                  : 'border-rose-500 bg-rose-950/20'
              }`}
            />

            {!isSubmitted && (
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleGiveUpTyping}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-slate-400 hover:text-slate-200 bg-slate-800/60 hover:bg-slate-800 transition cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Reveal Answer
                </button>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition cursor-pointer"
                >
                  Check Answer
                </button>
              </div>
            )}
          </form>
        )}

        {/* Post-Submission Feedback Banner */}
        {isSubmitted && (
          <div
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              wasCorrect
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-200'
            }`}
          >
            <div className="flex items-start gap-3">
              {wasCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="text-sm">
                <div className="font-bold">
                  {wasCorrect
                    ? 'Correct!'
                    : `Not quite — Correct answer: ${getExpectedAnswerLabel(currentQuestion)}`}
                </div>
                <div className="text-xs text-slate-300 mt-0.5 leading-relaxed">
                  <strong>{target.name} River</strong> ({target.lengthKm.toLocaleString()} km) • Source:{' '}
                  <strong>{target.source}</strong> → Mouth: <strong>{target.mouth}</strong>
                </div>
              </div>
            </div>

            <button
              onClick={handleNextQuestion}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-950 hover:bg-slate-200 font-semibold text-sm transition cursor-pointer shrink-0"
            >
              {currentIndex + 1 < questions.length ? 'Next Question' : 'See Results'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
