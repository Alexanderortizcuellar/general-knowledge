export interface SqliteTriviaQuestion {
  id: number;
  category: string;
  subcategory: string;
  difficulty: 'easy' | 'medium' | 'hard' | string;
  question: string;
  answer: string;
  choices: string[];
  source: string;
}

export interface SqliteTriviaStats {
  dbPath: string;
  totalQuestions: number;
  categories: { category: string; count: number }[];
  subcategories: { category: string; subcategory: string; count: number }[];
  difficulties: { difficulty: string; count: number }[];
}

export interface SqliteBrowseResponse {
  total: number;
  page: number;
  pageSize: number;
  items: SqliteTriviaQuestion[];
}
