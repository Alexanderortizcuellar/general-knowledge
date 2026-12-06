import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import zlib from 'node:zlib';

const DB_PATH = path.resolve(process.cwd(), 'data', 'general-knowledge.sqlite');
const OUT_DIR = path.resolve(process.cwd(), 'public', 'trivia-data');
const MAX_ROWS_PER_CHUNK = 4000;

const DIFF_TO_CODE = { easy: 'e', medium: 'm', hard: 'h' };

function slugify(str) {
  return str
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function main() {
  if (!fs.existsSync(DB_PATH)) {
    console.error(`SQLite database not found at ${DB_PATH}`);
    process.exit(1);
  }

  // Recreate output directory cleanly
  fs.rmSync(OUT_DIR, { recursive: true, force: true });
  fs.mkdirSync(OUT_DIR, { recursive: true });

  const db = new DatabaseSync(DB_PATH, { readOnly: true });

  const totalRow = db.prepare(`SELECT COUNT(*) as total FROM questions`).get();
  const categories = db
    .prepare(`SELECT category, COUNT(*) as count FROM questions GROUP BY category ORDER BY count DESC`)
    .all();
  const subcategories = db
    .prepare(
      `SELECT category, subcategory, COUNT(*) as count FROM questions GROUP BY category, subcategory ORDER BY count DESC`
    )
    .all();
  const difficulties = db
    .prepare(`SELECT difficulty, COUNT(*) as count FROM questions GROUP BY difficulty`)
    .all();

  const chunksMeta = [];
  let totalRawBytes = 0;
  let totalGzipBytes = 0;

  for (const catRow of categories) {
    const category = String(catRow.category);
    const catSlug = slugify(category);

    // Fetch rows ordered by subcategory & id so related subcategories pack together into the same chunk
    const rows = db
      .prepare(
        `SELECT id, subcategory, difficulty, question, answer, choices_json, source
         FROM questions
         WHERE category = ?
         ORDER BY subcategory ASC, id ASC`
      )
      .all(category);

    // Group by subcategory first so small subcategories stay intact in a single chunk
    const bySub = new Map();
    for (const r of rows) {
      const sub = String(r.subcategory);
      if (!bySub.has(sub)) bySub.set(sub, []);
      bySub.get(sub).push(r);
    }

    const chunkBuckets = [];
    let currentBucket = [];

    for (const [, subRows] of bySub.entries()) {
      if (subRows.length > MAX_ROWS_PER_CHUNK) {
        // Flush current bucket if non-empty
        if (currentBucket.length > 0) {
          chunkBuckets.push(currentBucket);
          currentBucket = [];
        }
        // Split very large subcategory into evenly sized chunks
        for (let i = 0; i < subRows.length; i += MAX_ROWS_PER_CHUNK) {
          chunkBuckets.push(subRows.slice(i, i + MAX_ROWS_PER_CHUNK));
        }
      } else {
        if (currentBucket.length + subRows.length > MAX_ROWS_PER_CHUNK && currentBucket.length > 0) {
          chunkBuckets.push(currentBucket);
          currentBucket = [];
        }
        currentBucket.push(...subRows);
      }
    }
    if (currentBucket.length > 0) {
      chunkBuckets.push(currentBucket);
    }

    chunkBuckets.forEach((bucket, idx) => {
      const partSuffix = chunkBuckets.length > 1 ? `-p${idx + 1}` : '';
      const id = `${catSlug}${partSuffix}`;
      const file = `${id}.json`;

      const subList = [];
      const subIndex = new Map();
      const srcList = [];
      const srcIndex = new Map();

      const compactRows = bucket.map((r) => {
        const sub = String(r.subcategory);
        if (!subIndex.has(sub)) {
          subIndex.set(sub, subList.length);
          subList.push(sub);
        }
        const src = String(r.source || '');
        if (!srcIndex.has(src)) {
          srcIndex.set(src, srcList.length);
          srcList.push(src);
        }
        const diffCode = DIFF_TO_CODE[String(r.difficulty)] || 'm';
        return [
          Number(r.id),
          subIndex.get(sub),
          diffCode,
          String(r.question),
          String(r.answer),
          JSON.parse(String(r.choices_json)),
          srcIndex.get(src),
        ];
      });

      const payload = JSON.stringify({
        category,
        subcategories: subList,
        sources: srcList,
        rows: compactRows,
      });

      fs.writeFileSync(path.join(OUT_DIR, file), payload, 'utf8');
      const rawBytes = Buffer.byteLength(payload, 'utf8');
      const gzBytes = zlib.gzipSync(payload).length;
      totalRawBytes += rawBytes;
      totalGzipBytes += gzBytes;

      chunksMeta.push({
        id,
        file,
        category,
        subcategories: subList,
        count: compactRows.length,
      });

      console.log(
        `  wrote ${file.padEnd(36)} ${String(compactRows.length).padStart(6)} rows  ` +
          `${(rawBytes / 1024).toFixed(0).padStart(5)} KB raw  ` +
          `${(gzBytes / 1024).toFixed(0).padStart(4)} KB gz`
      );
    });
  }

  const manifest = {
    dbPath: 'static-json (public/trivia-data)',
    totalQuestions: Number(totalRow.total),
    categories: categories.map((c) => ({
      category: String(c.category),
      count: Number(c.count),
    })),
    subcategories: subcategories.map((s) => ({
      category: String(s.category),
      subcategory: String(s.subcategory),
      count: Number(s.count),
    })),
    difficulties: difficulties.map((d) => ({
      difficulty: String(d.difficulty),
      count: Number(d.count),
    })),
    chunks: chunksMeta,
  };

  const manifestJson = JSON.stringify(manifest);
  fs.writeFileSync(path.join(OUT_DIR, 'manifest.json'), manifestJson, 'utf8');
  const manifestGz = zlib.gzipSync(manifestJson).length;

  console.log('');
  console.log(
    `Manifest: ${(Buffer.byteLength(manifestJson) / 1024).toFixed(1)} KB raw (${(manifestGz / 1024).toFixed(1)} KB gz)`
  );
  console.log(
    `Exported ${chunksMeta.length} lazy chunks (${Number(totalRow.total).toLocaleString()} questions): ` +
      `${(totalRawBytes / 1024 / 1024).toFixed(2)} MB raw / ${(totalGzipBytes / 1024 / 1024).toFixed(2)} MB gzipped`
  );
}

main();
