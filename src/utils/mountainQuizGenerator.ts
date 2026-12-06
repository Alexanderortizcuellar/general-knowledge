import { MOUNTAINS_DATA, getMountainsByRegion } from '../data/mountainsData';
import type { CountryMastery } from '../types/geography';
import type {
  MountainData,
  MountainQuizConfig,
  MountainQuizQuestion,
  MountainQuizQuestionType,
} from '../types/mountains';

const CONCRETE_MOUNTAIN_TYPES: Exclude<MountainQuizQuestionType, 'mixed'>[] = [
  'peak-to-range',
  'peak-to-country',
  'clue-to-peak',
  'taller-peak',
  'range-and-country-to-peak',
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
 * Picks 3 smart distractor peaks for a target mountain, avoiding duplicate option labels
 * (e.g., avoiding 2 options that both say 'Himalayas' or 'Nepal').
 */
function pickMountainDistractors(
  target: MountainData,
  qType: Exclude<MountainQuizQuestionType, 'mixed'>,
  count = 3
): MountainData[] {
  const sameRegion = MOUNTAINS_DATA.filter(
    (m) => m.id !== target.id && m.region === target.region
  );
  const otherRegions = MOUNTAINS_DATA.filter(
    (m) => m.id !== target.id && m.region !== target.region
  );

  // For 'peak-to-range', we want diverse ranges from around the world if the region has many peaks in the same range
  const candidates =
    qType === 'peak-to-range'
      ? shuffle([...sameRegion, ...otherRegions])
      : [...shuffle(sameRegion), ...shuffle(otherRegions)];

  const selected: MountainData[] = [];
  const usedKeys = new Set<string>();

  const getOptionKey = (m: MountainData): string => {
    switch (qType) {
      case 'peak-to-range':
        return m.acceptedRanges[0].toLowerCase();
      case 'peak-to-country':
        return m.primaryCountry.toLowerCase();
      case 'clue-to-peak':
      case 'taller-peak':
      case 'range-and-country-to-peak':
        return m.id;
    }
  };

  usedKeys.add(getOptionKey(target));

  for (const candidate of candidates) {
    if (selected.length >= count) break;
    const key = getOptionKey(candidate);
    if (usedKeys.has(key)) continue;

    if (
      qType === 'peak-to-country' &&
      target.countries.some((c) => c.toLowerCase() === candidate.primaryCountry.toLowerCase())
    ) {
      continue;
    }

    selected.push(candidate);
    usedKeys.add(key);
  }

  return selected;
}

export function generateMountainQuizQuestions(
  config: MountainQuizConfig,
  masteryMap: Record<string, CountryMastery>
): MountainQuizQuestion[] {
  let pool = getMountainsByRegion(config.region);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((m) => {
      const rec = masteryMap[`mountain_${m.id}`];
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

  const selectedMountains = shuffledPool.slice(0, maxCount);

  return selectedMountains.map((initialTarget, idx) => {
    let qType: Exclude<MountainQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      const validTypes =
        config.format === 'typing'
          ? CONCRETE_MOUNTAIN_TYPES.filter((t) => t !== 'taller-peak')
          : CONCRETE_MOUNTAIN_TYPES;
      qType = validTypes[idx % validTypes.length];
    } else {
      qType = config.questionType;
    }

    const effectiveFormat = qType === 'taller-peak' ? 'multiple-choice' : config.format;

    const distractors = pickMountainDistractors(initialTarget, qType, 3);
    const fourPeaks = shuffle([initialTarget, ...distractors]);

    const targetMountain =
      qType === 'taller-peak'
        ? [...fourPeaks].sort((a, b) => b.elevationM - a.elevationM)[0]
        : initialTarget;

    return {
      id: `mountain-${targetMountain.id}-${qType}-${idx}`,
      type: qType,
      format: effectiveFormat,
      targetMountain,
      options: fourPeaks,
    };
  });
}
