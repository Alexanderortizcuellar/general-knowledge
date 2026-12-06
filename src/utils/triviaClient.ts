import type {
  SqliteBrowseResponse,
  SqliteTriviaQuestion,
  SqliteTriviaStats,
} from '../types/sqliteTrivia';

interface TriviaChunkMeta {
  id: string;
  file: string;
  category: string;
  subcategories: string[];
  count: number;
}

interface TriviaManifest extends SqliteTriviaStats {
  chunks: TriviaChunkMeta[];
}

type CompactRow = [
  id: number,
  subcatIdx: number,
  diffCode: string,
  question: string,
  answer: string,
  choices: string[],
  sourceIdx: number,
];

interface CompactChunkFile {
  category: string;
  subcategories: string[];
  sources: string[];
  rows: CompactRow[];
}

const CODE_TO_DIFF: Record<string, string> = {
  e: 'easy',
  m: 'medium',
  h: 'hard',
};

const BASE_DATA_URL = `${import.meta.env.BASE_URL}trivia-data`;

let manifestCache: TriviaManifest | null = null;
let manifestPromise: Promise<TriviaManifest> | null = null;

const chunkCache = new Map<string, SqliteTriviaQuestion[]>();
const chunkPromises = new Map<string, Promise<SqliteTriviaQuestion[]>>();

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function pickWeightedChunks(chunks: TriviaChunkMeta[], maxChunks: number): TriviaChunkMeta[] {
  if (chunks.length <= maxChunks) return chunks;
  const pool = [...chunks];
  const picked: TriviaChunkMeta[] = [];

  while (picked.length < maxChunks && pool.length > 0) {
    const totalWeight = pool.reduce((sum, c) => sum + c.count, 0);
    let r = Math.random() * totalWeight;
    let chosenIdx = pool.length - 1;
    for (let i = 0; i < pool.length; i++) {
      r -= pool[i].count;
      if (r <= 0) {
        chosenIdx = i;
        break;
      }
    }
    picked.push(pool[chosenIdx]);
    pool.splice(chosenIdx, 1);
  }
  return picked;
}

async function loadManifest(): Promise<TriviaManifest> {
  if (manifestCache) return manifestCache;
  if (!manifestPromise) {
    manifestPromise = fetch(`${BASE_DATA_URL}/manifest.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load trivia manifest (${res.status})`);
        return res.json() as Promise<TriviaManifest>;
      })
      .then((data) => {
        manifestCache = data;
        return data;
      })
      .catch((err) => {
        manifestPromise = null;
        throw err;
      });
  }
  return manifestPromise;
}

async function loadChunk(file: string): Promise<SqliteTriviaQuestion[]> {
  const cached = chunkCache.get(file);
  if (cached) return cached;

  let inflight = chunkPromises.get(file);
  if (!inflight) {
    inflight = fetch(`${BASE_DATA_URL}/${file}`)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load trivia chunk ${file} (${res.status})`);
        return res.json() as Promise<CompactChunkFile>;
      })
      .then((raw) => {
        const decoded: SqliteTriviaQuestion[] = raw.rows.map((row) => ({
          id: row[0],
          category: raw.category,
          subcategory: raw.subcategories[row[1]] ?? '',
          difficulty: CODE_TO_DIFF[row[2]] ?? 'medium',
          question: row[3],
          answer: row[4],
          choices: row[5],
          source: raw.sources[row[6]] ?? '',
        }));
        chunkCache.set(file, decoded);
        chunkPromises.delete(file);
        return decoded;
      })
      .catch((err) => {
        chunkPromises.delete(file);
        throw err;
      });
    chunkPromises.set(file, inflight);
  }
  return inflight;
}

async function loadChunksBatched(files: string[], concurrency = 4): Promise<SqliteTriviaQuestion[]> {
  const all: SqliteTriviaQuestion[] = [];
  for (let i = 0; i < files.length; i += concurrency) {
    const batch = files.slice(i, i + concurrency);
    const results = await Promise.all(batch.map((f) => loadChunk(f)));
    for (const items of results) {
      all.push(...items);
    }
  }
  return all;
}

function getMatchingChunks(
  manifest: TriviaManifest,
  category: string,
  subcategory: string
): TriviaChunkMeta[] {
  return manifest.chunks.filter((chunk) => {
    if (category !== 'All' && chunk.category !== category) return false;
    if (subcategory !== 'All' && !chunk.subcategories.includes(subcategory)) return false;
    return true;
  });
}

export async function fetchTriviaStats(): Promise<SqliteTriviaStats> {
  const manifest = await loadManifest();
  return {
    dbPath: manifest.dbPath,
    totalQuestions: manifest.totalQuestions,
    categories: manifest.categories,
    subcategories: manifest.subcategories,
    difficulties: manifest.difficulties,
  };
}

export async function fetchTriviaQuiz(params: {
  category: string;
  subcategory: string;
  difficulty: string;
  limit: number;
}): Promise<SqliteTriviaQuestion[]> {
  const manifest = await loadManifest();
  const limit = Math.min(100, Math.max(1, params.limit || 15));
  const matching = getMatchingChunks(manifest, params.category, params.subcategory);
  if (matching.length === 0) return [];

  // Only load up to 3 weighted chunks for broad selections so we never overload the browser
  const initialSelection = pickWeightedChunks(matching, 3);
  const loadedFiles = new Set(initialSelection.map((c) => c.file));

  const filterItem = (q: SqliteTriviaQuestion) => {
    if (params.category !== 'All' && q.category !== params.category) return false;
    if (params.subcategory !== 'All' && q.subcategory !== params.subcategory) return false;
    if (params.difficulty !== 'All' && q.difficulty !== params.difficulty) return false;
    return true;
  };

  let pool = (await loadChunksBatched(initialSelection.map((c) => c.file), 3)).filter(filterItem);

  // If difficulty filter was strict and we need more rows, lazily load remaining matching chunks
  if (pool.length < limit && loadedFiles.size < matching.length) {
    const remaining = matching.filter((c) => !loadedFiles.has(c.file));
    for (const chunk of shuffle(remaining)) {
      const items = (await loadChunk(chunk.file)).filter(filterItem);
      pool.push(...items);
      if (pool.length >= limit * 2) break;
    }
  }

  return shuffle(pool).slice(0, limit);
}

export async function fetchTriviaBrowse(params: {
  category: string;
  subcategory: string;
  difficulty: string;
  q: string;
  page: number;
  pageSize: number;
}): Promise<SqliteBrowseResponse> {
  const manifest = await loadManifest();
  const page = Math.max(1, params.page || 1);
  const pageSize = Math.min(100, Math.max(10, params.pageSize || 24));
  const offset = (page - 1) * pageSize;
  const query = (params.q || '').trim().toLowerCase();

  const matching = getMatchingChunks(manifest, params.category, params.subcategory);

  // Ultra-lightweight fast path: no text search, no difficulty filter, no subcategory filter
  // Only downloads the 1 (or 2) chunks overlapping the requested page!
  if (!query && params.difficulty === 'All' && params.subcategory === 'All') {
    const total = matching.reduce((sum, c) => sum + c.count, 0);
    const items: SqliteTriviaQuestion[] = [];
    let cursor = 0;

    for (const chunk of matching) {
      const chunkEnd = cursor + chunk.count;
      if (chunkEnd > offset && cursor < offset + pageSize) {
        const rows = await loadChunk(chunk.file);
        const startInChunk = Math.max(0, offset - cursor);
        const needed = pageSize - items.length;
        items.push(...rows.slice(startInChunk, startInChunk + needed));
        if (items.length >= pageSize) break;
      }
      cursor = chunkEnd;
    }

    return { total, page, pageSize, items };
  }

  // Filtered/search path: load only chunks matching the selected category/subcategory
  const loaded = await loadChunksBatched(
    matching.map((c) => c.file),
    4
  );

  const filtered = loaded.filter((item) => {
    if (params.category !== 'All' && item.category !== params.category) return false;
    if (params.subcategory !== 'All' && item.subcategory !== params.subcategory) return false;
    if (params.difficulty !== 'All' && item.difficulty !== params.difficulty) return false;
    if (query) {
      return (
        item.question.toLowerCase().includes(query) ||
        item.answer.toLowerCase().includes(query) ||
        item.subcategory.toLowerCase().includes(query)
      );
    }
    return true;
  });

  return {
    total: filtered.length,
    page,
    pageSize,
    items: filtered.slice(offset, offset + pageSize),
  };
}
