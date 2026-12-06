import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Play,
  RotateCcw,
  CheckCircle2,
  XCircle,
  Trophy,
  Flame,
  ArrowRight,
  Database,
  Keyboard,
  LayoutGrid,
  HelpCircle,
  BookOpen,
  Layers,
} from 'lucide-react';
import { isAnswerMatch } from '../data/countriesData';
import type { QuizFormat, Region } from '../types/geography';
import type { SqliteTriviaQuestion, SqliteTriviaStats } from '../types/sqliteTrivia';
import { fetchTriviaQuiz, fetchTriviaStats } from '../utils/triviaClient';

interface SqliteTriviaQuizArenaProps {
  initialCategory?: string;
  initialSubcategory?: string;
  onRecordSession: (session: {
    questionType: string;
    format: QuizFormat;
    region: Region;
    score: number;
    total: number;
    durationSeconds: number;
  }) => void;
  onSwitchToExplorer: (category: string) => void;
}

interface MissedSqliteRecord {
  question: SqliteTriviaQuestion;
  userAnswer: string;
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const SqliteTriviaQuizArena: React.FC<SqliteTriviaQuizArenaProps> = ({
  initialCategory = 'All',
  initialSubcategory = 'All',
  onRecordSession,
  onSwitchToExplorer,
}) => {
  const [stats, setStats] = useState<SqliteTriviaStats | null>(null);
  const [category, setCategory] = useState<string>(initialCategory);
  const [subcategory, setSubcategory] = useState<string>(initialSubcategory);
  const [difficulty, setDifficulty] = useState<string>('All');
  const [format, setFormat] = useState<QuizFormat>('multiple-choice');
  const [length, setLength] = useState<10 | 20 | 50 | 100>(15 as any);

  const [phase, setPhase] = useState<'setup' | 'active' | 'summary'>('setup');
  const [isLoadingQuiz, setIsLoadingQuiz] = useState<boolean>(false);
  const [questions, setQuestions] = useState<SqliteTriviaQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [bestSessionStreak, setBestSessionStreak] = useState<number>(0);
  const [startTime, setStartTime] = useState<number>(0);
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);

  const [selectedChoice, setSelectedChoice] = useState<string | null>(null);
  const [typedInput, setTypedInput] = useState<string>('');
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [wasCorrect, setWasCorrect] = useState<boolean>(false);
  const [missedRecords, setMissedRecords] = useState<MissedSqliteRecord[]>([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    fetchTriviaStats()
      .then((d) => setStats(d))
      .catch(() => {});
  }, []);

  const startNewQuiz = useCallback(
    async (customQuestions?: SqliteTriviaQuestion[]) => {
      if (customQuestions && customQuestions.length > 0) {
        setQuestions(
          customQuestions.map((q) => ({
            ...q,
            choices: shuffle(q.choices),
          }))
        );
        setCurrentIndex(0);
        setScore(0);
        setStreak(0);
        setBestSessionStreak(0);
        setSelectedChoice(null);
        setTypedInput('');
        setIsSubmitted(false);
        setWasCorrect(false);
        setMissedRecords([]);
        setStartTime(Date.now());
        setPhase('active');
        return;
      }

      setIsLoadingQuiz(true);
      try {
        const fetched = await fetchTriviaQuiz({
          category,
          subcategory,
          difficulty,
          limit: length || 15,
        });
        if (fetched.length === 0) return;

        setQuestions(
          fetched.map((q) => ({
            ...q,
            choices: shuffle(q.choices),
          }))
        );
        setCurrentIndex(0);
        setScore(0);
        setStreak(0);
        setBestSessionStreak(0);
        setSelectedChoice(null);
        setTypedInput('');
        setIsSubmitted(false);
        setWasCorrect(false);
        setMissedRecords([]);
        setStartTime(Date.now());
        setPhase('active');
      } finally {
        setIsLoadingQuiz(false);
      }
    },
    [category, subcategory, difficulty, length]
  );

  useEffect(() => {
    if (phase === 'active' && format === 'typing' && !isSubmitted) {
      inputRef.current?.focus();
    }
  }, [phase, currentIndex, format, isSubmitted]);

  const handleChoiceSelect = (choice: string) => {
    if (isSubmitted || !currentQuestion) return;

    const correct = choice === currentQuestion.answer;
    setSelectedChoice(choice);
    setIsSubmitted(true);
    setWasCorrect(correct);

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
          userAnswer: choice,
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

    const correct = isAnswerMatch(typedInput, [currentQuestion.answer]);
    setIsSubmitted(true);
    setWasCorrect(correct);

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
        },
      ]);
    }
  };

  const handleGiveUpTyping = () => {
    if (isSubmitted || !currentQuestion) return;
    setIsSubmitted(true);
    setWasCorrect(false);
    setStreak(0);
    setMissedRecords((prev) => [
      ...prev,
      {
        question: currentQuestion,
        userAnswer: '(Skipped)',
      },
    ]);
  };

  const handleNextQuestion = () => {
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedChoice(null);
      setTypedInput('');
      setIsSubmitted(false);
      setWasCorrect(false);
    } else {
      const duration = Math.max(1, Math.round((Date.now() - startTime) / 1000));
      setElapsedSeconds(duration);
      onRecordSession({
        questionType: `SQLite GK (${category})`,
        format,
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
    const availableSubcategories =
      stats?.subcategories.filter((s) => category === 'All' || s.category === category) || [];

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-violet-400">
                <Database className="w-3.5 h-3.5" />
                SQLite Megabank • {stats ? stats.totalQuestions.toLocaleString() : '33,579'} Questions
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold text-white mt-1">
                General Knowledge SQLite Quiz Arena
              </h2>
              <p className="text-slate-400 text-sm mt-1">
                Draw random questions directly from your local 33,500+ question SQLite database across 8 major domains.
              </p>
            </div>
            <button
              onClick={() => onSwitchToExplorer(category)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-800 text-slate-200 text-xs font-medium transition cursor-pointer self-start"
            >
              <BookOpen className="w-4 h-4 text-violet-400" />
              Browse SQLite Database
            </button>
          </div>

          {/* 1. Domain Category Selector */}
          <div className="space-y-3">
            <label className="block text-sm font-semibold text-slate-200 flex items-center gap-2">
              <Layers className="w-4 h-4 text-violet-400" />
              1. Choose Knowledge Category
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              <button
                onClick={() => {
                  setCategory('All');
                  setSubcategory('All');
                }}
                className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                  category === 'All'
                    ? 'bg-violet-600/20 border-violet-500 text-white shadow-sm'
                    : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                }`}
              >
                <span className="font-bold text-xs sm:text-sm">All 8 Domains Combined</span>
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-violet-500/15 text-violet-300">
                  {stats ? stats.totalQuestions.toLocaleString() : '33.5k'}
                </span>
              </button>

              {stats?.categories.map((cat) => {
                const active = category === cat.category;
                return (
                  <button
                    key={cat.category}
                    onClick={() => {
                      setCategory(cat.category);
                      setSubcategory('All');
                    }}
                    className={`p-3.5 rounded-xl border text-left transition cursor-pointer flex items-center justify-between ${
                      active
                        ? 'bg-violet-600/20 border-violet-500 text-white shadow-sm'
                        : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    <span className="font-bold text-xs sm:text-sm truncate mr-2">
                      {cat.category}
                    </span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-800 text-violet-300 shrink-0">
                      {cat.count.toLocaleString()}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 2. Sub-Topic & Difficulty */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-slate-200">
                2. Specific Sub-Topic Filter
              </label>
              <select
                aria-label="Select Sub-Topic"
                value={subcategory}
                onChange={(e) => setSubcategory(e.target.value)}
                className="w-full bg-slate-950 border border-slate-800 text-slate-100 text-sm rounded-xl px-3.5 py-3 focus:outline-none focus:border-violet-500 cursor-pointer"
              >
                <option value="All">All Sub-Topics ({availableSubcategories.length})</option>
                {availableSubcategories.map((sub) => (
                  <option key={`${sub.category}-${sub.subcategory}`} value={sub.subcategory}>
                    {sub.subcategory} ({sub.count.toLocaleString()} questions)
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              <label className="block text-sm font-semibold text-slate-200">
                3. Difficulty Level
              </label>
              <div className="grid grid-cols-4 gap-2">
                {(['All', 'easy', 'medium', 'hard'] as const).map((diff) => {
                  const active = difficulty === diff;
                  return (
                    <button
                      key={diff}
                      onClick={() => setDifficulty(diff)}
                      className={`py-2.5 px-2 rounded-xl border text-center font-semibold text-xs capitalize transition cursor-pointer ${
                        active
                          ? 'bg-violet-600 border-violet-500 text-white shadow-sm'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {diff}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. Answer Format & 5. Number of Questions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                4. Answer Format
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => setFormat('multiple-choice')}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    format === 'multiple-choice'
                      ? 'bg-violet-600/15 border-violet-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <LayoutGrid className="w-4 h-4 text-violet-400" />
                    Multiple Choice
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Verified options from SQLite</p>
                </button>

                <button
                  onClick={() => setFormat('typing')}
                  className={`p-3.5 rounded-xl border text-left transition cursor-pointer ${
                    format === 'typing'
                      ? 'bg-violet-600/15 border-violet-500 text-white'
                      : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-2 font-semibold text-sm text-white">
                    <Keyboard className="w-4 h-4 text-emerald-400" />
                    Typing Recall
                  </div>
                  <p className="text-xs text-slate-400 mt-1">Type the answer directly</p>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              <label className="block text-sm font-semibold text-slate-200">
                5. Number of Questions per Round
              </label>
              <div className="grid grid-cols-4 gap-2.5">
                {([10, 20, 50, 100] as const).map((len) => {
                  const active = length === len;
                  return (
                    <button
                      key={len}
                      onClick={() => setLength(len)}
                      className={`py-3 px-2 rounded-xl border text-center font-semibold text-sm transition cursor-pointer ${
                        active
                          ? 'bg-violet-600 border-violet-500 text-white shadow-sm'
                          : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      {len}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Start CTA */}
          <div className="pt-4 border-t border-slate-800 flex items-center justify-end">
            <button
              disabled={isLoadingQuiz}
              onClick={() => startNewQuiz()}
              className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-base shadow-lg shadow-violet-950/60 transition cursor-pointer disabled:opacity-50"
            >
              <Play className="w-5 h-5 fill-current" />
              {isLoadingQuiz ? 'Querying SQLite...' : 'Launch SQLite Quiz'}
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
        <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl text-center space-y-6">
          <div className="w-16 h-16 rounded-2xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center mx-auto text-violet-400">
            <Trophy className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-violet-400">
              SQLite General Knowledge Session Complete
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
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Draw New Random Set from SQLite
            </button>

            {missedRecords.length > 0 && (
              <button
                onClick={() => startNewQuiz(missedRecords.map((m) => m.question))}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/40 text-amber-300 font-semibold text-sm transition cursor-pointer"
              >
                <Flame className="w-4 h-4" />
                Retry {missedRecords.length} Missed Questions
              </button>
            )}

            <button
              onClick={() => setPhase('setup')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium text-sm transition cursor-pointer"
            >
              Change Category / Settings
            </button>
          </div>
        </div>

        {missedRecords.length > 0 && (
          <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-lg font-bold text-white">Review Missed Questions</h3>
            <div className="divide-y divide-slate-800">
              {missedRecords.map((rec, idx) => (
                <div
                  key={`${rec.question.id}-${idx}`}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="text-[11px] text-violet-400 font-semibold">
                      {rec.question.category} • {rec.question.subcategory} (#{rec.question.id})
                    </div>
                    <div className="font-semibold text-white text-sm">{rec.question.question}</div>
                  </div>
                  <div className="text-xs sm:text-right shrink-0">
                    <div className="text-rose-400">Your answer: {rec.userAnswer}</div>
                    <div className="text-emerald-400 font-medium">
                      Correct: {rec.question.answer}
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

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      {/* Top Quiz HUD Bar */}
      <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-4 flex items-center justify-between gap-4">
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
          className="h-full bg-violet-500 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Question Card */}
      <div className="bg-slate-900/85 border border-slate-800 rounded-2xl p-6 sm:p-8 shadow-xl space-y-7">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="px-3 py-1 rounded-full bg-violet-500/10 border border-violet-500/30 text-xs font-semibold text-violet-300">
              {currentQuestion.category} • {currentQuestion.subcategory}
            </span>
            <span className="px-2.5 py-1 rounded-full bg-slate-800 text-[11px] font-mono text-slate-400">
              SQLite #{currentQuestion.id}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug max-w-2xl whitespace-pre-line">
            {currentQuestion.question}
          </h3>
        </div>

        {/* Multiple Choice Options */}
        {format === 'multiple-choice' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQuestion.choices.map((choice) => {
              const isTarget = choice === currentQuestion.answer;
              const isSelected = selectedChoice === choice;

              let btnStyle =
                'bg-slate-950/70 border-slate-800 hover:border-violet-500/60 hover:bg-slate-900 text-slate-100';
              if (isSubmitted) {
                if (isTarget) {
                  btnStyle = 'bg-emerald-500/20 border-emerald-500 text-emerald-200';
                } else if (isSelected && !isTarget) {
                  btnStyle = 'bg-rose-500/20 border-rose-500 text-rose-200';
                } else {
                  btnStyle = 'bg-slate-950/40 border-slate-800/60 text-slate-500 opacity-65';
                }
              }

              return (
                <button
                  key={choice}
                  disabled={isSubmitted}
                  onClick={() => handleChoiceSelect(choice)}
                  className={`p-4 rounded-xl border-2 text-left transition flex items-center justify-between gap-3 cursor-pointer ${btnStyle}`}
                >
                  <span className="font-semibold text-sm sm:text-base leading-snug">{choice}</span>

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
        {format === 'typing' && (
          <form onSubmit={handleTypingSubmit} className="space-y-4 max-w-lg mx-auto">
            <input
              ref={inputRef}
              type="text"
              disabled={isSubmitted}
              value={typedInput}
              onChange={(e) => setTypedInput(e.target.value)}
              placeholder="Type your answer..."
              className={`w-full px-4 py-3.5 rounded-xl bg-slate-950 border-2 text-base text-white placeholder:text-slate-500 focus:outline-none transition ${
                !isSubmitted
                  ? 'border-slate-700 focus:border-violet-500'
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
                  className="px-6 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-500 text-white font-semibold text-sm transition cursor-pointer"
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
                  {wasCorrect ? 'Correct!' : `Not quite — Correct answer: ${currentQuestion.answer}`}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  Source: {currentQuestion.source} • Category: {currentQuestion.category} (
                  {currentQuestion.subcategory})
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
