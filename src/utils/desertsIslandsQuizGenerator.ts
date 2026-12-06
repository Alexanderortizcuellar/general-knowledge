import {
  DESERTS_ISLANDS_DATA,
  getDesertsIslandsByFilters,
} from '../data/desertsIslandsData';
import type {
  DesertIslandData,
  DesertsIslandsQuizConfig,
  DesertsIslandsQuizQuestion,
  DesertsIslandsQuizQuestionType,
} from '../types/desertsIslands';
import type { CountryMastery } from '../types/geography';

const CONCRETE_TYPES: Exclude<DesertsIslandsQuizQuestionType, 'mixed'>[] = [
  'landform-to-country',
  'landform-to-subtype-or-feature',
  'clue-to-landform',
  'larger-landform',
  'country-and-feature-to-landform',
];

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickDesertIslandDistractors(
  target: DesertIslandData,
  qType: Exclude<DesertsIslandsQuizQuestionType, 'mixed'>,
  count = 3
): DesertIslandData[] {
  // Prefer same kind (Desert vs Desert, Island vs Island) so options are plausible
  const sameKindSameRegion = DESERTS_ISLANDS_DATA.filter(
    (item) =>
      item.id !== target.id &&
      item.kind === target.kind &&
      item.region === target.region
  );
  const sameKindOtherRegion = DESERTS_ISLANDS_DATA.filter(
    (item) =>
      item.id !== target.id &&
      item.kind === target.kind &&
      item.region !== target.region
  );
  const otherKind = DESERTS_ISLANDS_DATA.filter(
    (item) => item.id !== target.id && item.kind !== target.kind
  );

  const candidates = [
    ...shuffle(sameKindSameRegion),
    ...shuffle(sameKindOtherRegion),
    ...shuffle(otherKind),
  ];

  const selected: DesertIslandData[] = [];
  const usedKeys = new Set<string>();

  const getOptionKey = (item: DesertIslandData): string => {
    switch (qType) {
      case 'landform-to-country':
        return item.primaryCountry.toLowerCase();
      case 'landform-to-subtype-or-feature':
        return item.keyFeature.toLowerCase();
      case 'clue-to-landform':
      case 'larger-landform':
      case 'country-and-feature-to-landform':
        return item.id;
    }
  };

  usedKeys.add(getOptionKey(target));

  for (const candidate of candidates) {
    if (selected.length >= count) break;
    const key = getOptionKey(candidate);
    if (usedKeys.has(key)) continue;

    if (
      qType === 'landform-to-country' &&
      target.countries.some((c) => c.toLowerCase() === candidate.primaryCountry.toLowerCase())
    ) {
      continue;
    }

    selected.push(candidate);
    usedKeys.add(key);
  }

  return selected;
}

export function generateDesertsIslandsQuizQuestions(
  config: DesertsIslandsQuizConfig,
  masteryMap: Record<string, CountryMastery>
): DesertsIslandsQuizQuestion[] {
  let pool = getDesertsIslandsByFilters(config.region, config.kindFilter);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((item) => {
      const rec = masteryMap[`landform_${item.id}`];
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

  return selectedItems.map((initialTarget, idx) => {
    let qType: Exclude<DesertsIslandsQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      const validTypes =
        config.format === 'typing'
          ? CONCRETE_TYPES.filter((t) => t !== 'larger-landform')
          : CONCRETE_TYPES;
      qType = validTypes[idx % validTypes.length];
    } else {
      qType = config.questionType;
    }

    const effectiveFormat = qType === 'larger-landform' ? 'multiple-choice' : config.format;
    const distractors = pickDesertIslandDistractors(initialTarget, qType, 3);
    const fourItems = shuffle([initialTarget, ...distractors]);

    const targetItem =
      qType === 'larger-landform'
        ? [...fourItems].sort((a, b) => b.areaKm2 - a.areaKm2)[0]
        : initialTarget;

    return {
      id: `landform-${targetItem.id}-${qType}-${idx}`,
      type: qType,
      format: effectiveFormat,
      targetItem,
      options: fourItems,
    };
  });
}
