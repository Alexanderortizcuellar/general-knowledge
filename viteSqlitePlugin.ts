import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Plugin } from 'vite';

export function sqliteTriviaApiPlugin(): Plugin {
  const dbPath = path.resolve(process.cwd(), 'data', 'general-knowledge.sqlite');
  let db: DatabaseSync | null = null;

  function getDb(): DatabaseSync | null {
    if (db) return db;
    if (!fs.existsSync(dbPath)) return null;
    db = new DatabaseSync(dbPath, { readOnly: false });
    return db;
  }

  const attachMiddleware = (middlewares: {
    use: (fn: (req: any, res: any, next: () => void) => void) => void;
  }) => {
    middlewares.use((req, res, next) => {
      const urlStr = req.url || '';
      if (!urlStr.startsWith('/api/trivia/')) {
        return next();
      }

      const database = getDb();
      if (!database) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(
          JSON.stringify({
            error: 'SQLite database not found at data/general-knowledge.sqlite. Run node scripts/seedSqliteDb.mjs',
          })
        );
        return;
      }

      const parsedUrl = new URL(urlStr, 'http://localhost');
      const pathname = parsedUrl.pathname;

      try {
        // 1. GET /api/trivia/stats
        if (pathname === '/api/trivia/stats' && req.method === 'GET') {
          const totalRow = database
            .prepare(`SELECT COUNT(*) as total FROM questions`)
            .get() as { total: number };
          const categories = database
            .prepare(
              `SELECT category, COUNT(*) as count FROM questions GROUP BY category ORDER BY count DESC`
            )
            .all() as { category: string; count: number }[];
          const subcategories = database
            .prepare(
              `SELECT category, subcategory, COUNT(*) as count FROM questions GROUP BY category, subcategory ORDER BY count DESC`
            )
            .all() as { category: string; subcategory: string; count: number }[];
          const difficulties = database
            .prepare(
              `SELECT difficulty, COUNT(*) as count FROM questions GROUP BY difficulty`
            )
            .all() as { difficulty: string; count: number }[];

          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              dbPath: 'data/general-knowledge.sqlite',
              totalQuestions: Number(totalRow.total),
              categories: categories.map((c) => ({
                category: c.category,
                count: Number(c.count),
              })),
              subcategories: subcategories.map((s) => ({
                category: s.category,
                subcategory: s.subcategory,
                count: Number(s.count),
              })),
              difficulties: difficulties.map((d) => ({
                difficulty: d.difficulty,
                count: Number(d.count),
              })),
            })
          );
          return;
        }

        // 2. GET /api/trivia/quiz?category=...&subcategory=...&difficulty=...&limit=...
        if (pathname === '/api/trivia/quiz' && req.method === 'GET') {
          const category = parsedUrl.searchParams.get('category') || 'All';
          const subcategory = parsedUrl.searchParams.get('subcategory') || 'All';
          const difficulty = parsedUrl.searchParams.get('difficulty') || 'All';
          const limit = Math.min(
            100,
            Math.max(1, Number(parsedUrl.searchParams.get('limit') || '15'))
          );

          const conditions: string[] = [];
          const params: (string | number)[] = [];

          if (category !== 'All') {
            conditions.push('category = ?');
            params.push(category);
          }
          if (subcategory !== 'All') {
            conditions.push('subcategory = ?');
            params.push(subcategory);
          }
          if (difficulty !== 'All') {
            conditions.push('difficulty = ?');
            params.push(difficulty);
          }

          const whereClause =
            conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

          const rows = database
            .prepare(
              `SELECT id, category, subcategory, difficulty, question, answer, choices_json, source
               FROM questions
               ${whereClause}
               ORDER BY RANDOM()
               LIMIT ?`
            )
            .all(...params, limit) as any[];

          const questions = rows.map((r) => ({
            id: Number(r.id),
            category: r.category,
            subcategory: r.subcategory,
            difficulty: r.difficulty,
            question: r.question,
            answer: r.answer,
            choices: JSON.parse(r.choices_json),
            source: r.source,
          }));

          res.setHeader('Content-Type', 'application/json');
          res.end(JSON.stringify({ questions }));
          return;
        }

        // 3. GET /api/trivia/browse?category=...&subcategory=...&difficulty=...&q=...&page=...&pageSize=...
        if (pathname === '/api/trivia/browse' && req.method === 'GET') {
          const category = parsedUrl.searchParams.get('category') || 'All';
          const subcategory = parsedUrl.searchParams.get('subcategory') || 'All';
          const difficulty = parsedUrl.searchParams.get('difficulty') || 'All';
          const q = (parsedUrl.searchParams.get('q') || '').trim();
          const page = Math.max(1, Number(parsedUrl.searchParams.get('page') || '1'));
          const pageSize = Math.min(
            100,
            Math.max(10, Number(parsedUrl.searchParams.get('pageSize') || '24'))
          );
          const offset = (page - 1) * pageSize;

          const conditions: string[] = [];
          const params: (string | number)[] = [];

          if (category !== 'All') {
            conditions.push('category = ?');
            params.push(category);
          }
          if (subcategory !== 'All') {
            conditions.push('subcategory = ?');
            params.push(subcategory);
          }
          if (difficulty !== 'All') {
            conditions.push('difficulty = ?');
            params.push(difficulty);
          }
          if (q) {
            conditions.push('(question LIKE ? OR answer LIKE ? OR subcategory LIKE ?)');
            const likeTerm = `%${q}%`;
            params.push(likeTerm, likeTerm, likeTerm);
          }

          const whereClause =
            conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

          const countRow = database
            .prepare(`SELECT COUNT(*) as total FROM questions ${whereClause}`)
            .get(...params) as { total: number };

          const rows = database
            .prepare(
              `SELECT id, category, subcategory, difficulty, question, answer, choices_json, source
               FROM questions
               ${whereClause}
               ORDER BY id ASC
               LIMIT ? OFFSET ?`
            )
            .all(...params, pageSize, offset) as any[];

          const items = rows.map((r) => ({
            id: Number(r.id),
            category: r.category,
            subcategory: r.subcategory,
            difficulty: r.difficulty,
            question: r.question,
            answer: r.answer,
            choices: JSON.parse(r.choices_json),
            source: r.source,
          }));

          res.setHeader('Content-Type', 'application/json');
          res.end(
            JSON.stringify({
              total: Number(countRow.total),
              page,
              pageSize,
              items,
            })
          );
          return;
        }

        // 4. POST /api/trivia/fetch-online — Live fetch more questions from The Trivia API & OpenTDB into SQLite!
        if (pathname === '/api/trivia/fetch-online' && req.method === 'POST') {
          (async () => {
            try {
              const insertStmt = database.prepare(`
                INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source)
                VALUES (?, ?, ?, ?, ?, ?, ?)
              `);

              let addedCount = 0;
              const apiRes = await fetch('https://the-trivia-api.com/v2/questions?limit=50');
              if (apiRes.ok) {
                const list = (await apiRes.json()) as any[];
                database.exec('BEGIN');
                for (const qObj of list) {
                  const qText = String(qObj.question?.text || '').trim();
                  const aText = String(qObj.correctAnswer || '').trim();
                  const inc = Array.isArray(qObj.incorrectAnswers)
                    ? qObj.incorrectAnswers.map((x: any) => String(x).trim()).filter(Boolean)
                    : [];
                  if (!qText || !aText || inc.length === 0) continue;
                  const choices = Array.from(new Set([aText, ...inc]));
                  const diff = ['easy', 'medium', 'hard'].includes(qObj.difficulty)
                    ? qObj.difficulty
                    : 'medium';
                  const r = insertStmt.run(
                    'General Knowledge',
                    String(qObj.category || 'General Trivia').replace(/_/g, ' '),
                    diff,
                    qText,
                    aText,
                    JSON.stringify(choices),
                    'The Trivia API v2 (Live)'
                  );
                  if (r.changes > 0) addedCount++;
                }
                database.exec('COMMIT');
              }

              const totalRow = database
                .prepare(`SELECT COUNT(*) as total FROM questions`)
                .get() as { total: number };

              res.setHeader('Content-Type', 'application/json');
              res.end(
                JSON.stringify({
                  addedCount,
                  totalQuestions: Number(totalRow.total),
                })
              );
            } catch (err: any) {
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message }));
            }
          })();
          return;
        }

        next();
      } catch (err: any) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify({ error: err.message || 'Internal SQLite error' }));
      }
    });
  };

  return {
    name: 'sqlite-trivia-api-plugin',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}
