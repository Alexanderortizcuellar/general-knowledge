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
  Mountain,
  Compass,
  Globe,
  ArrowUp,
  Shuffle,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
  Award,
} from 'lucide-react';
import { REGIONS, isAnswerMatch } from '../data/countriesData';
import { getMountainsByRegion } from '../data/mountainsData';
import type { CountryMastery, QuizFormat, Region } from '../types/geography';
import type {
  MountainData,
  MountainQuizConfig,
  MountainQuizQuestion,
  MountainQuizQuestionType,
} from '../types/mountains';
import { generateMountainQuizQuestions } from '../utils/mountainQuizGenerator';
import { CountryFlag } from './CountryFlag';

interface MountainsQuizArenaProps {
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

const MOUNTAIN_QUESTION_TYPES: {
  id: MountainQuizQuestionType;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'peak-to-range',
    title: 'Peak → Mountain Range',
    subtitle: 'Identify whether a peak belongs to the Himalayas, Karakoram, Andes, Alps, etc.',
    icon: Compass,
  },
  {
    id: 'peak-to-country',
    title: 'Peak → Country',
    subtitle: 'Match the mountain summit to its primary host country',
    icon: Globe,
  },
  {
    id: 'clue-to-peak',
    title: 'Geography Clues → Peak',
    subtitle: 'Identify the famous peak from its mountaineering history, elevation, and facts',
    icon: Mountain,
  },
  {
    id: 'range-and-country-to-peak',
    title: 'Range & Elevation → Peak',
    subtitle: 'Given the mountain range, country flag, and elevation in meters, name the peak',
    icon: Award,
  },
  {
    id: 'taller-peak',
    title: 'Which Peak is Taller?',
    subtitle: 'Compare 4 world peaks and choose the summit with the highest elevation (m)',
    icon: ArrowUp,
  },
  {
    id: 'mixed',
    title: 'Mixed Mountains Challenge',
    subtitle: 'Dynamic blend of mountain ranges, countries, elevations, and peak clues',
    icon: Shuffle,
  },
];

interface MissedMountainRecord {
  question: MountainQuizQuestion;
  userAnswer: string;
  correctAnswer: string;
}

export const MountainsQuizArena: React.FC<MountainsQuizArenaProps> = ({
  initialRegion = 'All',
  masteryMap,
  onRecordAnswer,
  onRecordSession,
  onSwitchToEncyclopedia,
}) => {
  const [config, setConfig] = useState<MountainQuizConfig>({
    questionType: 'mixed',
    format: 'multiple-choice',
    region: initialRegion,
    length: 10,
    onlyNeedsPractice: false,
  });

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<MountainQuizQuestion[]>([]);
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
  const [missedRecords, setMissedRecords] = useState<MissedMountainRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  const startNewQuiz = (customQuestions?: MountainQuizQuestion[]) => {
    const generated = customQuestions ?? generateMountainQuizQuestions(config, masteryMap);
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

  const getExpectedAnswerLabel = (q: MountainQuizQuestion): string => {
    switch (q.type) {
      case 'peak-to-range':
        return q.targetMountain.range;
      case 'peak-to-country':
        return q.targetMountain.primaryCountry;
      case 'clue-to-peak':
      case 'range-and-country-to-peak':
      case 'taller-peak':
        return `${q.targetMountain.name} (${q.targetMountain.elevationM.toLocaleString()} m)`;
    }
  };

  const getOptionLabel = (q: MountainQuizQuestion, option: MountainData): string => {
    switch (q.type) {
      case 'peak-to-range':
        return option.range;
      case 'peak-to-country':
        return option.primaryCountry;
      case 'clue-to-peak':
      case 'range-and-country-to-peak':
      case 'taller-peak':
        return option.name;
    }
  };

  const handleOptionSelect = (option: MountainData) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = option.id === currentQuestion.targetMountain.id;
    setSelectedOptionId(option.id);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`mountain_${currentQuestion.targetMountain.id}`, correct);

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
      case 'peak-to-range':
        acceptedList = [
          currentQuestion.targetMountain.range,
          ...currentQuestion.targetMountain.acceptedRanges,
        ];
        break;
      case 'peak-to-country':
        acceptedList = [
          currentQuestion.targetMountain.primaryCountry,
          ...currentQuestion.targetMountain.countries,
        ];
        break;
      case 'clue-to-peak':
      case 'range-and-country-to-peak':
      case 'taller-peak':
        acceptedList = [
          currentQuestion.targetMountain.name,
          ...currentQuestion.targetMountain.altNames,
        ];
        break;
    }

    const correct = isAnswerMatch(typedInput, acceptedList);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`mountain_${currentQuestion.targetMountain.id}`, correct);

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
    onRecordAnswer(`mountain_${currentQuestion.targetMountain.id}`, false);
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
        questionType: `Mountains: ${config.questionType}`,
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
    const regionPoolCount = getMountainsByRegion(config.region).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Geography Module 03 • Mountain Ranges & Highest Peaks
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Configure Your Mountains & Peaks Quiz
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Test your knowledge of all 14 Eight-Thousanders, the Seven Summits, major cordilleras, and elevations.
              </p>
            </div>
            <button
              onClick={onSwitchToEncyclopedia}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer self-start"
            >
              <BookOpen className="w-4 h-4 text-emerald-400" />
              Study Peaks Deck First
            </button>
          </div>

          {/* 1. Question Type */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              1. Select Mountain Question Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {MOUNTAIN_QUESTION_TYPES.map((opt) => {
                const Icon = opt.icon;
                const active = config.questionType === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        questionType: opt.id,
                        format: opt.id === 'taller-peak' ? 'multiple-choice' : prev.format,
                      }))
                    }
                    className={`text-left p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-emerald-600/15 border-emerald-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`p-2 rounded-lg ${
                          active ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {active && (
                        <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 px-2 py-0.5 rounded-full">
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
                      ? 'bg-emerald-600/15 border-emerald-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <LayoutGrid className="w-4 h-4 text-emerald-400" />
                    Multiple Choice
                  </div>
                  <p className="text-xs text-slate-400 mt-1">4 smart options</p>
                </button>

                <button
                  disabled={config.questionType === 'taller-peak'}
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'typing' }))}
                  className={`p-3.5 rounded-xl border text-left transition ${
                    config.questionType === 'taller-peak'
                      ? 'opacity-40 cursor-not-allowed bg-slate-950/30 border-slate-800'
                      : config.format === 'typing'
                      ? 'bg-emerald-600/15 border-emerald-500 text-white cursor-pointer'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700 cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    Typing Recall
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Type peak, range, or country</p>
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
                          ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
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
                const count = getMountainsByRegion(region).length;
                const active = config.region === region;
                return (
                  <button
                    key={region}
                    onClick={() => setConfig((prev) => ({ ...prev, region }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-emerald-600 border-emerald-500 text-white shadow-sm'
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
                className="w-4 h-4 rounded accent-emerald-500"
              />
              <span>Prioritize unpracticed or previously missed peaks</span>
            </label>

            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-base shadow-lg shadow-emerald-950/60 transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Launch Mountains Quiz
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
          <div className="w-16 h-16 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center mx-auto text-emerald-400">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Mountains & Peaks Session Complete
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition cursor-pointer"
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
                Retry {missedRecords.length} Missed Peaks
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
            <h3 className="text-lg font-bold text-white">Review Missed Peaks</h3>
            <div className="divide-y divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-3.5">
                    <CountryFlag
                      cca2={rec.question.targetMountain.primaryCountryCca2}
                      countryName={rec.question.targetMountain.primaryCountry}
                      size="sm"
                    />
                    <div>
                      <div className="font-semibold text-white text-sm">
                        {rec.question.targetMountain.name} ({rec.question.targetMountain.elevationM.toLocaleString()} m)
                      </div>
                      <div className="text-xs text-slate-400">
                        Range: <strong className="text-slate-200">{rec.question.targetMountain.range}</strong> •{' '}
                        {rec.question.targetMountain.countries.join(', ')}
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
  const target = currentQuestion.targetMountain;

  const renderPromptHeader = () => {
    switch (currentQuestion.type) {
      case 'peak-to-range':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
              {target.region} • {target.elevationM.toLocaleString()} m
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Cordillera & Mountain Range
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                In which mountain range is <span className="text-emerald-400">{target.name}</span> located?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Located in: {target.countries.join(', ')}
              </p>
            </div>
          </div>
        );

      case 'peak-to-country':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
              {target.range} • {target.elevationM.toLocaleString()} m
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Country Identification
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                In which country is <span className="text-emerald-400">{target.name}</span> located?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                {target.classifications.join(' • ')}
              </p>
            </div>
          </div>
        );

      case 'clue-to-peak':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <div className="flex items-center gap-2">
              <CountryFlag
                cca2={target.primaryCountryCca2}
                countryName={target.primaryCountry}
                size="sm"
              />
              <span className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-xs font-semibold text-emerald-300">
                {target.range} • {target.elevationM.toLocaleString()} m
              </span>
            </div>
            <div className="max-w-2xl space-y-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
                Identify the Mountain Peak from Clues
              </span>
              <p className="text-base sm:text-lg text-slate-200 font-medium bg-slate-950/70 border border-slate-800 rounded-xl p-4 leading-relaxed">
                “{target.notableFact}”
              </p>
              <p className="text-xs text-slate-400">
                Countries: <strong className="text-slate-200">{target.countries.join(', ')}</strong>
              </p>
            </div>
          </div>
        );

      case 'range-and-country-to-peak':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <CountryFlag
              cca2={target.primaryCountryCca2}
              countryName={target.primaryCountry}
              size="md"
            />
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
                Range & Elevation → Peak
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
                Which peak in <span className="text-emerald-400">{target.countries.join(' / ')}</span> rises to{' '}
                <span className="text-amber-300">{target.elevationM.toLocaleString()} m</span> in the{' '}
                <span className="text-white underline decoration-emerald-500/60">{target.range}</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                {target.classifications.join(' • ')}
              </p>
            </div>
          </div>
        );

      case 'taller-peak':
        return (
          <div className="flex flex-col items-center text-center space-y-2">
            <span className="text-xs uppercase tracking-wider font-semibold text-amber-400">
              Summit Elevation Comparison
            </span>
            <h3 className="text-2xl sm:text-3xl font-bold text-white">
              Which of these four mountain peaks has the <span className="text-amber-400">highest elevation</span>?
            </h3>
            <p className="text-xs text-slate-400">
              Select the peak with the greatest altitude above sea level (in meters)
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
          className="h-full bg-emerald-500 transition-all duration-300"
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
                'bg-slate-950/70 border-slate-800 hover:border-emerald-500/60 hover:bg-slate-900 text-slate-100';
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
                    {(currentQuestion.type === 'peak-to-country' ||
                      currentQuestion.type === 'taller-peak') && (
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
                      {isSubmitted && currentQuestion.type === 'taller-peak' && (
                        <div className="text-xs font-mono text-emerald-300 mt-0.5">
                          {option.elevationM.toLocaleString()} m • {option.range}
                        </div>
                      )}
                      {isSubmitted && currentQuestion.type !== 'taller-peak' && (
                        <div className="text-xs opacity-75 truncate mt-0.5">
                          {option.name} ({option.elevationM.toLocaleString()} m)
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
                currentQuestion.type === 'peak-to-range'
                  ? 'Type the mountain range (e.g. Karakoram, Andes)...'
                  : currentQuestion.type === 'peak-to-country'
                  ? 'Type the country name...'
                  : 'Type the mountain peak name (e.g. K2, Matterhorn)...'
              }
              className={`w-full px-4 py-3.5 rounded-xl bg-slate-950 border-2 text-base text-white placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-700 focus:border-emerald-500'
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
                  className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-sm transition cursor-pointer"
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
                  <strong>{target.name}</strong> ({target.elevationM.toLocaleString()} m) • Range:{' '}
                  <strong>{target.range}</strong> • {target.countries.join(', ')}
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
