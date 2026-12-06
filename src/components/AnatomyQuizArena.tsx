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
  HeartPulse,
  Activity,
  MapPin,
  Layers,
  Shuffle,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import {
  ANATOMY_SYSTEM_DESCRIPTIONS,
  BODY_SYSTEMS,
  getAnatomyBySystem,
} from '../data/anatomyData';
import { isAnswerMatch } from '../data/countriesData';
import type {
  AnatomyItemData,
  AnatomyQuizConfig,
  AnatomyQuizQuestion,
  AnatomyQuizQuestionType,
  BodySystem,
} from '../types/anatomy';
import type { CountryMastery, QuizFormat, Region } from '../types/geography';
import { generateAnatomyQuizQuestions } from '../utils/anatomyQuizGenerator';

interface AnatomyQuizArenaProps {
  initialSystem?: 'All' | BodySystem;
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

const ANATOMY_QUESTION_TYPES: {
  id: AnatomyQuizQuestionType;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'function-to-structure',
    title: 'Physiological Function → Organ / Bone',
    subtitle: 'Given what a structure does in the body, identify the organ, bone, nerve, or gland',
    icon: Activity,
  },
  {
    id: 'structure-to-function',
    title: 'Organ / Structure → Function',
    subtitle: 'Identify the primary physiological role of a specific anatomical structure',
    icon: HeartPulse,
  },
  {
    id: 'location-and-metric-to-structure',
    title: 'Location & Clinical Fact → Structure',
    subtitle: 'Given the anatomical location and a signature record or metric, name the structure',
    icon: MapPin,
  },
  {
    id: 'structure-to-system',
    title: 'Structure → Organ System',
    subtitle: 'Classify the anatomical structure into its correct human body system',
    icon: Layers,
  },
  {
    id: 'clue-to-structure',
    title: 'Deep-Dive Anatomy Clues → Structure',
    subtitle: 'Identify the anatomical structure from a detailed physiological & clinical description',
    icon: Flame,
  },
  {
    id: 'mixed',
    title: 'Mixed Human Anatomy Challenge',
    subtitle: 'Dynamic blend of functions, locations, organ systems, and clinical records',
    icon: Shuffle,
  },
];

interface MissedAnatomyRecord {
  question: AnatomyQuizQuestion;
  userAnswer: string;
  correctAnswer: string;
}

export const AnatomyQuizArena: React.FC<AnatomyQuizArenaProps> = ({
  initialSystem = 'All',
  masteryMap,
  onRecordAnswer,
  onRecordSession,
  onSwitchToEncyclopedia,
}) => {
  const [config, setConfig] = useState<AnatomyQuizConfig>({
    questionType: 'mixed',
    format: 'multiple-choice',
    systemFilter: initialSystem,
    length: 10,
    onlyNeedsPractice: false,
  });

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<AnatomyQuizQuestion[]>([]);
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
  const [missedRecords, setMissedRecords] = useState<MissedAnatomyRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  const startNewQuiz = (customQuestions?: AnatomyQuizQuestion[]) => {
    const generated = customQuestions ?? generateAnatomyQuizQuestions(config, masteryMap);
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

  const getExpectedAnswerLabel = (q: AnatomyQuizQuestion): string => {
    switch (q.type) {
      case 'structure-to-system':
        return q.targetItem.system;
      case 'structure-to-function':
        return q.targetItem.primaryFunction;
      case 'function-to-structure':
      case 'location-and-metric-to-structure':
      case 'clue-to-structure':
        return q.targetItem.name;
    }
  };

  const getOptionLabel = (q: AnatomyQuizQuestion, option: AnatomyItemData): string => {
    switch (q.type) {
      case 'structure-to-system':
        return option.system;
      case 'structure-to-function':
        return option.primaryFunction;
      case 'function-to-structure':
      case 'location-and-metric-to-structure':
      case 'clue-to-structure':
        return option.name;
    }
  };

  const handleOptionSelect = (option: AnatomyItemData) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = option.id === currentQuestion.targetItem.id;
    setSelectedOptionId(option.id);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`anatomy_${currentQuestion.targetItem.id}`, correct);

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
      case 'structure-to-system':
        acceptedList = [currentQuestion.targetItem.system];
        break;
      case 'structure-to-function':
        acceptedList = [
          currentQuestion.targetItem.primaryFunction,
          ...currentQuestion.targetItem.acceptedFunctions,
        ];
        break;
      case 'function-to-structure':
      case 'location-and-metric-to-structure':
      case 'clue-to-structure':
        acceptedList = [currentQuestion.targetItem.name, ...currentQuestion.targetItem.altNames];
        break;
    }

    const correct = isAnswerMatch(typedInput, acceptedList);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`anatomy_${currentQuestion.targetItem.id}`, correct);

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
    onRecordAnswer(`anatomy_${currentQuestion.targetItem.id}`, false);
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
        questionType: `Anatomy (${config.systemFilter}): ${config.questionType}`,
        format: config.format,
        region: 'All',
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
    const poolCount = getAnatomyBySystem(config.systemFilter).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                Science & Biology Module 09 • Human Body & Organ Systems
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Configure Your Human Anatomy Quiz
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Select a specific Organ System sub-module below or test across all 5 systems.
              </p>
            </div>
            <button
              onClick={onSwitchToEncyclopedia}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer self-start"
            >
              <BookOpen className="w-4 h-4 text-teal-400" />
              Study Anatomy Deck First
            </button>
          </div>

          {/* 1. Organ System Sub-Module Filter */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              1. Choose Body System Sub-Module
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {BODY_SYSTEMS.map((sys) => {
                const count = getAnatomyBySystem(sys).length;
                const active = config.systemFilter === sys;
                const desc =
                  sys === 'All'
                    ? 'Complete 40-structure deck across all 5 human organ systems'
                    : ANATOMY_SYSTEM_DESCRIPTIONS[sys].subtitle;

                return (
                  <button
                    key={sys}
                    onClick={() => setConfig((prev) => ({ ...prev, systemFilter: sys }))}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex flex-col justify-between ${
                      active
                        ? 'bg-teal-600/20 border-teal-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-bold text-xs sm:text-sm text-white">
                        {sys === 'All' ? 'All 5 Body Systems' : sys}
                      </span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-teal-500/15 text-teal-300">
                        {count}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-400 mt-1 leading-snug">{desc}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Question Mode */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              2. Select Anatomy Question Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {ANATOMY_QUESTION_TYPES.map((opt) => {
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
                        ? 'bg-teal-600/15 border-teal-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`p-2 rounded-lg ${
                          active ? 'bg-teal-600 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {active && (
                        <span className="text-[11px] font-semibold text-teal-300 bg-teal-500/10 px-2 py-0.5 rounded-full">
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

          {/* 3. Answer Format & 4. Deck Length */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                3. Answer Format
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'multiple-choice' }))}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    config.format === 'multiple-choice'
                      ? 'bg-teal-600/15 border-teal-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <LayoutGrid className="w-4 h-4 text-teal-400" />
                    Multiple Choice
                  </div>
                  <p className="text-xs text-slate-400 mt-1">4 distinct options</p>
                </button>

                <button
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'typing' }))}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    config.format === 'typing'
                      ? 'bg-teal-600/15 border-teal-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    Typing Recall
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Type organ, bone, or nerve</p>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                4. Number of Questions
              </label>
              <div className="grid grid-cols-4 gap-2.5">
                {([10, 20, 35, 'all'] as const).map((len) => {
                  const active = config.length === len;
                  const label = len === 'all' ? `All (${poolCount})` : `${len}`;
                  return (
                    <button
                      key={len}
                      onClick={() => setConfig((prev) => ({ ...prev, length: len }))}
                      className={`py-3 px-2 rounded-xl border text-center font-semibold text-sm transition cursor-pointer ${
                        active
                          ? 'bg-teal-600 border-teal-500 text-white shadow-sm'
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

          {/* Start CTA */}
          <div className="pt-4 border-t border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <label className="inline-flex items-center gap-2.5 text-sm text-slate-300 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={Boolean(config.onlyNeedsPractice)}
                onChange={(e) =>
                  setConfig((prev) => ({ ...prev, onlyNeedsPractice: e.target.checked }))
                }
                className="w-4 h-4 rounded accent-teal-500"
              />
              <span>Prioritize unpracticed or previously missed structures</span>
            </label>

            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-base shadow-lg shadow-teal-950/60 transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Launch Anatomy Quiz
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
          <div className="w-16 h-16 rounded-2xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center mx-auto text-teal-400">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
              Human Anatomy Session Complete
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm transition cursor-pointer"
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
                Retry {missedRecords.length} Missed Structures
              </button>
            )}

            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition cursor-pointer"
            >
              Change System / Settings
            </button>
          </div>
        </div>

        {missedRecords.length > 0 && (
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Review Missed Anatomical Structures</h3>
            <div className="divide-y divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-white text-sm">
                      {rec.question.targetItem.name} ({rec.question.targetItem.system})
                    </div>
                    <div className="text-xs text-slate-400">
                      {rec.question.targetItem.primaryFunction}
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
      case 'function-to-structure':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-xs font-semibold text-teal-300">
              {target.system}
            </span>
            <div className="max-w-2xl">
              <span className="text-xs uppercase tracking-wider font-semibold text-teal-400">
                Physiological Function → Structure
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1 leading-snug">
                Which anatomical structure performs the following function:{' '}
                <span className="text-teal-300">“{target.primaryFunction}”</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Location: {target.location}
              </p>
            </div>
          </div>
        );

      case 'structure-to-function':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-xs font-semibold text-teal-300">
              {target.system} • {target.location}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Primary Physiological Role
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                What is the primary physiological function of the{' '}
                <span className="text-teal-400">{target.name}</span>?
              </h3>
            </div>
          </div>
        );

      case 'location-and-metric-to-structure':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-semibold text-amber-300">
              {target.keyMetricOrFact}
            </span>
            <div className="max-w-2xl">
              <span className="text-xs uppercase tracking-wider font-semibold text-teal-400">
                Location & Clinical Distinction → Structure
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
                Which structure located in the{' '}
                <span className="text-teal-300">{target.location}</span> is known for:{' '}
                <span className="text-amber-300">“{target.keyMetricOrFact}”</span>?
              </h3>
            </div>
          </div>
        );

      case 'structure-to-system':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-xs font-semibold text-teal-300">
              Location: {target.location}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Organ System Classification
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                To which human body system does the{' '}
                <span className="text-teal-400">{target.name}</span> belong?
              </h3>
            </div>
          </div>
        );

      case 'clue-to-structure':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <span className="px-3 py-1 rounded-full bg-teal-500/10 border border-teal-500/30 text-xs font-semibold text-teal-300">
              {target.system}
            </span>
            <div className="max-w-2xl space-y-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-teal-400">
                Identify the Anatomical Structure from Clues
              </span>
              <p className="text-base sm:text-lg text-slate-200 font-medium bg-slate-950/70 border border-slate-800 rounded-xl p-4 leading-relaxed">
                “{target.notableFact}”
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
          className="h-full bg-teal-500 transition-all duration-300"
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
                'bg-slate-950/70 border-slate-800 hover:border-teal-500/60 hover:bg-slate-900 text-slate-100';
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
                  <div className="min-w-0">
                    <div className="font-semibold text-sm sm:text-base leading-snug">
                      {mainLabel}
                    </div>
                    {isSubmitted && (
                      <div className="text-xs opacity-75 truncate mt-0.5">
                        {option.name} ({option.system})
                      </div>
                    )}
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
              placeholder="Type the anatomical structure name (e.g. Femur, Cerebellum, Alveoli)..."
              className={`w-full px-4 py-3.5 rounded-xl bg-slate-950 border-2 text-base text-white placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-700 focus:border-teal-500'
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
                  className="px-6 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-semibold text-sm transition cursor-pointer"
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
                  <strong>{target.name}</strong> ({target.system}) •{' '}
                  <strong>{target.keyMetricOrFact}</strong>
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
