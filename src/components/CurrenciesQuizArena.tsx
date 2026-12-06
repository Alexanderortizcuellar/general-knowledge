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
  Coins,
  Languages,
  Globe,
  Hash,
  Shuffle,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { REGIONS, isAnswerMatch } from '../data/countriesData';
import { getCurrenciesByRegion } from '../data/currenciesData';
import type {
  CountryCurrencyLanguageData,
  CurrencyLanguageQuizConfig,
  CurrencyLanguageQuizQuestion,
  CurrencyLanguageQuizQuestionType,
} from '../types/currencies';
import type { CountryMastery, QuizFormat, Region } from '../types/geography';
import { generateCurrencyQuizQuestions } from '../utils/currencyQuizGenerator';
import { CountryFlag } from './CountryFlag';

interface CurrenciesQuizArenaProps {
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

const CURRENCY_QUESTION_TYPES: {
  id: CurrencyLanguageQuizQuestionType;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'country-to-currency',
    title: 'Country → Official Currency',
    subtitle: 'Given a country and its flag, identify its official national currency',
    icon: Coins,
  },
  {
    id: 'currency-to-country',
    title: 'Currency → Country',
    subtitle: 'Given an official currency name and symbol, identify the country that issues it',
    icon: Globe,
  },
  {
    id: 'country-to-iso-code',
    title: 'Country → ISO 4217 Code',
    subtitle: 'Match the country to its 3-letter ISO currency code (e.g., CHF, JPY, PLN, ZAR)',
    icon: Hash,
  },
  {
    id: 'country-to-language',
    title: 'Country → Official Language(s)',
    subtitle: 'Identify the official or national languages spoken in a sovereign state',
    icon: Languages,
  },
  {
    id: 'language-and-currency-to-country',
    title: 'Currency & Language → Country',
    subtitle: 'Given a country’s official currency, language, and subregion, identify the nation',
    icon: Flame,
  },
  {
    id: 'mixed',
    title: 'Mixed Currencies & Languages',
    subtitle: 'Dynamic blend of world currencies, ISO 4217 codes, symbols, and languages',
    icon: Shuffle,
  },
];

interface MissedCurrencyRecord {
  question: CurrencyLanguageQuizQuestion;
  userAnswer: string;
  correctAnswer: string;
}

export const CurrenciesQuizArena: React.FC<CurrenciesQuizArenaProps> = ({
  initialRegion = 'All',
  masteryMap,
  onRecordAnswer,
  onRecordSession,
  onSwitchToEncyclopedia,
}) => {
  const [config, setConfig] = useState<CurrencyLanguageQuizConfig>({
    questionType: 'mixed',
    format: 'multiple-choice',
    region: initialRegion,
    length: 10,
    onlyNeedsPractice: false,
  });

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<CurrencyLanguageQuizQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [selectedOptionCca2, setSelectedOptionCca2] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [wasCorrect, setWasCorrect] = useState(false);
  const [missedRecords, setMissedRecords] = useState<MissedCurrencyRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  const startNewQuiz = (customQuestions?: CurrencyLanguageQuizQuestion[]) => {
    const generated = customQuestions ?? generateCurrencyQuizQuestions(config, masteryMap);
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

  useEffect(() => {
    if (phase === 'active' && currentQuestion?.format === 'typing' && !isSubmitted) {
      inputRef.current?.focus();
    }
  }, [phase, currentIndex, currentQuestion, isSubmitted]);

  const getExpectedAnswerLabel = (q: CurrencyLanguageQuizQuestion): string => {
    switch (q.type) {
      case 'country-to-currency':
        return `${q.targetItem.currencyName} (${q.targetItem.currencyCode})`;
      case 'country-to-iso-code':
        return `${q.targetItem.currencyCode} (${q.targetItem.currencyName})`;
      case 'country-to-language':
        return q.targetItem.primaryLanguage;
      case 'currency-to-country':
      case 'language-and-currency-to-country':
        return q.targetItem.countryName;
    }
  };

  const getOptionLabel = (
    q: CurrencyLanguageQuizQuestion,
    option: CountryCurrencyLanguageData
  ): string => {
    switch (q.type) {
      case 'country-to-currency':
        return `${option.currencyName} (${option.currencySymbol})`;
      case 'country-to-iso-code':
        return `${option.currencyCode} — ${option.currencySymbol}`;
      case 'country-to-language':
        return option.primaryLanguage;
      case 'currency-to-country':
      case 'language-and-currency-to-country':
        return option.countryName;
    }
  };

  const handleOptionSelect = (option: CountryCurrencyLanguageData) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = option.cca2 === currentQuestion.targetItem.cca2;
    setSelectedOptionCca2(option.cca2);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`currency_${currentQuestion.targetItem.cca2}`, correct);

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
      case 'country-to-currency':
        acceptedList = currentQuestion.targetItem.acceptedCurrencies;
        break;
      case 'country-to-iso-code':
        acceptedList = [
          currentQuestion.targetItem.currencyCode,
          ...currentQuestion.targetItem.acceptedCurrencies,
        ];
        break;
      case 'country-to-language':
        acceptedList = [
          currentQuestion.targetItem.primaryLanguage,
          ...currentQuestion.targetItem.languages,
        ];
        break;
      case 'currency-to-country':
      case 'language-and-currency-to-country':
        acceptedList = [
          currentQuestion.targetItem.countryName,
          ...currentQuestion.targetItem.altCountryNames,
        ];
        break;
    }

    const correct = isAnswerMatch(typedInput, acceptedList);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`currency_${currentQuestion.targetItem.cca2}`, correct);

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
    onRecordAnswer(`currency_${currentQuestion.targetItem.cca2}`, false);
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
        questionType: `Currencies: ${config.questionType}`,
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
    const regionPoolCount = getCurrenciesByRegion(config.region).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
                Culture & Geography Module 05 • World Currencies & Languages
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Configure Your Currencies & Languages Quiz
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Match all 195 sovereign countries with their official currencies, ISO 4217 codes, symbols, and languages.
              </p>
            </div>
            <button
              onClick={onSwitchToEncyclopedia}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer self-start"
            >
              <BookOpen className="w-4 h-4 text-amber-400" />
              Study Currencies Deck First
            </button>
          </div>

          {/* 1. Question Type */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              1. Select Question Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CURRENCY_QUESTION_TYPES.map((opt) => {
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
                        ? 'bg-amber-600/15 border-amber-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`p-2 rounded-lg ${
                          active ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {active && (
                        <span className="text-[11px] font-semibold text-amber-300 bg-amber-500/10 px-2 py-0.5 rounded-full">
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
                      ? 'bg-amber-600/15 border-amber-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <LayoutGrid className="w-4 h-4 text-amber-400" />
                    Multiple Choice
                  </div>
                  <p className="text-xs text-slate-400 mt-1">4 distinct options</p>
                </button>

                <button
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'typing' }))}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    config.format === 'typing'
                      ? 'bg-amber-600/15 border-amber-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    Typing Recall
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Type currency, code, or language</p>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                3. Number of Questions
              </label>
              <div className="grid grid-cols-4 gap-2.5">
                {([10, 20, 50, 'all'] as const).map((len) => {
                  const active = config.length === len;
                  const label = len === 'all' ? `All (${regionPoolCount})` : `${len}`;
                  return (
                    <button
                      key={len}
                      onClick={() => setConfig((prev) => ({ ...prev, length: len }))}
                      className={`py-3 px-2 rounded-xl border text-center font-semibold text-sm transition cursor-pointer ${
                        active
                          ? 'bg-amber-600 border-amber-500 text-white shadow-sm'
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
                const count = getCurrenciesByRegion(region).length;
                const active = config.region === region;
                return (
                  <button
                    key={region}
                    onClick={() => setConfig((prev) => ({ ...prev, region }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-amber-600 border-amber-500 text-white shadow-sm'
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
                className="w-4 h-4 rounded accent-amber-500"
              />
              <span>Prioritize unpracticed or previously missed items</span>
            </label>

            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-base shadow-lg shadow-amber-950/60 transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Launch Currencies Quiz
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
          <div className="w-16 h-16 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mx-auto text-amber-400">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-amber-400">
              Currencies & Languages Session Complete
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm transition cursor-pointer"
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
                Retry {missedRecords.length} Missed Items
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
            <h3 className="text-lg font-bold text-white">Review Missed Items</h3>
            <div className="divide-y divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <CountryFlag
                      cca2={rec.question.targetItem.cca2}
                      countryName={rec.question.targetItem.countryName}
                      size="sm"
                    />
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {rec.question.targetItem.countryName}
                      </div>
                      <div className="text-xs text-slate-400">
                        Currency: <strong className="text-slate-200">{rec.question.targetItem.currencyName} ({rec.question.targetItem.currencyCode})</strong> • Languages:{' '}
                        {rec.question.targetItem.primaryLanguage}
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
  const target = currentQuestion.targetItem;

  const renderPromptHeader = () => {
    switch (currentQuestion.type) {
      case 'country-to-currency':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <CountryFlag cca2={target.cca2} countryName={target.countryName} size="lg" />
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
                National Currency
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                What is the official currency of <span className="text-amber-400">{target.countryName}</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Capital: {target.capital} • {target.subregion}
              </p>
            </div>
          </div>
        );

      case 'currency-to-country':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
              {target.region} • {target.subregion}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Currency → Issuing Country
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Which country uses the{' '}
                <span className="text-amber-400">
                  {target.currencyName} ({target.currencyCode})
                </span>
                ?
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Currency Symbol: <strong className="text-slate-200">{target.currencySymbol}</strong>
              </p>
            </div>
          </div>
        );

      case 'country-to-iso-code':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <CountryFlag cca2={target.cca2} countryName={target.countryName} size="lg" />
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
                ISO 4217 Currency Code
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                What is the 3-letter ISO currency code for{' '}
                <span className="text-amber-400">{target.countryName}</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Currency: {target.currencyName}
              </p>
            </div>
          </div>
        );

      case 'country-to-language':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <CountryFlag cca2={target.cca2} countryName={target.countryName} size="lg" />
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
                Official & National Languages
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                What is the official language of <span className="text-amber-400">{target.countryName}</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Capital: {target.capital} • {target.subregion}
              </p>
            </div>
          </div>
        );

      case 'language-and-currency-to-country':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
              {target.region} • {target.subregion}
            </span>
            <div className="max-w-2xl">
              <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
                Currency & Language Clues → Country
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1 leading-snug">
                Which country in <span className="text-slate-200">{target.subregion}</span> uses the{' '}
                <span className="text-amber-400">
                  {target.currencyName} ({target.currencyCode})
                </span>{' '}
                and speaks <span className="text-emerald-300">{target.primaryLanguage}</span>?
              </h3>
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
          className="h-full bg-amber-500 transition-all duration-300"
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
              const isTarget = option.cca2 === target.cca2;
              const isSelected = selectedOptionCca2 === option.cca2;

              let btnStyle =
                'bg-slate-950/70 border-slate-800 hover:border-amber-500/60 hover:bg-slate-900 text-slate-100';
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
                  key={option.cca2}
                  disabled={isSubmitted}
                  onClick={() => handleOptionSelect(option)}
                  className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {(currentQuestion.type === 'currency-to-country' ||
                      currentQuestion.type === 'language-and-currency-to-country') && (
                      <CountryFlag cca2={option.cca2} countryName={option.countryName} size="sm" />
                    )}
                    <div className="min-w-0">
                      <div className="font-semibold text-sm sm:text-base leading-snug">
                        {mainLabel}
                      </div>
                      {isSubmitted && (
                        <div className="text-xs opacity-75 truncate mt-0.5">
                          {option.countryName} ({option.currencyCode})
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
                currentQuestion.type === 'country-to-currency'
                  ? 'Type the currency name or ISO code (e.g. Yen, JPY)...'
                  : currentQuestion.type === 'country-to-iso-code'
                  ? 'Type the 3-letter ISO code (e.g. CHF, EUR)...'
                  : currentQuestion.type === 'country-to-language'
                  ? 'Type an official language...'
                  : 'Type the country name...'
              }
              className={`w-full px-4 py-3.5 rounded-xl bg-slate-950 border-2 text-base text-white placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-700 focus:border-amber-500'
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
                  className="px-6 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-sm transition cursor-pointer"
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
                  <strong>{target.countryName}</strong> • Currency:{' '}
                  <strong>
                    {target.currencyName} ({target.currencyCode} / {target.currencySymbol})
                  </strong>{' '}
                  • Languages: <strong>{target.languages.join(', ')}</strong>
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
