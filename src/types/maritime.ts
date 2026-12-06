import type { Region } from './geography';

export type MaritimeCategory = 'Strait' | 'Canal' | 'Marginal Sea & Gulf';

export interface MaritimeData {
  /** Unique slug ID (e.g., 'strait-of-hormuz', 'suez-canal', 'red-sea') */
  id: string;
  /** Primary display name (e.g., 'Strait of Hormuz', 'Suez Canal') */
  name: string;
  /** Accepted alternate names for typing recall */
  altNames: string[];
  /** Classification category */
  category: MaritimeCategory;
  /** Continent / macro-region */
  region: Exclude<Region, 'All'>;
  /** Subregion or maritime basin */
  subregion: string;
  /** Two bodies of water connected by this strait/canal, or parent ocean/basin */
  connectsWaters: string;
  /** Accepted water bodies for typing recall */
  acceptedWaters: string[];
  /** Landmasses, peninsulas, or islands separated (or bisected) by this waterway */
  separatesLandmasses: string;
  /** Accepted landmasses for typing recall */
  acceptedLandmasses: string[];
  /** Primary country controlling or bordering the waterway */
  primaryCountry: string;
  /** ISO alpha-2 code of primary country for SVG flag badge */
  primaryCountryCca2: string;
  /** Full list of bordering/riparian countries */
  countries: string[];
  /** ISO alpha-2 codes for all bordering countries */
  countryCca2s: string[];
  /** Curated geopolitical, economic, or hydrographic fact */
  notableFact: string;
}

export type MaritimeQuizQuestionType =
  | 'waterway-to-connected-waters'
  | 'waterway-to-separated-lands'
  | 'waterway-to-country'
  | 'waters-to-waterway'
  | 'clue-to-waterway'
  | 'mixed';

export interface MaritimeQuizConfig {
  questionType: MaritimeQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  region: Region;
  length: 10 | 20 | 35 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface MaritimeQuizQuestion {
  id: string;
  type: Exclude<MaritimeQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetMaritime: MaritimeData;
  options: MaritimeData[];
}
