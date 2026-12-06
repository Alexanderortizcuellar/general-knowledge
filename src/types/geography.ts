export type Region = 'All' | 'Africa' | 'Americas' | 'Asia' | 'Europe' | 'Oceania';

export interface CountryData {
  /** ISO 3166-1 alpha-2 code (uppercase, e.g., 'FR') */
  cca2: string;
  /** ISO 3166-1 alpha-3 code (uppercase, e.g., 'FRA') */
  cca3: string;
  /** ISO 3166-1 numeric code (3-digit zero-padded string, e.g., '250') */
  ccn3: string;
  /** Primary display name (e.g., 'France') */
  name: string;
  /** Official full name (e.g., 'French Republic') */
  officialName: string;
  /** Accepted alternate country names for typing quizzes */
  altCountryNames: string[];
  /** Primary capital display name (e.g., 'Paris' or 'Pretoria (Executive)') */
  capital: string;
  /** All valid capitals / alternate spellings accepted in typing quizzes */
  acceptedCapitals: string[];
  /** Additional note for multi-capital or special countries */
  capitalNote?: string;
  /** Continent / UN Macro-region */
  region: Exclude<Region, 'All'>;
  /** Subregion (e.g., 'Western Europe') */
  subregion: string;
  /** Is a full UN Member State (true for 193, false for 2 UN Observer States VA & PS) */
  unMember: boolean;
  /** Status label */
  statusLabel: 'UN Member State' | 'UN Observer State';
  /** Latitude and longitude for context */
  latlng: [number, number];
  /** Land area in km² */
  area: number;
  /** Currencies list */
  currencies: string[];
  /** Spoken languages list */
  languages: string[];
}

export type QuizQuestionType =
  | 'country-to-capital'
  | 'capital-to-country'
  | 'flag-to-country'
  | 'country-to-flag'
  | 'flags-mixed'
  | 'flag-to-capital'
  | 'mixed';

export type ConcreteQuizQuestionType = Exclude<QuizQuestionType, 'mixed' | 'flags-mixed'>;

export type QuizFormat = 'multiple-choice' | 'typing';

export type QuizLength = 10 | 20 | 50 | 'all';

export interface QuizConfig {
  questionType: QuizQuestionType;
  format: QuizFormat;
  region: Region;
  length: QuizLength;
  onlyNeedsPractice?: boolean;
}

export interface QuizQuestion {
  id: string;
  type: ConcreteQuizQuestionType;
  format: QuizFormat;
  targetCountry: CountryData;
  options: CountryData[]; // 4 options for multiple-choice
}

export interface CountryMastery {
  cca2: string;
  correctCount: number;
  incorrectCount: number;
  lastPracticed: number;
  streak: number;
}

export interface QuizHistoryEntry {
  id: string;
  date: number;
  questionType: string;
  format: QuizFormat;
  region: Region;
  score: number;
  total: number;
  durationSeconds: number;
}

export interface ModuleMetadata {
  id: string;
  title: string;
  category: 'Geography' | 'History' | 'Science' | 'Culture & Arts';
  description: string;
  status: 'active' | 'coming-soon';
  itemCount?: number;
  iconName: string;
  accentColor: string;
}
