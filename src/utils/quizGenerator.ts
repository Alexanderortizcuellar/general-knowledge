import { COUNTRIES_DATA, getCountriesByRegion } from '../data/countriesData';
import type {
  ConcreteQuizQuestionType,
  CountryData,
  CountryMastery,
  QuizConfig,
  QuizFormat,
  QuizQuestion,
} from '../types/geography';

const CONCRETE_TYPES: ConcreteQuizQuestionType[] = [
  'country-to-capital',
  'capital-to-country',
  'flag-to-country',
  'country-to-flag',
  'flag-to-capital',
];

const FLAG_BIDIRECTIONAL_TYPES: ConcreteQuizQuestionType[] = [
  'flag-to-country',
  'country-to-flag',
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
 * Picks 3 smart distractor countries for a target country, prioritizing the same
 * subregion or region so multiple-choice options feel challenging and plausible.
 */
function pickDistractors(target: CountryData, count = 3): CountryData[] {
  const sameSubregion = COUNTRIES_DATA.filter(
    (c) => c.cca2 !== target.cca2 && c.subregion === target.subregion
  );
  const sameRegion = COUNTRIES_DATA.filter(
    (c) =>
      c.cca2 !== target.cca2 &&
      c.region === target.region &&
      c.subregion !== target.subregion
  );
  const restOfWorld = COUNTRIES_DATA.filter(
    (c) => c.cca2 !== target.cca2 && c.region !== target.region
  );

  const pool = [
    ...shuffle(sameSubregion),
    ...shuffle(sameRegion),
    ...shuffle(restOfWorld),
  ];

  return pool.slice(0, count);
}

export function generateQuizQuestions(
  config: QuizConfig,
  masteryMap: Record<string, CountryMastery>
): QuizQuestion[] {
  let pool = getCountriesByRegion(config.region);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((c) => {
      const m = masteryMap[c.cca2];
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

  const selectedCountries = shuffledPool.slice(0, maxCount);

  return selectedCountries.map((target, idx) => {
    let qType: ConcreteQuizQuestionType;
    if (config.questionType === 'mixed') {
      const validTypes =
        config.format === 'typing'
          ? CONCRETE_TYPES.filter((t) => t !== 'country-to-flag')
          : CONCRETE_TYPES;
      qType = validTypes[idx % validTypes.length];
    } else if (config.questionType === 'flags-mixed') {
      qType = FLAG_BIDIRECTIONAL_TYPES[idx % FLAG_BIDIRECTIONAL_TYPES.length];
    } else {
      qType = config.questionType;
    }

    // Force multiple-choice if question type is 'country-to-flag'
    const effectiveFormat: QuizFormat =
      qType === 'country-to-flag' ? 'multiple-choice' : config.format;

    const distractors = pickDistractors(target, 3);
    const options = shuffle([target, ...distractors]);

    return {
      id: `${target.cca2}-${qType}-${idx}`,
      type: qType,
      format: effectiveFormat,
      targetCountry: target,
      options,
    };
  });
}
