import type { Region } from './geography';

export type LandformKind = 'Desert' | 'Island';

export interface DesertIslandData {
  /** Unique slug ID (e.g., 'sahara-desert', 'greenland', 'atacama-desert') */
  id: string;
  /** Primary display name (e.g., 'Sahara Desert', 'Greenland', 'Madagascar') */
  name: string;
  /** Accepted alternate names for typing recall */
  altNames: string[];
  /** Landform category: Desert or Island */
  kind: LandformKind;
  /** Specific geological / climatic subtype (e.g., 'Subtropical Hot Desert', 'Cold Coastal Fog Desert', 'Continental Island', 'Volcanic Archipelago') */
  subtype: string;
  /** Continent / macro-region */
  region: Exclude<Region, 'All'>;
  /** Subregion or surrounding ocean/sea */
  subregion: string;
  /** Approximate surface area in square kilometers */
  areaKm2: number;
  /** Primary country where the desert or island is located */
  primaryCountry: string;
  /** ISO alpha-2 code of primary country for SVG flag badge */
  primaryCountryCca2: string;
  /** All countries sharing the desert or island */
  countries: string[];
  /** ISO alpha-2 codes for all countries sharing the desert or island */
  countryCca2s: string[];
  /** Key geographic highlight, highest point, or surrounding body of water */
  keyFeature: string;
  /** Accepted answers for keyFeature typing recall */
  acceptedFeatures: string[];
  /** Curated geography, climate, or biodiversity fact */
  notableFact: string;
}

export type DesertsIslandsQuizQuestionType =
  | 'landform-to-country'
  | 'landform-to-subtype-or-feature'
  | 'clue-to-landform'
  | 'larger-landform'
  | 'country-and-feature-to-landform'
  | 'mixed';

export interface DesertsIslandsQuizConfig {
  questionType: DesertsIslandsQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  region: Region;
  kindFilter: 'All' | LandformKind;
  length: 10 | 20 | 35 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface DesertsIslandsQuizQuestion {
  id: string;
  type: Exclude<DesertsIslandsQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetItem: DesertIslandData;
  options: DesertIslandData[];
}
