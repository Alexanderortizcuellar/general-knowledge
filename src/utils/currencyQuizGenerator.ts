import {
  CURRENCIES_LANGUAGES_DATA,
  getCurrenciesByRegion,
} from '../data/currenciesData';
import type {
  CountryCurrencyLanguageData,
  CurrencyLanguageQuizConfig,
  CurrencyLanguageQuizQuestion,
  CurrencyLanguageQuizQuestionType,
} from '../types/currencies';
import type { CountryMastery } from '../types/geography';

const CONCRETE_CURRENCY_TYPES: Exclude<CurrencyLanguageQuizQuestionType, 'mixed'>[] = [
  'country-to-currency',
  'currency-to-country',
  'country-to-iso-code',
  'country-to-language',
  'language-and-currency-to-country',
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
 * Picks 3 smart distractors for a target country's currency/language question,
 * ensuring that no two options display the same currency, ISO code, or language,
 * and that for 'currency-to-country' no distractor country also uses the target currency!
 */
function pickCurrencyDistractors(
  target: CountryCurrencyLanguageData,
  qType: Exclude<CurrencyLanguageQuizQuestionType, 'mixed'>,
  count = 3
): CountryCurrencyLanguageData[] {
  const sameRegion = CURRENCIES_LANGUAGES_DATA.filter(
    (c) => c.cca2 !== target.cca2 && c.region === target.region
  );
  const otherRegions = CURRENCIES_LANGUAGES_DATA.filter(
    (c) => c.cca2 !== target.cca2 && c.region !== target.region
  );

  const candidates = [...shuffle(sameRegion), ...shuffle(otherRegions)];
  const selected: CountryCurrencyLanguageData[] = [];
  const usedKeys = new Set<string>();

  const getOptionKey = (item: CountryCurrencyLanguageData): string => {
    switch (qType) {
      case 'country-to-currency':
        return item.currencyName.toLowerCase();
      case 'country-to-iso-code':
        return item.currencyCode.toLowerCase();
      case 'country-to-language':
        return item.primaryLanguage.toLowerCase();
      case 'currency-to-country':
      case 'language-and-currency-to-country':
        return item.cca2;
    }
  };

  usedKeys.add(getOptionKey(target));

  for (const candidate of candidates) {
    if (selected.length >= count) break;
    const key = getOptionKey(candidate);
    if (usedKeys.has(key)) continue;

    // For 'currency-to-country' or 'language-and-currency-to-country', never pick a distractor country that uses the exact same currency code
    if (
      (qType === 'currency-to-country' || qType === 'language-and-currency-to-country') &&
      candidate.currencyCode === target.currencyCode
    ) {
      continue;
    }

    // For 'country-to-language', avoid picking a distractor that shares any language with target.languages
    if (
      qType === 'country-to-language' &&
      candidate.languages.some((l) =>
        target.languages.some((tl) => tl.toLowerCase() === l.toLowerCase())
      )
    ) {
      continue;
    }

    selected.push(candidate);
    usedKeys.add(key);
  }

  return selected;
}

export function generateCurrencyQuizQuestions(
  config: CurrencyLanguageQuizConfig,
  masteryMap: Record<string, CountryMastery>
): CurrencyLanguageQuizQuestion[] {
  let pool = getCurrenciesByRegion(config.region);

  if (config.onlyNeedsPractice) {
    const weakPool = pool.filter((item) => {
      const rec = masteryMap[`currency_${item.cca2}`];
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
    let qType: Exclude<CurrencyLanguageQuizQuestionType, 'mixed'>;
    if (config.questionType === 'mixed') {
      qType = CONCRETE_CURRENCY_TYPES[idx % CONCRETE_CURRENCY_TYPES.length];
    } else {
      qType = config.questionType;
    }

    const distractors = pickCurrencyDistractors(target, qType, 3);
    const options = shuffle([target, ...distractors]);

    return {
      id: `currency-${target.cca2}-${qType}-${idx}`,
      type: qType,
      format: config.format,
      targetItem: target,
      options,
    };
  });
}
