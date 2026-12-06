import type { Region } from './geography';

export type HistoricalEra = 'Ancient' | 'Classical' | 'Medieval & Post-Classical' | 'Early Modern';

export interface CivilizationData {
  /** Unique slug ID (e.g., 'achaemenid-persia', 'inca-empire', 'mali-empire') */
  id: string;
  /** Primary display name (e.g., 'Achaemenid Persian Empire', 'Inca Empire') */
  name: string;
  /** Accepted alternate names for typing recall */
  altNames: string[];
  /** Historical era classification */
  era: HistoricalEra;
  /** Display date range (e.g., '550–330 BCE' or '1206–1368 CE') */
  periodLabel: string;
  /** Numeric start year (negative for BCE, positive for CE) for chronological sorting */
  startYear: number;
  /** Continent / macro-region */
  region: Exclude<Region, 'All'>;
  /** Subregion or geographic heartland */
  subregion: string;
  /** Primary historical capital(s) */
  capital: string;
  /** Accepted capital city names for typing recall */
  acceptedCapitals: string[];
  /** Notable rulers, founders, or historical figures */
  notableRulers: string;
  /** Accepted ruler names for typing recall */
  acceptedRulers: string[];
  /** Primary modern country occupying the civilization's core heartland */
  primaryCountry: string;
  /** ISO alpha-2 code of primary modern country for SVG flag badge */
  primaryCountryCca2: string;
  /** Modern countries within its territory */
  modernCountries: string[];
  /** ISO alpha-2 codes for modern countries */
  countryCca2s: string[];
  /** Curated historical achievement, monument, or turning point */
  notableFact: string;
}

export type HistoryQuizQuestionType =
  | 'empire-to-capital'
  | 'capital-to-empire'
  | 'rulers-to-empire'
  | 'empire-to-rulers'
  | 'achievement-to-empire'
  | 'mixed';

export interface HistoryQuizConfig {
  questionType: HistoryQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  region: Region;
  length: 10 | 20 | 35 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface HistoryQuizQuestion {
  id: string;
  type: Exclude<HistoryQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetCiv: CivilizationData;
  options: CivilizationData[];
}
