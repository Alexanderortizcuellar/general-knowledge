import {
  SCIENCE_ASTRONOMY_DATA,
  getScienceByCategory,
} from '../data/scienceData';
import type { CountryMastery } from '../types/geography';
import type {
  ScienceQuizConfig,
  ScienceQuizQuestion,
  ScienceQuizQuestionType,
  ScienceTopicData,
} from '../types/science';

const CONCRETE_SCIENCE_TYPES: Exclude<ScienceQuizQuestionType, 'mixed'>[] = [
  'topic-to-property',
  'property-to-topic',
  'topic-to-parent-or-scientist',
  'clue-to-topic',
  'metric-to-topic',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickScienceDistractors(
  target: ScienceTopicData,
  qType: Exclude<ScienceQuizQuestionType, 'mixed'>,
  count = 3
): ScienceTopicData[] {
  const sameCategory = SCIENCE_ASTRONOMY_DATA.filter(
    (item) => item.id !== target.id && item.category === target.category
  );
  const otherCategories = SCIENCE_ASTRONOMY_DATA.filter(
    (item) => item.id !== target.id && item.category !== target.category
  );

  const candidates = [...shuffle(sameCategory), ...shuffle(otherCategories)];
  const selected: ScienceTopicData[] = [];
  const usedKeys = new Set<string>();

  const getOptionKey = (item: ScienceTopicData): string => {
    switch (qType) {
      case 'topic-to-property':
        return item.signatureProperty.toLowerCase();
      case 'topic-to-parent-or-scientist':
        return item.parentOrDiscoverer.toLowerCase();
      case 'property-to-topic':
      case 'clue-to-topic':
      case 'metric-to-topic':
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

export function generateScienceQuizQuestions(
  config: ScienceQuizConfig,
  masteryMap: Record<string, CountryMastery>
): ScienceQuizQuestion[] {
  let pool = getScienceByCategory(config.categoryFilter);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((item) => {
      const rec = masteryMap[`science_${item.id}`];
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
    let qType: Exclude<ScienceQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      qType = CONCRETE_SCIENCE_TYPES[idx % CONCRETE_SCIENCE_TYPES.length];
    } else {
      qType = config.questionType;
    }

    const distractors = pickScienceDistractors(target, qType, 3);
    const options = shuffle([target, ...distractors]);

    return {
      id: `science-${target.id}-${qType}-${idx}`,
      type: qType,
      format: config.format,
      targetTopic: target,
      options,
    };
  });
}
