import { useCallback, useEffect, useState } from 'react';
import type { CountryMastery, QuizHistoryEntry } from '../types/geography';

const MASTERY_STORAGE_KEY = 'omnis_gk_country_mastery_v1';
const HISTORY_STORAGE_KEY = 'omnis_gk_quiz_history_v1';

export function useProgressStorage() {
  const [masteryMap, setMasteryMap] = useState<Record<string, CountryMastery>>(() => {
    try {
      const raw = localStorage.getItem(MASTERY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [history, setHistory] = useState<QuizHistoryEntry[]>(() => {
    try {
      const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MASTERY_STORAGE_KEY, JSON.stringify(masteryMap));
    } catch {
      // ignore storage quota errors
    }
  }, [masteryMap]);

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // ignore storage quota errors
    }
  }, [history]);

  const recordAnswer = useCallback((cca2: string, isCorrect: boolean) => {
    setMasteryMap((prev) => {
      const existing = prev[cca2] || {
        cca2,
        correctCount: 0,
        incorrectCount: 0,
        lastPracticed: 0,
        streak: 0,
      };

      return {
        ...prev,
        [cca2]: {
          cca2,
          correctCount: existing.correctCount + (isCorrect ? 1 : 0),
          incorrectCount: existing.incorrectCount + (isCorrect ? 0 : 1),
          lastPracticed: Date.now(),
          streak: isCorrect ? existing.streak + 1 : 0,
        },
      };
    });
  }, []);

  const recordQuizSession = useCallback((entry: Omit<QuizHistoryEntry, 'id' | 'date'>) => {
    const newEntry: QuizHistoryEntry = {
      ...entry,
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      date: Date.now(),
    };
    setHistory((prev) => [newEntry, ...prev.slice(0, 49)]);
  }, []);

  const resetProgress = useCallback(() => {
    setMasteryMap({});
    setHistory([]);
    localStorage.removeItem(MASTERY_STORAGE_KEY);
    localStorage.removeItem(HISTORY_STORAGE_KEY);
  }, []);

  return {
    masteryMap,
    history,
    recordAnswer,
    recordQuizSession,
    resetProgress,
  };
}
