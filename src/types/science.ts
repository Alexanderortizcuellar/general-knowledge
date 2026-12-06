export type ScienceCategory =
  | 'Solar System & Planets'
  | 'Stars, Galaxies & Cosmology'
  | 'Physics, Chemistry & Earth Science';

export interface ScienceTopicData {
  /** Unique slug ID (e.g., 'jupiter', 'andromeda-galaxy', 'speed-of-light') */
  id: string;
  /** Primary name / concept title (e.g., 'Jupiter', 'Titan', 'Event Horizon') */
  name: string;
  /** Accepted alternate names for typing recall */
  altNames: string[];
  /** Science & Astronomy category */
  category: ScienceCategory;
  /** Key quantitative value, formula, or discovery classification (e.g., 'Largest Planet (79+ Moons / 139,820 km diameter)') */
  keyMetricOrSymbol: string;
  /** Primary associated system, parent body, or scientist (e.g., 'Saturn (Largest Moon)', 'Outer Solar System', 'Albert Einstein') */
  parentOrDiscoverer: string;
  /** Accepted answers for parentOrDiscoverer typing recall */
  acceptedParentsOrDiscoverers: string[];
  /** Signature distinguishing property or phenomenon */
  signatureProperty: string;
  /** Accepted answers for signatureProperty typing recall */
  acceptedProperties: string[];
  /** Detailed scientific explanation & general knowledge fact */
  notableFact: string;
}

export type ScienceQuizQuestionType =
  | 'topic-to-property'
  | 'property-to-topic'
  | 'topic-to-parent-or-scientist'
  | 'clue-to-topic'
  | 'metric-to-topic'
  | 'mixed';

export interface ScienceQuizConfig {
  questionType: ScienceQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  categoryFilter: 'All' | ScienceCategory;
  length: 10 | 20 | 40 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface ScienceQuizQuestion {
  id: string;
  type: Exclude<ScienceQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetTopic: ScienceTopicData;
  options: ScienceTopicData[];
}
