import type { Region } from './geography';

export interface RiverData {
  /** Unique slug ID (e.g., 'nile', 'amazon', 'danube') */
  id: string;
  /** Primary display name (e.g., 'Nile', 'Amazon', 'Yangtze') */
  name: string;
  /** Accepted alternate names for typing recall (e.g., ['Nile', 'Nile River', 'River Nile']) */
  altNames: string[];
  /** Continent / macro-region */
  region: Exclude<Region, 'All'>;
  /** Subregion or basin area description */
  subregion: string;
  /** Approximate length in kilometers */
  lengthKm: number;
  /** Primary country where the river is most famous or has its longest course / mouth */
  primaryCountry: string;
  /** ISO alpha-2 code of primary country for flag badge */
  primaryCountryCca2: string;
  /** Full list of countries the river flows through or borders */
  countries: string[];
  /** ISO alpha-2 codes for all riparian countries */
  countryCca2s: string[];
  /** Origin / headwaters / source */
  source: string;
  /** Accepted short answers for source typing recall */
  acceptedSources: string[];
  /** Body of water where the river empties (mouth / outflow) */
  mouth: string;
  /** Accepted answers for outflow / mouth typing recall */
  acceptedMouths: string[];
  /** Notable cities or capitals along the river */
  majorCities: string[];
  /** Curated geography fact / significance */
  notableFact: string;
}

export type RiverQuizQuestionType =
  | 'river-to-mouth'
  | 'river-to-country'
  | 'city-or-fact-to-river'
  | 'river-to-source'
  | 'longer-river'
  | 'mixed';

export interface RiverQuizConfig {
  questionType: RiverQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  region: Region;
  length: 10 | 20 | 35 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface RiverQuizQuestion {
  id: string;
  type: Exclude<RiverQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetRiver: RiverData;
  options: RiverData[];
}
