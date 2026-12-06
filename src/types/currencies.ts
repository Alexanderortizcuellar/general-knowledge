import type { Region } from './geography';

export interface CountryCurrencyLanguageData {
  /** ISO 3166-1 alpha-2 code (e.g., 'JP') */
  cca2: string;
  /** Primary country name (e.g., 'Japan') */
  countryName: string;
  /** Accepted alternate country names for typing recall */
  altCountryNames: string[];
  /** Capital city for context */
  capital: string;
  /** Continent / macro-region */
  region: Exclude<Region, 'All'>;
  /** Subregion */
  subregion: string;
  /** Primary ISO 4217 currency code (e.g., 'JPY', 'EUR', 'CHF') */
  currencyCode: string;
  /** Primary currency name (e.g., 'Japanese yen', 'Euro', 'Swiss franc') */
  currencyName: string;
  /** Currency symbol (e.g., '¥', '€', 'Fr.') */
  currencySymbol: string;
  /** All accepted currency names/codes for typing recall (e.g., ['Japanese yen', 'Yen', 'JPY']) */
  acceptedCurrencies: string[];
  /** Primary official/national language (e.g., 'Japanese') */
  primaryLanguage: string;
  /** All official or widely recognized national languages */
  languages: string[];
}

export type CurrencyLanguageQuizQuestionType =
  | 'country-to-currency'
  | 'currency-to-country'
  | 'country-to-iso-code'
  | 'country-to-language'
  | 'language-and-currency-to-country'
  | 'mixed';

export interface CurrencyLanguageQuizConfig {
  questionType: CurrencyLanguageQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  region: Region;
  length: 10 | 20 | 50 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface CurrencyLanguageQuizQuestion {
  id: string;
  type: Exclude<CurrencyLanguageQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetItem: CountryCurrencyLanguageData;
  options: CountryCurrencyLanguageData[];
}
