import { MARITIME_DATA, getMaritimeByRegion } from '../data/maritimeData';
import type { CountryMastery } from '../types/geography';
import type {
  MaritimeData,
  MaritimeQuizConfig,
  MaritimeQuizQuestion,
  MaritimeQuizQuestionType,
} from '../types/maritime';

const CONCRETE_MARITIME_TYPES: Exclude<MaritimeQuizQuestionType, 'mixed'>[] = [
  'waterway-to-connected-waters',
  'waterway-to-separated-lands',
  'waterway-to-country',
  'waters-to-waterway',
  'clue-to-waterway',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Picks 3 smart distractor waterways for a target item, avoiding duplicate option labels.
 */
function pickMaritimeDistractors(
  target: MaritimeData,
  qType: Exclude<MaritimeQuizQuestionType, 'mixed'>,
  count = 3
): MaritimeData[] {
  const sameCategory = MARITIME_DATA.filter(
    (m) => m.id !== target.id && m.category === target.category
  );
  const otherItems = MARITIME_DATA.filter(
    (m) => m.id !== target.id && m.category !== target.category
  );

  const candidates = [...shuffle(sameCategory), ...shuffle(otherItems)];
  const selected: MaritimeData[] = [];
  const usedKeys = new Set<string>();

  const getOptionKey = (m: MaritimeData): string => {
    switch (qType) {
      case 'waterway-to-connected-waters':
        return m.connectsWaters.toLowerCase();
      case 'waterway-to-separated-lands':
        return m.separatesLandmasses.toLowerCase();
      case 'waterway-to-country':
        return m.primaryCountry.toLowerCase();
      case 'waters-to-waterway':
      case 'clue-to-waterway':
        return m.id;
    }
  };

  usedKeys.add(getOptionKey(target));

  for (const candidate of candidates) {
    if (selected.length >= count) break;
    const key = getOptionKey(candidate);
    if (usedKeys.has(key)) continue;

    if (
      qType === 'waterway-to-country' &&
      target.countries.some((c) => c.toLowerCase() === candidate.primaryCountry.toLowerCase())
    ) {
      continue;
    }

    selected.push(candidate);
    usedKeys.add(key);
  }

  return selected;
}

export function generateMaritimeQuizQuestions(
  config: MaritimeQuizConfig,
  masteryMap: Record<string, CountryMastery>
): MaritimeQuizQuestion[] {
  let pool = getMaritimeByRegion(config.region);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((m) => {
      const rec = masteryMap[`maritime_${m.id}`];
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
    let qType: Exclude<MaritimeQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      qType = CONCRETE_MARITIME_TYPES[idx % CONCRETE_MARITIME_TYPES.length];
    } else {
      qType = config.questionType;
    }

    const distractors = pickMaritimeDistractors(target, qType, 3);
    const options = shuffle([target, ...distractors]);

    return {
      id: `maritime-${target.id}-${qType}-${idx}`,
      type: qType,
      format: config.format,
      targetMaritime: target,
      options,
    };
  });
}
