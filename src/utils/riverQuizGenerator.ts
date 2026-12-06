import { RIVERS_DATA, getRiversByRegion } from '../data/riversData';
import type { CountryMastery } from '../types/geography';
import type {
  RiverData,
  RiverQuizConfig,
  RiverQuizQuestion,
  RiverQuizQuestionType,
} from '../types/rivers';

const CONCRETE_RIVER_TYPES: Exclude<RiverQuizQuestionType, 'mixed'>[] = [
  'river-to-mouth',
  'river-to-country',
  'city-or-fact-to-river',
  'river-to-source',
  'longer-river',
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
 * Picks 3 smart distractor rivers for a target river, ensuring distinct labels
 * for the active question type (e.g., distinct mouths or distinct primary countries).
 */
function pickRiverDistractors(
  target: RiverData,
  qType: Exclude<RiverQuizQuestionType, 'mixed'>,
  count = 3
): RiverData[] {
  const sameRegion = RIVERS_DATA.filter(
    (r) => r.id !== target.id && r.region === target.region
  );
  const otherRegions = RIVERS_DATA.filter(
    (r) => r.id !== target.id && r.region !== target.region
  );

  const candidates = [...shuffle(sameRegion), ...shuffle(otherRegions)];
  const selected: RiverData[] = [];
  const usedLabels = new Set<string>();

  const getOptionKey = (r: RiverData): string => {
    switch (qType) {
      case 'river-to-mouth':
        return r.mouth.toLowerCase();
      case 'river-to-country':
        return r.primaryCountry.toLowerCase();
      case 'river-to-source':
        return r.source.toLowerCase();
      case 'city-or-fact-to-river':
      case 'longer-river':
        return r.id;
    }
  };

  usedLabels.add(getOptionKey(target));

  for (const candidate of candidates) {
    if (selected.length >= count) break;
    const key = getOptionKey(candidate);
    if (usedLabels.has(key)) continue;

    // For 'river-to-country', also avoid picking a distractor whose primaryCountry is in target.countries
    if (
      qType === 'river-to-country' &&
      target.countries.some((c) => c.toLowerCase() === candidate.primaryCountry.toLowerCase())
    ) {
      continue;
    }

    // For 'longer-river', ensure the target river is strictly longer than all 3 distractors
    // OR we just pick 4 rivers and set targetRiver to the longest among the 4!
    selected.push(candidate);
    usedLabels.add(key);
  }

  return selected;
}

export function generateRiverQuizQuestions(
  config: RiverQuizConfig,
  masteryMap: Record<string, CountryMastery>
): RiverQuizQuestion[] {
  let pool = getRiversByRegion(config.region);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((r) => {
      const m = masteryMap[`river_${r.id}`];
      return !m || m.incorrectCount > 0 || m.streak < 2;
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

  const selectedRivers = shuffledPool.slice(0, maxCount);

  return selectedRivers.map((initialTarget, idx) => {
    let qType: Exclude<RiverQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      const validTypes =
        config.format === 'typing'
          ? CONCRETE_RIVER_TYPES.filter((t) => t !== 'longer-river')
          : CONCRETE_RIVER_TYPES;
      qType = validTypes[idx % validTypes.length];
    } else {
      qType = config.questionType;
    }

    // 'longer-river' is always multiple-choice comparison
    const effectiveFormat = qType === 'longer-river' ? 'multiple-choice' : config.format;

    const distractors = pickRiverDistractors(initialTarget, qType, 3);
    const fourRivers = shuffle([initialTarget, ...distractors]);

    // If 'longer-river', the correct target answer is the longest river among the 4 options
    const targetRiver =
      qType === 'longer-river'
        ? [...fourRivers].sort((a, b) => b.lengthKm - a.lengthKm)[0]
        : initialTarget;

    return {
      id: `river-${targetRiver.id}-${qType}-${idx}`,
      type: qType,
      format: effectiveFormat,
      targetRiver,
      options: fourRivers,
    };
  });
}
