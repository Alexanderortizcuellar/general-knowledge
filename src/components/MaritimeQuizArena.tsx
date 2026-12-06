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
  Compass,
  Navigation,
  MapPin,
  Globe,
  Anchor,
  Shuffle,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { REGIONS, isAnswerMatch } from '../data/countriesData';
import { getMaritimeByRegion } from '../data/maritimeData';
import type { CountryMastery, QuizFormat, Region } from '../types/geography';
import type {
  MaritimeData,
  MaritimeQuizConfig,
  MaritimeQuizQuestion,
  MaritimeQuizQuestionType,
} from '../types/maritime';
import { generateMaritimeQuizQuestions } from '../utils/maritimeQuizGenerator';
import { CountryFlag } from './CountryFlag';

interface MaritimeQuizArenaProps {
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

const MARITIME_QUESTION_TYPES: {
  id: MaritimeQuizQuestionType;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'waterway-to-connected-waters',
    title: 'Strait / Canal → Connected Seas',
    subtitle: 'Identify which two seas, gulfs, or oceans a strait or canal connects',
    icon: Navigation,
  },
  {
    id: 'waterway-to-separated-lands',
    title: 'Strait → Divided Landmasses',
    subtitle: 'Identify which two peninsulas, islands, or continents a strait separates',
    icon: MapPin,
  },
  {
    id: 'waters-to-waterway',
    title: 'Seas & Landmasses → Strait/Canal',
    subtitle: 'Given the connected seas and divided landmasses, name the strait or canal',
    icon: Compass,
  },
  {
    id: 'waterway-to-country',
    title: 'Waterway → Bordering Country',
    subtitle: 'Match the strategic chokepoint, canal, or marginal sea to its primary nation',
    icon: Globe,
  },
  {
    id: 'clue-to-waterway',
    title: 'Geopolitical Clues → Waterway',
    subtitle: 'Identify the strait, canal, or sea from its shipping history and geography',
    icon: Anchor,
  },
  {
    id: 'mixed',
    title: 'Mixed Maritime Challenge',
    subtitle: 'Dynamic blend of straits, ship canals, connected seas, and chokepoints',
    icon: Shuffle,
  },
];

interface MissedMaritimeRecord {
  question: MaritimeQuizQuestion;
  userAnswer: string;
  correctAnswer: string;
}

export const MaritimeQuizArena: React.FC<MaritimeQuizArenaProps> = ({
  initialRegion = 'All',
  masteryMap,
  onRecordAnswer,
  onRecordSession,
  onSwitchToEncyclopedia,
}) => {
  const [config, setConfig] = useState<MaritimeQuizConfig>({
    questionType: 'mixed',
    format: 'multiple-choice',
    region: initialRegion,
    length: 10,
    onlyNeedsPractice: false,
  });

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<MaritimeQuizQuestion[]>([]);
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
  const [missedRecords, setMissedRecords] = useState<MissedMaritimeRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  const startNewQuiz = (customQuestions?: MaritimeQuizQuestion[]) => {
    const generated = customQuestions ?? generateMaritimeQuizQuestions(config, masteryMap);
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

  const getExpectedAnswerLabel = (q: MaritimeQuizQuestion): string => {
    switch (q.type) {
      case 'waterway-to-connected-waters':
        return q.targetMaritime.connectsWaters;
      case 'waterway-to-separated-lands':
        return q.targetMaritime.separatesLandmasses;
      case 'waterway-to-country':
        return q.targetMaritime.primaryCountry;
      case 'waters-to-waterway':
      case 'clue-to-waterway':
        return q.targetMaritime.name;
    }
  };

  const getOptionLabel = (q: MaritimeQuizQuestion, option: MaritimeData): string => {
    switch (q.type) {
      case 'waterway-to-connected-waters':
        return option.connectsWaters;
      case 'waterway-to-separated-lands':
        return option.separatesLandmasses;
      case 'waterway-to-country':
        return option.primaryCountry;
      case 'waters-to-waterway':
      case 'clue-to-waterway':
        return option.name;
    }
  };

  const handleOptionSelect = (option: MaritimeData) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = option.id === currentQuestion.targetMaritime.id;
    setSelectedOptionId(option.id);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`maritime_${currentQuestion.targetMaritime.id}`, correct);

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
      case 'waterway-to-connected-waters':
        acceptedList = [
          currentQuestion.targetMaritime.connectsWaters,
          ...currentQuestion.targetMaritime.acceptedWaters,
        ];
        break;
      case 'waterway-to-separated-lands':
        acceptedList = [
          currentQuestion.targetMaritime.separatesLandmasses,
          ...currentQuestion.targetMaritime.acceptedLandmasses,
        ];
        break;
      case 'waterway-to-country':
        acceptedList = [
          currentQuestion.targetMaritime.primaryCountry,
          ...currentQuestion.targetMaritime.countries,
        ];
        break;
      case 'waters-to-waterway':
      case 'clue-to-waterway':
        acceptedList = [
          currentQuestion.targetMaritime.name,
          ...currentQuestion.targetMaritime.altNames,
        ];
        break;
    }

    const correct = isAnswerMatch(typedInput, acceptedList);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`maritime_${currentQuestion.targetMaritime.id}`, correct);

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
    onRecordAnswer(`maritime_${currentQuestion.targetMaritime.id}`, false);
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
        questionType: `Maritime: ${config.questionType}`,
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
    const regionPoolCount = getMaritimeByRegion(config.region).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Geography Module 04 • Straits, Canals & Marginal Seas
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Configure Your Maritime Chokepoints Quiz
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Test your knowledge of strategic global straits, ship canals, connected seas, and divided landmasses.
              </p>
            </div>
            <button
              onClick={onSwitchToEncyclopedia}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer self-start"
            >
              <BookOpen className="w-4 h-4 text-blue-400" />
              Study Maritime Deck First
            </button>
          </div>

          {/* 1. Question Type */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              1. Select Maritime Question Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MARITIME_QUESTION_TYPES.map((opt) => {
                const Icon = opt.icon;
                const active = config.questionType === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        questionType: opt.id,
                      }))
                    }
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-blue-600/15 border-blue-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`p-2 rounded-lg ${
                          active ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {active && (
                        <span className="text-[11px] font-semibold text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded-full">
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
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <LayoutGrid className="w-4 h-4 text-blue-400" />
                    Multiple Choice
                  </div>
                  <p className="text-xs text-slate-400 mt-1">4 smart options</p>
                </button>

                <button
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'typing' }))}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    config.format === 'typing'
                      ? 'bg-blue-600/15 border-blue-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    Typing Recall
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Type strait, canal, or sea</p>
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
                          ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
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
                const count = getMaritimeByRegion(region).length;
                const active = config.region === region;
                return (
                  <button
                    key={region}
                    onClick={() => setConfig((prev) => ({ ...prev, region }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-blue-600 border-blue-500 text-white shadow-sm'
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
                className="w-4 h-4 rounded accent-blue-500"
              />
              <span>Prioritize unpracticed or previously missed waterways</span>
            </label>

            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-base shadow-lg shadow-blue-950/60 transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Launch Maritime Quiz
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
          <div className="w-16 h-16 rounded-2xl bg-blue-500/15 border border-blue-500/30 flex items-center justify-center mx-auto text-blue-400">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Maritime Chokepoints Session Complete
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition cursor-pointer"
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
                Retry {missedRecords.length} Missed Waterways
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
            <h3 className="text-lg font-bold text-white">Review Missed Waterways</h3>
            <div className="divide-y divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <CountryFlag
                      cca2={rec.question.targetMaritime.primaryCountryCca2}
                      countryName={rec.question.targetMaritime.primaryCountry}
                      size="sm"
                    />
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {rec.question.targetMaritime.name} ({rec.question.targetMaritime.category})
                      </div>
                      <div className="text-xs text-slate-400">
                        Connects: <strong className="text-slate-200">{rec.question.targetMaritime.connectsWaters}</strong>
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
  const target = currentQuestion.targetMaritime;

  const renderPromptHeader = () => {
    switch (currentQuestion.type) {
      case 'waterway-to-connected-waters':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-xs font-semibold text-blue-300">
              {target.category} • {target.region}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Connected Seas & Oceans
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Which bodies of water are connected by the <span className="text-blue-400">{target.name}</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Separates / Borders: {target.separatesLandmasses}
              </p>
            </div>
          </div>
        );

      case 'waterway-to-separated-lands':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-xs font-semibold text-blue-300">
              {target.category} • Connects: {target.connectsWaters}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Divided Landmasses & Peninsulas
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Which landmasses or islands are separated by the <span className="text-blue-400">{target.name}</span>?
              </h3>
            </div>
          </div>
        );

      case 'waters-to-waterway':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="flex items-center gap-2">
              <CountryFlag
                cca2={target.primaryCountryCca2}
                countryName={target.primaryCountry}
                size="sm"
              />
              <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-xs font-semibold text-blue-300">
                {target.category} • {target.subregion}
              </span>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-blue-400">
                Seas & Landmasses → Chokepoint
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1 max-w-2xl">
                Which {target.category.toLowerCase()} connects{' '}
                <span className="text-blue-300">{target.connectsWaters}</span> and separates{' '}
                <span className="text-emerald-300">{target.separatesLandmasses}</span>?
              </h3>
            </div>
          </div>
        );

      case 'waterway-to-country':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-xs font-semibold text-blue-300">
              {target.category} • {target.connectsWaters}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Bordering / Controlling Nation
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Which country borders or controls the <span className="text-blue-400">{target.name}</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                {target.subregion}
              </p>
            </div>
          </div>
        );

      case 'clue-to-waterway':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="flex items-center gap-2">
              <CountryFlag
                cca2={target.primaryCountryCca2}
                countryName={target.primaryCountry}
                size="sm"
              />
              <span className="px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/30 text-xs font-semibold text-blue-300">
                {target.category} • {target.region}
              </span>
            </div>
            <div className="max-w-2xl space-y-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-blue-400">
                Identify the Maritime Chokepoint / Sea from Clues
              </span>
              <p className="text-base sm:text-lg text-slate-200 font-medium bg-slate-950/70 border border-slate-800 rounded-xl p-4 leading-relaxed">
                “{target.notableFact}”
              </p>
              <p className="text-xs text-slate-400">
                Bordering countries: <strong className="text-slate-200">{target.countries.join(', ')}</strong>
              </p>
            </div>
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
          className="h-full bg-blue-500 transition-all duration-300"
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
                'bg-slate-950/70 border-slate-800 hover:border-blue-500/60 hover:bg-slate-900 text-slate-100';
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
                    {currentQuestion.type === 'waterway-to-country' && (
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
                      {isSubmitted && (
                        <div className="text-xs opacity-75 truncate mt-0.5">
                          {option.name} ({option.primaryCountry})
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
                currentQuestion.type === 'waterway-to-connected-waters'
                  ? 'Type the connected sea or ocean...'
                  : currentQuestion.type === 'waterway-to-separated-lands'
                  ? 'Type the separated landmass or country...'
                  : currentQuestion.type === 'waterway-to-country'
                  ? 'Type a bordering country...'
                  : 'Type the strait, canal, or sea name...'
              }
              className={`w-full px-4 py-3.5 rounded-xl bg-slate-950 border-2 text-base text-white placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-700 focus:border-blue-500'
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
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition cursor-pointer"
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
                  <strong>{target.name}</strong> • Connects: <strong>{target.connectsWaters}</strong> • Separates:{' '}
                  <strong>{target.separatesLandmasses}</strong>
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
