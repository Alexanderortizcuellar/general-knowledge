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
  ArrowLeftRight,
  Flag,
  Building2,
  Globe,
  Shuffle,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { REGIONS, getCountriesByRegion, isAnswerMatch } from '../data/countriesData';
import type {
  CountryData,
  CountryMastery,
  QuizConfig,
  QuizFormat,
  QuizLength,
  QuizQuestion,
  QuizQuestionType,
  Region,
} from '../types/geography';
import { generateQuizQuestions } from '../utils/quizGenerator';
import { CountryFlag } from './CountryFlag';

interface QuizArenaProps {
  initialRegion?: Region;
  masteryMap: Record<string, CountryMastery>;
  onRecordAnswer: (cca2: string, isCorrect: boolean) => void;
  onRecordSession: (session: {
    questionType: QuizQuestionType;
    format: QuizFormat;
    region: Region;
    score: number;
    total: number;
    durationSeconds: number;
  }) => void;
  onSwitchToAtlas: () => void;
}

const QUESTION_TYPE_OPTIONS: {
  id: QuizQuestionType;
  title: string;
  hint: string;
  icon: React.FC<{ className?: string }>;
  group: 'flags' | 'capitals';
}[] = [
  {
    id: 'flag-to-country',
    title: 'Flag → Country',
    hint: 'See a flag, pick 1 of 4 countries',
    icon: Flag,
    group: 'flags',
  },
  {
    id: 'country-to-flag',
    title: 'Country → Flag',
    hint: 'See a country, pick 1 of 4 flags',
    icon: LayoutGrid,
    group: 'flags',
  },
  {
    id: 'flags-mixed',
    title: 'Flags (Both Ways)',
    hint: 'Mixes Flag → Country & Country → Flag',
    icon: ArrowLeftRight,
    group: 'flags',
  },
  {
    id: 'country-to-capital',
    title: 'Country → Capital',
    hint: 'Name the capital city',
    icon: Building2,
    group: 'capitals',
  },
  {
    id: 'capital-to-country',
    title: 'Capital → Country',
    hint: 'Match capital to country',
    icon: Globe,
    group: 'capitals',
  },
  {
    id: 'flag-to-capital',
    title: 'Flag → Capital',
    hint: 'Hard mode: flag to capital',
    icon: Flame,
    group: 'capitals',
  },
  {
    id: 'mixed',
    title: 'All Mixed',
    hint: 'Countries, capitals & flags',
    icon: Shuffle,
    group: 'capitals',
  },
];

interface MissedQuestionRecord {
  question: QuizQuestion;
  userAnswer: string;
  correctAnswer: string;
}

export const QuizArena: React.FC<QuizArenaProps> = ({
  initialRegion = 'All',
  masteryMap,
  onRecordAnswer,
  onRecordSession,
  onSwitchToAtlas,
}) => {
  const [config, setConfig] = useState<QuizConfig>({
    questionType: 'flag-to-country',
    format: 'multiple-choice',
    region: initialRegion,
    length: 10,
    onlyNeedsPractice: false,
  });

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  // Per-question state
  const [selectedOptionCca2, setSelectedOptionCca2] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [missedRecords, setMissedRecords] = useState<MissedQuestionRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  const startNewQuiz = (customQuestions?: QuizQuestion[], overrideConfig?: QuizConfig) => {
    const activeCfg = overrideConfig ?? config;
    const generated = customQuestions ?? generateQuizQuestions(activeCfg, masteryMap);
    if (generated.length === 0) return;

    setQuestions(generated);
    setCurrentIndex(0);
    setScore(0);
    setStreak(0);
    setBestSessionStreak(0);
    setSelectedOptionCca2(null);
    setTypedInput('');
    setIsSubmitted(false);
    setWasCorrect(false);
    setMissedRecords([]);
    setStartTime(Date.now());
    setPhase('active');
  };

  // One-click flip between Flag -> Country and Country -> Flag during active quiz
  const handleSwapFlagDirection = () => {
    const nextType: QuizQuestionType =
      config.questionType === 'flag-to-country' ? 'country-to-flag' : 'flag-to-country';
    const nextConfig: QuizConfig = {
      ...config,
      questionType: nextType,
      format: nextType === 'country-to-flag' ? 'multiple-choice' : config.format,
    };
    setConfig(nextConfig);
    startNewQuiz(undefined, nextConfig);
  };

  useEffect(() => {
    if (phase === 'active' && currentQuestion?.format === 'typing' && !isSubmitted) {
      inputRef.current?.focus();
    }
  }, [phase, currentIndex, currentQuestion, isSubmitted]);

  const getExpectedAnswerLabel = (q: QuizQuestion): string => {
    if (q.type === 'country-to-capital' || q.type === 'flag-to-capital') {
      return q.targetCountry.capital;
    }
    return q.targetCountry.name;
  };

  const handleOptionSelect = (option: CountryData) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = option.cca2 === currentQuestion.targetCountry.cca2;
    setSelectedOptionCca2(option.cca2);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(currentQuestion.targetCountry.cca2, correct);

    if (correct) {
      setScore((s) => s + 1);
      setStreak((st) => {
        const next = st + 1;
        setBestSessionStreak((b) => Math.max(b, next));
        return next;
      });
    } else {
      setStreak(0);
      const userLabel =
        currentQuestion.type === 'country-to-capital' || currentQuestion.type === 'flag-to-capital'
          ? option.capital
          : option.name;
      setMissedRecords((prev) => [
        ...prev,
        {
          question: currentQuestion,
          userAnswer: userLabel,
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

    const acceptedList =
      currentQuestion.type === 'country-to-capital' || currentQuestion.type === 'flag-to-capital'
        ? currentQuestion.targetCountry.acceptedCapitals
        : currentQuestion.targetCountry.altCountryNames;

    const correct = isAnswerMatch(typedInput, acceptedList);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(currentQuestion.targetCountry.cca2, correct);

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
    onRecordAnswer(currentQuestion.targetCountry.cca2, false);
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
      setSelectedOptionCca2(null);
      setTypedInput('');
      setIsSubmitted(false);
      setWasCorrect(false);
    } else {
      const duration = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      setElapsedSeconds(duration);
      onRecordSession({
        questionType: config.questionType,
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
          // ignore confetti errors in headless browsers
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
  // RENDER: CLEAN SETUP SCREEN
  // ============================================================================
  if (phase === 'setup') {
    const regionPoolCount = getCountriesByRegion(config.region).length;
    const flagOptions = QUESTION_TYPE_OPTIONS.filter((o) => o.group === 'flags');
    const capitalOptions = QUESTION_TYPE_OPTIONS.filter((o) => o.group === 'capitals');
    const typingDisabled =
      config.questionType === 'country-to-flag' || config.questionType === 'flags-mixed';

    return (
      <div className="max-w-3xl mx-auto">
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 shadow-xs space-y-6">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
            <div>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                Countries, Capitals & Flags
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Pick a mode and start practicing.
              </p>
            </div>
            <button
              onClick={onSwitchToAtlas}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold transition cursor-pointer shrink-0"
            >
              <BookOpen className="w-3.5 h-3.5 text-indigo-500 dark:text-indigo-400" />
              Atlas
            </button>
          </div>

          {/* Flag Modes */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Flag Quizzes
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {flagOptions.map((opt) => {
                const Icon = opt.icon;
                const active = config.questionType === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        questionType: opt.id,
                        format:
                          opt.id === 'country-to-flag' || opt.id === 'flags-mixed'
                            ? 'multiple-choice'
                            : prev.format,
                      }))
                    }
                    className={`text-left p-3.5 rounded-xl border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/30'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          active
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="font-semibold text-sm text-slate-900 dark:text-white">
                        {opt.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Capitals & Mixed Modes */}
          <div className="space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Capitals & Mixed
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {capitalOptions.map((opt) => {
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
                    className={`text-left p-3 rounded-xl border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-50 dark:bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/30'
                        : 'bg-slate-50/70 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <Icon
                        className={`w-3.5 h-3.5 shrink-0 ${
                          active
                            ? 'text-indigo-600 dark:text-indigo-400'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      />
                      <span className="font-semibold text-xs text-slate-900 dark:text-white">
                        {opt.title}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-snug">
                      {opt.hint}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Compact Options Row: Format + Length */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Answer Format
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'multiple-choice' }))}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    config.format === 'multiple-choice'
                      ? 'bg-indigo-600 border-indigo-600 text-white'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  4 Choices
                </button>
                <button
                  disabled={typingDisabled}
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'typing' }))}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition ${
                    typingDisabled
                      ? 'opacity-40 cursor-not-allowed bg-slate-100 dark:bg-slate-950/30 border-slate-200 dark:border-slate-800 text-slate-400'
                      : config.format === 'typing'
                      ? 'bg-indigo-600 border-indigo-600 text-white cursor-pointer'
                      : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700 cursor-pointer'
                  }`}
                >
                  <Keyboard className="w-3.5 h-3.5" />
                  Type Answer
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                Questions
              </div>
              <div className="grid grid-cols-4 gap-2">
                {([10, 20, 50, 'all'] as QuizLength[]).map((len) => {
                  const active = config.length === len;
                  return (
                    <button
                      key={len}
                      onClick={() => setConfig((prev) => ({ ...prev, length: len }))}
                      className={`py-2.5 px-2 rounded-xl border text-center font-semibold text-xs transition cursor-pointer ${
                        active
                          ? 'bg-indigo-600 border-indigo-600 text-white'
                          : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                      }`}
                    >
                      {len === 'all' ? `All (${regionPoolCount})` : len}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Region Filter */}
          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Region
            </div>
            <div className="flex flex-wrap gap-1.5">
              {REGIONS.map((region) => {
                const count = getCountriesByRegion(region).length;
                const active = config.region === region;
                return (
                  <button
                    key={region}
                    onClick={() => setConfig((prev) => ({ ...prev, region }))}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-indigo-600 border-indigo-600 text-white'
                        : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                    }`}
                  >
                    {region} <span className="opacity-75">({count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Footer CTA */}
          <div className="pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(config.onlyNeedsPractice)}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, onlyNeedsPractice: e.target.checked }))
                }
                className="w-4 h-4 rounded accent-indigo-600"
              />
              <span>Focus on unpracticed / missed countries</span>
            </label>

            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm shadow-sm transition cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Quiz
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
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-7 shadow-xs text-center space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-indigo-500/12 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mx-auto">
            <Trophy className="w-7 h-7" />
          </div>

          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {score} / {questions.length} ({accuracy}%)
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-xs mt-1">
              {elapsedSeconds}s · Best streak {bestSessionStreak}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Play Again
            </button>

            {missedRecords.length > 0 && (
              <button
                onClick={() => startNewQuiz(missedRecords.map((m) => m.question))}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 text-amber-700 dark:text-amber-300 font-semibold text-sm transition cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                Retry {missedRecords.length} Missed
              </button>
            )}

            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-sm transition cursor-pointer"
            >
              Settings
            </button>
          </div>
        </div>

        {missedRecords.length > 0 && (
          <div className="bg-white dark:bg-slate-900/80 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-bold text-slate-900 dark:text-white">Missed</h3>
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <CountryFlag
                      cca2={rec.question.targetCountry.cca2}
                      countryName={rec.question.targetCountry.name}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-900 dark:text-white text-sm truncate">
                        {rec.question.targetCountry.name}
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {rec.question.targetCountry.capital}
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-right shrink-0">
                    <div className="text-rose-600 dark:text-rose-400">{rec.userAnswer}</div>
                    <div className="text-emerald-600 dark:text-emerald-400 font-semibold">
                      {rec.correctAnswer}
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
  const target = currentQuestion.targetCountry;
  const canQuickSwapFlag =
    config.questionType === 'flag-to-country' || config.questionType === 'country-to-flag';

  const renderPromptHeader = () => {
    switch (currentQuestion.type) {
      case 'country-to-capital':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <CountryFlag cca2={target.cca2} countryName={target.name} size="lg" />
            <div>
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Capital of
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white mt-0.5">
                {target.name}
              </h3>
            </div>
          </div>
        );

      case 'capital-to-country':
        return (
          <div className="flex flex-col items-center text-center space-y-2 py-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Which country has this capital?
            </span>
            <h3 className="text-2xl sm:text-4xl font-bold text-slate-900 dark:text-white">
              {target.capital}
            </h3>
            <span className="text-xs text-slate-400 dark:text-slate-500">{target.subregion}</span>
          </div>
        );

      case 'flag-to-country':
        return (
          <div className="flex flex-col items-center text-center space-y-3.5">
            <CountryFlag cca2={target.cca2} countryName="Mystery Flag" size="xl" />
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              Which country does this flag belong to?
            </h3>
          </div>
        );

      case 'country-to-flag':
        return (
          <div className="flex flex-col items-center text-center space-y-1.5 py-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Select the flag of
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
              {target.name}
            </h3>
          </div>
        );

      case 'flag-to-capital':
        return (
          <div className="flex flex-col items-center text-center space-y-3.5">
            <CountryFlag cca2={target.cca2} countryName="Mystery Flag" size="xl" />
            <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-white">
              What is this country’s capital?
            </h3>
          </div>
        );
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      {/* Compact HUD Bar */}
      <div className="flex items-center justify-between gap-3 text-xs font-semibold">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPhase('setup')}
            className="px-2.5 py-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-slate-800 transition cursor-pointer"
          >
            ← Modes
          </button>

          {canQuickSwapFlag && (
            <button
              onClick={handleSwapFlagDirection}
              title="Swap between Flag → Country and Country → Flag"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-600 dark:text-indigo-300 transition cursor-pointer"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              {config.questionType === 'flag-to-country' ? 'Switch to Country → Flag' : 'Switch to Flag → Country'}
            </button>
          )}
        </div>

        <div className="flex items-center gap-3 text-slate-600 dark:text-slate-300 tabular-nums">
          <span>
            {currentIndex + 1}/{questions.length}
          </span>
          <span className="text-emerald-600 dark:text-emerald-400">{score} pts</span>
          {streak > 1 && (
            <span className="inline-flex items-center gap-0.5 text-amber-600 dark:text-amber-400">
              <Flame className="w-3.5 h-3.5" />
              {streak}
            </span>
          )}
        </div>
      </div>

      {/* Slim Progress Bar */}
      <div className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-full overflow-hidden">
        <div
          className="h-full bg-indigo-600 dark:bg-indigo-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-white dark:bg-slate-900/85 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xs space-y-7">
        {renderPromptHeader()}

        {/* Multiple Choice Answers */}
        {currentQuestion.format === 'multiple-choice' && (
          <div className="grid grid-cols-2 gap-3">
            {currentQuestion.options.map((option) => {
              const isTarget = option.cca2 === target.cca2;
              const isSelected = selectedOptionCca2 === option.cca2;

              let btnStyle =
                'bg-slate-50/80 dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 hover:border-indigo-500 hover:bg-indigo-50/40 dark:hover:bg-slate-900 text-slate-900 dark:text-slate-100';
              if (isSubmitted) {
                if (isTarget) {
                  btnStyle =
                    'bg-emerald-50 dark:bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                } else if (isSelected && !isTarget) {
                  btnStyle =
                    'bg-rose-50 dark:bg-rose-500/20 border-rose-500 text-rose-800 dark:text-rose-200';
                } else {
                  btnStyle =
                    'bg-slate-50/40 dark:bg-slate-950/40 border-slate-200/60 dark:border-slate-800/60 text-slate-400 dark:text-slate-500 opacity-60';
                }
              }

              // Visual Flag Grid for 'country-to-flag'
              if (currentQuestion.type === 'country-to-flag') {
                return (
                  <button
                    key={option.cca2}
                    disabled={isSubmitted}
                    onClick={() => handleOptionSelect(option)}
                    className={`p-4 rounded-2xl border-2 transition flex flex-col items-center justify-center gap-2 cursor-pointer ${btnStyle}`}
                  >
                    <CountryFlag
                      cca2={option.cca2}
                      countryName={isSubmitted ? option.name : 'Option Flag'}
                      size="lg"
                    />
                    {isSubmitted && (
                      <span className="text-xs font-semibold">{option.name}</span>
                    )}
                  </button>
                );
              }

              const optionMainText =
                currentQuestion.type === 'country-to-capital' ||
                currentQuestion.type === 'flag-to-capital'
                  ? option.capital
                  : option.name;

              return (
                <button
                  key={option.cca2}
                  disabled={isSubmitted}
                  onClick={() => handleOptionSelect(option)}
                  className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between gap-2.5 cursor-pointer ${btnStyle}`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    {currentQuestion.type === 'capital-to-country' && (
                      <CountryFlag cca2={option.cca2} countryName={option.name} size="sm" />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm sm:text-base truncate">
                        {optionMainText}
                      </div>
                      {isSubmitted &&
                        (currentQuestion.type === 'country-to-capital' ||
                          currentQuestion.type === 'flag-to-capital') && (
                          <div className="text-xs opacity-75 truncate">{option.name}</div>
                        )}
                    </div>
                  </div>

                  {isSubmitted && isTarget && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
                  )}
                  {isSubmitted && isSelected && !isTarget && (
                    <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        )}

        {/* Typing Recall Mode */}
        {currentQuestion.format === 'typing' && (
          <form onSubmit={handleTypingSubmit} className="space-y-3 max-w-md mx-auto">
            <input
              ref={inputRef}
              type="text"
              disabled={isSubmitted}
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder={
                currentQuestion.type === 'country-to-capital' ||
                currentQuestion.type === 'flag-to-capital'
                  ? 'Type the capital...'
                  : 'Type the country...'
              }
              className={`w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-950 border-2 text-base text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-300 dark:border-slate-700 focus:border-indigo-500'
                  : wasCorrect
                  ? 'border-emerald-500 bg-emerald-50/50 dark:bg-emerald-950/20'
                  : 'border-rose-500 bg-rose-50/50 dark:bg-rose-950/20'
              }`}
            />

            {!isSubmitted && (
              <div className="flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={handleGiveUpTyping}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white bg-slate-100 dark:bg-slate-800/70 transition cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  Reveal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-sm transition cursor-pointer"
                >
                  Check
                </button>
              </div>
            )}
          </form>
        )}

        {/* Compact Feedback Banner */}
        {isSubmitted && (
          <div
            className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
              wasCorrect
                ? 'bg-emerald-50 dark:bg-emerald-500/10 border-emerald-200 dark:border-emerald-500/30 text-emerald-800 dark:text-emerald-200'
                : 'bg-rose-50 dark:bg-rose-500/10 border-rose-200 dark:border-rose-500/30 text-rose-800 dark:text-rose-200'
            }`}
          >
            <div className="flex items-center gap-2.5 text-sm">
              {wasCorrect ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-500 shrink-0" />
              )}
              <div>
                <span className="font-bold">
                  {wasCorrect ? 'Correct' : getExpectedAnswerLabel(currentQuestion)}
                </span>
                <span className="text-xs opacity-80 ml-2">
                  {target.name} · {target.capital}
                </span>
              </div>
            </div>

            <button
              onClick={handleNextQuestion}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-950 hover:bg-slate-800 dark:hover:bg-slate-200 font-semibold text-xs transition cursor-pointer shrink-0"
            >
              {currentIndex + 1 < questions.length ? 'Next' : 'Results'}
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
