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
  Atom,
  Orbit,
  Zap,
  UserCheck,
  Hash,
  Shuffle,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
} from 'lucide-react';
import { isAnswerMatch } from '../data/countriesData';
import { SCIENCE_CATEGORIES, getScienceByCategory } from '../data/scienceData';
import type { CountryMastery, QuizFormat, Region } from '../types/geography';
import type {
  ScienceCategory,
  ScienceQuizConfig,
  ScienceQuizQuestion,
  ScienceQuizQuestionType,
  ScienceTopicData,
} from '../types/science';
import { generateScienceQuizQuestions } from '../utils/scienceQuizGenerator';

interface ScienceQuizArenaProps {
  initialCategory?: 'All' | ScienceCategory;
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

const SCIENCE_QUESTION_TYPES: {
  id: ScienceQuizQuestionType;
  title: string;
  subtitle: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  {
    id: 'property-to-topic',
    title: 'Phenomenon / Record → Topic',
    subtitle: 'Given a signature astronomical or physical property, identify the planet, star, or law',
    icon: Orbit,
  },
  {
    id: 'topic-to-property',
    title: 'Topic → Signature Property',
    subtitle: 'Identify the defining physical characteristic of a celestial body or scientific law',
    icon: Zap,
  },
  {
    id: 'topic-to-parent-or-scientist',
    title: 'Topic → Parent System / Scientist',
    subtitle: 'Match the moon, discovery, or equation to its parent planet or pioneering scientist',
    icon: UserCheck,
  },
  {
    id: 'metric-to-topic',
    title: 'Constant / Formula / Value → Topic',
    subtitle: 'Given a famous physical constant, equation, or orbital metric, name the topic',
    icon: Hash,
  },
  {
    id: 'clue-to-topic',
    title: 'Deep-Dive Clues → Science Topic',
    subtitle: 'Identify the planet, moon, galaxy, or physical principle from detailed scientific clues',
    icon: Atom,
  },
  {
    id: 'mixed',
    title: 'Mixed Science & Astronomy',
    subtitle: 'Dynamic blend of Solar System planets, astrophysics, and fundamental science',
    icon: Shuffle,
  },
];

interface MissedScienceRecord {
  question: ScienceQuizQuestion;
  userAnswer: string;
  correctAnswer: string;
}

export const ScienceQuizArena: React.FC<ScienceQuizArenaProps> = ({
  initialCategory = 'All',
  masteryMap,
  onRecordAnswer,
  onRecordSession,
  onSwitchToEncyclopedia,
}) => {
  const [config, setConfig] = useState<ScienceQuizConfig>({
    questionType: 'mixed',
    format: 'multiple-choice',
    categoryFilter: initialCategory,
    length: 10,
    onlyNeedsPractice: false,
  });

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [questions, setQuestions] = useState<ScienceQuizQuestion[]>([]);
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
  const [missedRecords, setMissedRecords] = useState<MissedScienceRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  const startNewQuiz = (customQuestions?: ScienceQuizQuestion[]) => {
    const generated = customQuestions ?? generateScienceQuizQuestions(config, masteryMap);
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

  const getExpectedAnswerLabel = (q: ScienceQuizQuestion): string => {
    switch (q.type) {
      case 'topic-to-property':
        return q.targetTopic.signatureProperty;
      case 'topic-to-parent-or-scientist':
        return q.targetTopic.parentOrDiscoverer;
      case 'property-to-topic':
      case 'metric-to-topic':
      case 'clue-to-topic':
        return q.targetTopic.name;
    }
  };

  const getOptionLabel = (q: ScienceQuizQuestion, option: ScienceTopicData): string => {
    switch (q.type) {
      case 'topic-to-property':
        return option.signatureProperty;
      case 'topic-to-parent-or-scientist':
        return option.parentOrDiscoverer;
      case 'property-to-topic':
      case 'metric-to-topic':
      case 'clue-to-topic':
        return option.name;
    }
  };

  const handleOptionSelect = (option: ScienceTopicData) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = option.id === currentQuestion.targetTopic.id;
    setSelectedOptionId(option.id);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`science_${currentQuestion.targetTopic.id}`, correct);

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
      case 'topic-to-property':
        acceptedList = [
          currentQuestion.targetTopic.signatureProperty,
          ...currentQuestion.targetTopic.acceptedProperties,
        ];
        break;
      case 'topic-to-parent-or-scientist':
        acceptedList = [
          currentQuestion.targetTopic.parentOrDiscoverer,
          ...currentQuestion.targetTopic.acceptedParentsOrDiscoverers,
        ];
        break;
      case 'property-to-topic':
      case 'metric-to-topic':
      case 'clue-to-topic':
        acceptedList = [currentQuestion.targetTopic.name, ...currentQuestion.targetTopic.altNames];
        break;
    }

    const correct = isAnswerMatch(typedInput, acceptedList);
    setIsSubmitted(true);
    setWasCorrect(correct);

    onRecordAnswer(`science_${currentQuestion.targetTopic.id}`, correct);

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
    onRecordAnswer(`science_${currentQuestion.targetTopic.id}`, false);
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
        questionType: `Science: ${config.questionType}`,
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
    const poolCount = getScienceByCategory(config.categoryFilter).length;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="text-xs font-semibold uppercase tracking-wider text-purple-400">
                Science Module 08 • Science, Space & Astronomy
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Configure Your Science & Astronomy Quiz
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Test your knowledge of planets, moons, stars, black holes, physical constants, and Earth science.
              </p>
            </div>
            <button
              onClick={onSwitchToEncyclopedia}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer self-start"
            >
              <BookOpen className="w-4 h-4 text-purple-400" />
              Study Science Deck First
            </button>
          </div>

          {/* 1. Question Type */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              1. Select Science Question Mode
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {SCIENCE_QUESTION_TYPES.map((opt) => {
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
                        ? 'bg-purple-600/15 border-purple-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800/90 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span
                        className={`p-2 rounded-lg ${
                          active ? 'bg-purple-600 text-white' : 'bg-slate-800 text-slate-400'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                      </span>
                      {active && (
                        <span className="text-[11px] font-semibold text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-full">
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
                      ? 'bg-purple-600/15 border-purple-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <LayoutGrid className="w-4 h-4 text-purple-400" />
                    Multiple Choice
                  </div>
                  <p className="text-xs text-slate-400 mt-1">4 distinct options</p>
                </button>

                <button
                  onClick={() => setConfig((prev) => ({ ...prev, format: 'typing' }))}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    config.format === 'typing'
                      ? 'bg-purple-600/15 border-purple-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    Typing Recall
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Type planet, star, or scientist</p>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                3. Number of Questions
              </label>
              <div className="grid grid-cols-4 gap-2.5">
                {([10, 20, 40, 'all'] as const).map((len) => {
                  const active = config.length === len;
                  const label = len === 'all' ? `All (${poolCount})` : `${len}`;
                  return (
                    <button
                      key={len}
                      onClick={() => setConfig((prev) => ({ ...prev, length: len }))}
                      className={`py-3 px-2 rounded-xl border text-center font-semibold text-sm transition cursor-pointer ${
                        active
                          ? 'bg-purple-600 border-purple-500 text-white shadow-sm'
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

          {/* 4. Discipline Filter */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200">
              4. Science & Astronomy Discipline Filter
            </label>
            <div className="flex flex-wrap gap-2">
              {SCIENCE_CATEGORIES.map((cat) => {
                const count = getScienceByCategory(cat).length;
                const active = config.categoryFilter === cat;
                return (
                  <button
                    key={cat}
                    onClick={() => setConfig((prev) => ({ ...prev, categoryFilter: cat }))}
                    className={`px-4 py-2.5 rounded-xl text-xs font-semibold border transition cursor-pointer ${
                      active
                        ? 'bg-purple-600 border-purple-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {cat} <span className="opacity-75 ml-1">({count})</span>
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
                className="w-4 h-4 rounded accent-purple-500"
              />
              <span>Prioritize unpracticed or previously missed science topics</span>
            </label>

            <button
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-base shadow-lg shadow-purple-950/60 transition cursor-pointer"
            >
              <Play className="w-5 h-5 fill-current" />
              Launch Science Quiz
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
          <div className="w-16 h-16 rounded-2xl bg-purple-500/15 border border-purple-500/30 flex items-center justify-center mx-auto text-purple-400">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-400">
              Science & Astronomy Session Complete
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition cursor-pointer"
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
                Retry {missedRecords.length} Missed Topics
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
            <h3 className="text-lg font-bold text-white">Review Missed Science Topics</h3>
            <div className="divide-y divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-white text-sm">
                      {rec.question.targetTopic.name} ({rec.question.targetTopic.category})
                    </div>
                    <div className="text-xs text-slate-400">
                      {rec.question.targetTopic.signatureProperty}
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
  const target = currentQuestion.targetTopic;

  const renderPromptHeader = () => {
    switch (currentQuestion.type) {
      case 'property-to-topic':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-xs font-semibold text-purple-300">
              {target.category}
            </span>
            <div className="max-w-2xl">
              <span className="text-xs uppercase tracking-wider font-semibold text-purple-400">
                Phenomenon / Record → Topic
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1 leading-snug">
                Which planet, moon, star, or scientific concept is defined by:{' '}
                <span className="text-purple-300">“{target.signatureProperty}”</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                System / Scientist: {target.parentOrDiscoverer}
              </p>
            </div>
          </div>
        );

      case 'topic-to-property':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-xs font-semibold text-purple-300">
              {target.category} • {target.keyMetricOrSymbol}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-slate-400">
                Signature Distinguishing Property
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                What is the signature property or phenomenon of{' '}
                <span className="text-purple-400">{target.name}</span>?
              </h3>
            </div>
          </div>
        );

      case 'topic-to-parent-or-scientist':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-xs font-semibold text-purple-300">
              {target.category}
            </span>
            <div>
              <span className="text-xs uppercase tracking-wider font-semibold text-emerald-400">
                Parent System or Pioneering Scientist
              </span>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                Which parent body, system, or scientist is most closely associated with{' '}
                <span className="text-purple-400">{target.name}</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                {target.signatureProperty}
              </p>
            </div>
          </div>
        );

      case 'metric-to-topic':
        return (
          <div className="flex flex-col items-center text-center space-y-3">
            <span className="px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-xs font-mono font-semibold text-amber-300">
              {target.keyMetricOrSymbol}
            </span>
            <div className="max-w-2xl">
              <span className="text-xs uppercase tracking-wider font-semibold text-purple-400">
                Constant / Formula / Value → Topic
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white mt-1">
                Which astronomical body or scientific principle corresponds to{' '}
                <span className="text-amber-300">“{target.keyMetricOrSymbol}”</span>?
              </h3>
              <p className="text-xs text-slate-400 mt-1.5">
                Clue: {target.signatureProperty}
              </p>
            </div>
          </div>
        );

      case 'clue-to-topic':
        return (
          <div className="flex flex-col items-center text-center space-y-4">
            <span className="px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/30 text-xs font-semibold text-purple-300">
              {target.category}
            </span>
            <div className="max-w-2xl space-y-2">
              <span className="text-xs uppercase tracking-wider font-semibold text-purple-400">
                Identify the Science / Astronomy Topic from Clues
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
          className="h-full bg-purple-500 transition-all duration-300"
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
                'bg-slate-950/70 border-slate-800 hover:border-purple-500/60 hover:bg-slate-900 text-slate-100';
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
                        {option.name} ({option.category})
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
              placeholder={
                currentQuestion.type === 'topic-to-parent-or-scientist'
                  ? 'Type the planet or scientist name (e.g. Saturn, Einstein)...'
                  : 'Type the planet, moon, star, or concept name (e.g. Titan, Sirius)...'
              }
              className={`w-full px-4 py-3.5 rounded-xl bg-slate-950 border-2 text-base text-white placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-700 focus:border-purple-500'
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
                  className="px-6 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm transition cursor-pointer"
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
                  <strong>{target.name}</strong> ({target.keyMetricOrSymbol}) •{' '}
                  <strong>{target.signatureProperty}</strong>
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
