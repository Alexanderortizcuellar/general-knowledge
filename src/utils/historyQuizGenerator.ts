import { CIVILIZATIONS_DATA, getCivilizationsByRegion } from '../data/historyData';
import type { CountryMastery } from '../types/geography';
import type {
  CivilizationData,
  HistoryQuizConfig,
  HistoryQuizQuestion,
  HistoryQuizQuestionType,
} from '../types/history';

const CONCRETE_HISTORY_TYPES: Exclude<HistoryQuizQuestionType, 'mixed'>[] = [
  'empire-to-capital',
  'capital-to-empire',
  'rulers-to-empire',
  'empire-to-rulers',
  'achievement-to-empire',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickHistoryDistractors(
  target: CivilizationData,
  qType: Exclude<HistoryQuizQuestionType, 'mixed'>,
  count = 3
): CivilizationData[] {
  const sameRegion = CIVILIZATIONS_DATA.filter(
    (c) => c.id !== target.id && c.region === target.region
  );
  const otherRegions = CIVILIZATIONS_DATA.filter(
    (c) => c.id !== target.id && c.region !== target.region
  );

  const candidates = [...shuffle(sameRegion), ...shuffle(otherRegions)];
  const selected: CivilizationData[] = [];
  const usedKeys = new Set<string>();

  const getOptionKey = (c: CivilizationData): string => {
    switch (qType) {
      case 'empire-to-capital':
        return c.capital.toLowerCase();
      case 'empire-to-rulers':
        return c.notableRulers.toLowerCase();
      case 'capital-to-empire':
      case 'rulers-to-empire':
      case 'achievement-to-empire':
        return c.id;
    }
  };

  usedKeys.add(getOptionKey(target));

  for (const candidate of candidates) {
    if (selected.length >= count) break;
    const key = getOptionKey(candidate);
    if (usedKeys.has(key)) continue;

    // Avoid picking a distractor that shares any accepted capital with the target
    if (
      (qType === 'empire-to-capital' || qType === 'capital-to-empire') &&
      candidate.acceptedCapitals.some((cap) =>
        target.acceptedCapitals.some((tCap) => tCap.toLowerCase() === cap.toLowerCase())
      )
    ) {
      continue;
    }

    selected.push(candidate);
    usedKeys.add(key);
  }

  return selected;
}

export function generateHistoryQuizQuestions(
  config: HistoryQuizConfig,
  masteryMap: Record<string, CountryMastery>
): HistoryQuizQuestion[] {
  let pool = getCivilizationsByRegion(config.region);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((c) => {
      const rec = masteryMap[`history_${c.id}`];
      return !rec || rec.incorrectCount > 0 || rec.streak < 2;
    });
    if (weakPool.length >= 4) {
      pool = weakPool;
    }
  }

  const shuffledPool = shuffle(pool);
  const maxCount =
    config.length === 'all'
      ? shuffledPool.length
      : Math.min(config.length, shuffledPool.length);

  const selectedItems = shuffledPool.slice(0, maxCount);

  return selectedItems.map((target, idx) => {
    let qType: Exclude<HistoryQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      qType = CONCRETE_HISTORY_TYPES[idx % CONCRETE_HISTORY_TYPES.length];
    } else {
      qType = config.questionType;
    }

    const distractors = pickHistoryDistractors(target, qType, 3);
    const options = shuffle([target, ...distractors]);

    return {
      id: `history-${target.id}-${qType}-${idx}`,
      type: qType,
      format: config.format,
      targetCiv: target,
      options,
    };
  });
}
