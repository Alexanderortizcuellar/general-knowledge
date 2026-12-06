import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DATA_DIR = path.resolve(process.cwd(), 'data');
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

const DB_PATH = path.join(DATA_DIR, 'general-knowledge.sqlite');

// Remove existing database if rebuilding cleanly
if (fs.existsSync(DB_PATH)) {
  fs.unlinkSync(DB_PATH);
}

const db = new DatabaseSync(DB_PATH);

db.exec(`
  PRAGMA journal_mode = WAL;
  PRAGMA synchronous = NORMAL;

  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'medium',
    question TEXT NOT NULL UNIQUE,
    answer TEXT NOT NULL,
    choices_json TEXT NOT NULL,
    source TEXT NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_questions_category ON questions(category);
  CREATE INDEX IF NOT EXISTS idx_questions_subcategory ON questions(subcategory);
  CREATE INDEX IF NOT EXISTS idx_questions_difficulty ON questions(difficulty);
`);

const insertStmt = db.prepare(`
  INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source)
  VALUES (?, ?, ?, ?, ?, ?, ?)
`);

const GITHUB_CATEGORIES = [
  { file: 'general', category: 'General Knowledge', subcategory: 'General Trivia' },
  { file: 'world', category: 'World & Geography', subcategory: 'World Cultures & Places' },
  { file: 'geography', category: 'World & Geography', subcategory: 'Geography & Landmarks' },
  { file: 'history', category: 'History & Politics', subcategory: 'World History' },
  { file: 'people', category: 'History & Politics', subcategory: 'Famous Figures & Leaders' },
  { file: 'science-technology', category: 'Science & Technology', subcategory: 'Science, Tech & Space' },
  { file: 'animals', category: 'Nature & Biology', subcategory: 'Animals & Wildlife' },
  { file: 'literature', category: 'Literature & Humanities', subcategory: 'Books & Authors' },
  { file: 'humanities', category: 'Literature & Humanities', subcategory: 'Arts, Philosophy & Mythology' },
  { file: 'brain-teasers', category: 'General Knowledge', subcategory: 'Logic & Brain Teasers' },
  { file: 'entertainment', category: 'Arts & Entertainment', subcategory: 'Performing Arts & Pop Culture' },
  { file: 'movies', category: 'Arts & Entertainment', subcategory: 'Cinema & Film' },
  { file: 'music', category: 'Arts & Entertainment', subcategory: 'Music & Composers' },
  { file: 'sports', category: 'Sports & Games', subcategory: 'World Sports & Olympics' },
];

const THE_TRIVIA_API_CATEGORIES = [
  { apiCat: 'general_knowledge', category: 'General Knowledge', subcategory: 'General Trivia' },
  { apiCat: 'geography', category: 'World & Geography', subcategory: 'Geography & Landmarks' },
  { apiCat: 'history', category: 'History & Politics', subcategory: 'World History' },
  { apiCat: 'science', category: 'Science & Technology', subcategory: 'Science, Tech & Space' },
  { apiCat: 'arts_and_literature', category: 'Literature & Humanities', subcategory: 'Books & Authors' },
  { apiCat: 'society_and_culture', category: 'World & Geography', subcategory: 'World Cultures & Places' },
  { apiCat: 'film_and_tv', category: 'Arts & Entertainment', subcategory: 'Cinema & Film' },
  { apiCat: 'music', category: 'Arts & Entertainment', subcategory: 'Music & Composers' },
  { apiCat: 'sport_and_leisure', category: 'Sports & Games', subcategory: 'World Sports & Olympics' },
  { apiCat: 'food_and_drink', category: 'General Knowledge', subcategory: 'Food, Drink & Gastronomy' },
];

function cleanText(str) {
  if (!str || typeof str !== 'string') return '';
  return str
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&eacute;/g, 'é')
    .replace(/&uuml;/g, 'ü')
    .replace(/&ntilde;/g, 'ñ')
    .replace(/\r\n/g, '\n')
    .trim();
}

function inferDifficulty(question, answer) {
  const len = question.length + answer.length;
  if (len < 75) return 'easy';
  if (len < 140) return 'medium';
  return 'hard';
}

async function seedDatabase() {
  let totalInserted = 0;

  console.log('1. Downloading and seeding open trivia JSON archives from GitHub...');
  for (const item of GITHUB_CATEGORIES) {
    const url = `https://raw.githubusercontent.com/itmmckernan/triviaJSON/master/${item.file}.json`;
    try {
      const res = await fetch(url);
      if (!res.ok) {
        console.warn(`Failed to fetch ${item.file}: ${res.status}`);
        continue;
      }
      const data = await res.json();
      db.exec('BEGIN');
      let catInserted = 0;
      for (const row of data) {
        const q = cleanText(row.question);
        const a = cleanText(row.answer);
        if (!q || !a || !Array.isArray(row.choices) || row.choices.length < 2) continue;

        const choices = Array.from(new Set(row.choices.map((c) => cleanText(String(c))).filter(Boolean)));
        if (!choices.includes(a)) {
          choices.push(a);
        }
        if (choices.length < 2) continue;

        const diff = inferDifficulty(q, a);
        const result = insertStmt.run(
          item.category,
          item.subcategory,
          diff,
          q,
          a,
          JSON.stringify(choices),
          `OpenTriviaQA (${item.file})`
        );
        if (result.changes > 0) {
          catInserted++;
          totalInserted++;
        }
      }
      db.exec('COMMIT');
      console.log(`  ✓ ${item.category} (${item.subcategory}): +${catInserted} questions`);
    } catch (err) {
      try {
        db.exec('ROLLBACK');
      } catch {}
      console.warn(`  ! Error processing ${item.file}:`, err.message);
    }
  }

  console.log('\n2. Fetching additional verified questions from The Trivia API v2...');
  for (const item of THE_TRIVIA_API_CATEGORIES) {
    try {
      // Fetch 2 pages of 50 per category
      for (let batch = 0; batch < 2; batch++) {
        const url = `https://the-trivia-api.com/v2/questions?limit=50&categories=${item.apiCat}`;
        const res = await fetch(url);
        if (!res.ok) continue;
        const list = await res.json();
        db.exec('BEGIN');
        let apiInserted = 0;
        for (const qObj of list) {
          const q = cleanText(qObj.question?.text || '');
          const a = cleanText(qObj.correctAnswer || '');
          const incorrect = Array.isArray(qObj.incorrectAnswers)
            ? qObj.incorrectAnswers.map((x) => cleanText(String(x))).filter(Boolean)
            : [];
          if (!q || !a || incorrect.length === 0) continue;

          const choices = Array.from(new Set([a, ...incorrect]));
          const diff = ['easy', 'medium', 'hard'].includes(qObj.difficulty)
            ? qObj.difficulty
            : 'medium';

          const result = insertStmt.run(
            item.category,
            item.subcategory,
            diff,
            q,
            a,
            JSON.stringify(choices),
            'The Trivia API v2'
          );
          if (result.changes > 0) {
            apiInserted++;
            totalInserted++;
          }
        }
        db.exec('COMMIT');
        if (apiInserted > 0) {
          console.log(`  ✓ TheTriviaAPI [${item.apiCat} batch ${batch + 1}]: +${apiInserted} questions`);
        }
      }
    } catch {
      try {
        db.exec('ROLLBACK');
      } catch {}
    }
  }

  console.log('\n3. Fetching additional questions from OpenTDB...');
  try {
    const res = await fetch('https://opentdb.com/api.php?amount=50&type=multiple');
    if (res.ok) {
      const data = await res.json();
      if (Array.isArray(data.results)) {
        db.exec('BEGIN');
        let otdbInserted = 0;
        for (const r of data.results) {
          const q = cleanText(r.question);
          const a = cleanText(r.correct_answer);
          const inc = (r.incorrect_answers || []).map((x) => cleanText(String(x))).filter(Boolean);
          if (!q || !a || inc.length === 0) continue;
          const choices = Array.from(new Set([a, ...inc]));
          const diff = ['easy', 'medium', 'hard'].includes(r.difficulty) ? r.difficulty : 'medium';
          const result = insertStmt.run(
            'General Knowledge',
            cleanText(r.category) || 'General Trivia',
            diff,
            q,
            a,
            JSON.stringify(choices),
            'OpenTDB'
          );
          if (result.changes > 0) {
            otdbInserted++;
            totalInserted++;
          }
        }
        db.exec('COMMIT');
        console.log(`  ✓ OpenTDB: +${otdbInserted} questions`);
      }
    }
  } catch {}

  const summary = db
    .prepare(
      `SELECT category, COUNT(*) as count FROM questions GROUP BY category ORDER BY count DESC`
    )
    .all();

  console.log('\n============================================================');
  console.log(`SQLite Database created at: ${DB_PATH}`);
  console.log(`Total Unique Questions in SQLite DB: ${totalInserted.toLocaleString()}`);
  console.log('Breakdown by Category:');
  for (const row of summary) {
    console.log(`  - ${row.category}: ${Number(row.count).toLocaleString()} questions`);
  }
  console.log('============================================================');
}

seedDatabase();
