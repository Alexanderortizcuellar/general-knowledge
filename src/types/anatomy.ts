export type BodySystem =
  | 'Skeletal & Muscular'
  | 'Nervous & Sensory'
  | 'Cardiovascular & Respiratory'
  | 'Digestive, Renal & Endocrine'
  | 'Immune, Lymphatic & Integumentary';

export interface AnatomyItemData {
  /** Unique slug ID (e.g., 'femur', 'cerebellum', 'left-ventricle') */
  id: string;
  /** Primary anatomical structure or organ name (e.g., 'Femur', 'Cerebellum', 'Alveoli') */
  name: string;
  /** Accepted alternate names or medical terms for typing recall */
  altNames: string[];
  /** Body system sub-module classification */
  system: BodySystem;
  /** Anatomical location / region in the body (e.g., 'Thigh (Lower Limb)', 'Posterior Cranial Fossa (Hindbrain)') */
  location: string;
  /** Accepted location terms for typing recall */
  acceptedLocations: string[];
  /** Primary physiological function */
  primaryFunction: string;
  /** Accepted function keywords for typing recall */
  acceptedFunctions: string[];
  /** Key quantitative metric, nerve/vessel supply, or clinical distinction (e.g., 'Longest & strongest bone in the human body') */
  keyMetricOrFact: string;
  /** Detailed anatomical & physiological explanation */
  notableFact: string;
}

export type AnatomyQuizQuestionType =
  | 'structure-to-system'
  | 'structure-to-function'
  | 'function-to-structure'
  | 'location-and-metric-to-structure'
  | 'clue-to-structure'
  | 'mixed';

export interface AnatomyQuizConfig {
  questionType: AnatomyQuizQuestionType;
  format: 'multiple-choice' | 'typing';
  systemFilter: 'All' | BodySystem;
  length: 10 | 20 | 35 | 'all';
  onlyNeedsPractice?: boolean;
}

export interface AnatomyQuizQuestion {
  id: string;
  type: Exclude<AnatomyQuizQuestionType, 'mixed'>;
  format: 'multiple-choice' | 'typing';
  targetItem: AnatomyItemData;
  options: AnatomyItemData[];
}
