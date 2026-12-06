import { ANATOMY_DATA, getAnatomyBySystem } from '../data/anatomyData';
import type {
  AnatomyItemData,
  AnatomyQuizConfig,
  AnatomyQuizQuestion,
  AnatomyQuizQuestionType,
} from '../types/anatomy';
import type { CountryMastery } from '../types/geography';

const CONCRETE_ANATOMY_TYPES: Exclude<AnatomyQuizQuestionType, 'mixed'>[] = [
  'structure-to-system',
  'structure-to-function',
  'function-to-structure',
  'location-and-metric-to-structure',
  'clue-to-structure',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickAnatomyDistractors(
  target: AnatomyItemData,
  qType: Exclude<AnatomyQuizQuestionType, 'mixed'>,
  count = 3
): AnatomyItemData[] {
  const sameSystem = ANATOMY_DATA.filter(
    (item) => item.id !== target.id && item.system === target.system
  );
  const otherSystems = ANATOMY_DATA.filter(
    (item) => item.id !== target.id && item.system !== target.system
  );

  // For 'structure-to-system', we must pick distractors from different body systems so all 4 options show distinct systems!
  const candidates =
    qType === 'structure-to-system'
      ? shuffle(otherSystems)
      : [...shuffle(sameSystem), ...shuffle(otherSystems)];

  const selected: AnatomyItemData[] = [];
  const usedKeys = new Set<string>();

  const getOptionKey = (item: AnatomyItemData): string => {
    switch (qType) {
      case 'structure-to-system':
        return item.system.toLowerCase();
      case 'structure-to-function':
        return item.primaryFunction.toLowerCase();
      case 'function-to-structure':
      case 'location-and-metric-to-structure':
      case 'clue-to-structure':
        return item.id;
    }
  };

  usedKeys.add(getOptionKey(target));

  for (const candidate of candidates) {
    if (selected.length >= count) break;
    const key = getOptionKey(candidate);
    if (usedKeys.has(key)) continue;

    selected.push(candidate);
    usedKeys.add(key);
  }

  return selected;
}

export function generateAnatomyQuizQuestions(
  config: AnatomyQuizConfig,
  masteryMap: Record<string, CountryMastery>
): AnatomyQuizQuestion[] {
  let pool = getAnatomyBySystem(config.systemFilter);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((item) => {
      const rec = masteryMap[`anatomy_${item.id}`];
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
    let qType: Exclude<AnatomyQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      // If user filtered to a single system, avoid 'structure-to-system' since they already know which system they picked
      const validTypes =
        config.systemFilter !== 'All'
          ? CONCRETE_ANATOMY_TYPES.filter((t) => t !== 'structure-to-system')
          : CONCRETE_ANATOMY_TYPES;
      qType = validTypes[idx % validTypes.length];
    } else {
      qType = config.questionType;
    }

    const distractors = pickAnatomyDistractors(target, qType, 3);
    const options = shuffle([target, ...distractors]);

    return {
      id: `anatomy-${target.id}-${qType}-${idx}`,
      type: qType,
      format: config.format,
      targetItem: target,
      options,
    };
  });
}
