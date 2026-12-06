import type { Region } from './geography';

export interface MountainData {
  /** Unique slug ID (e.g., 'everest', 'k2', 'aconcagua') */
  id: string;
  /** Primary display name (e.g., 'Mount Everest', 'K2', 'Aconcagua') */
  name: string;
  /** Accepted alternate names for typing recall (e.g., ['Everest', 'Mount Everest', 'Sagarmatha', 'Chomolungma']) */
  altNames: string[];
  /** Continent / macro-region */
  region: Exclude<Region, 'All'>;
  /** Subregion or geographic zone */
  subregion: string;
  /** Official summit elevation in meters above sea level */
  elevationM: number;
  /** Parent mountain range or massif (e.g., 'Himalayas', 'Karakoram', 'Andes') */
  range: string;
  /** Accepted answers for mountain range typing recall */
  acceptedRanges: string[];
  /** Primary country where the peak is located or best known */
  primaryCountry: string;
  /** ISO alpha-2 code of primary country for SVG flag badge */
  primaryCountryCca2: string;
  /** Full list of countries sharing the peak/massif */
  countries: string[];
  /** ISO alpha-2 codes for all countries sharing the peak */
  countryCca2s: string[];
  /** Notable distinctions (e.g., ['Seven Summits', 'Eight-Thousander', 'Volcanic Seven Summits', 'Country High Point']) */
  classifications: string[];
  /** Curated geography & mountaineering fact */
  notableFact: string;
}

export type MountainQuizQuestionType =
  | 'peak-to-range'
  | 'peak-to-country'
  | 'clue-to-peak'
  | 'taller-peak'
  | 'range-and-country-to-peak'
  | 'mixed';

export interface MountainQuizConfig {
  questionType: MountainQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  region: Region;
  length: 10 | 20 | 35 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface MountainQuizQuestion {
  id: string;
  type: Exclude<MountainQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetMountain: MountainData;
  options: MountainData[];
}
