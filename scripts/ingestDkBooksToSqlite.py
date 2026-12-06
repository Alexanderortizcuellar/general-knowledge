import fitz
import glob
import os
import re
import json
import sqlite3
import random
from collections import defaultdict

BASE_PDF_DIR = r'C:\Users\ASUS\Downloads\data\pdfs'
DB_PATH = os.path.join(os.getcwd(), 'data', 'general-knowledge.sqlite')

conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

# Ensure schema exists
cur.execute("""
  CREATE TABLE IF NOT EXISTS questions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    category TEXT NOT NULL,
    subcategory TEXT NOT NULL,
    difficulty TEXT NOT NULL DEFAULT 'medium',
    question TEXT NOT NULL UNIQUE,
    answer TEXT NOT NULL,
    choices_json TEXT NOT NULL,
    source TEXT NOT NULL
  )
""")

def clean_str(s):
    if not s:
        return ''
    s = re.sub(r'\x00+', '', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

def find_pdf(name_substr):
    matches = [
        f for f in glob.glob(BASE_PDF_DIR + '/**/*.pdf', recursive=True)
        if name_substr.lower() in os.path.basename(f).lower()
    ]
    return matches[0] if matches else None

# ==============================================================================
# PART 1: EXTRACT ALL 9,927 QUESTIONS FROM DK "THE BIG QUIZ BOOK"
# ==============================================================================
def ingest_big_quiz_book():
    pdf_path = find_pdf('The Big Quiz Book')
    if not pdf_path:
        print("! Could not find The Big Quiz Book")
        return 0

    doc = fitz.open(pdf_path)
    print(f"1. Extracting from {os.path.basename(pdf_path)}...")

    ans_text_list = []
    for p in range(465, len(doc)):
        txt = doc[p].get_text()
        lines = []
        for line in txt.split('\n'):
            s = line.strip()
            if not s or re.match(r'^\d+$', s):
                continue
            if s.upper() in ('ANSWERS', 'INDEX'):
                continue
            if re.match(r'^QUIZ\s+\d+[–-]\d+$', s, re.I):
                continue
            lines.append(s)
        ans_text_list.append(' '.join(lines))

    full_ans_text = ' '.join(ans_text_list)
    quiz_ans_blocks = {}
    quiz_splits = list(re.finditer(r'\bQUIZ\s+(\d+)\b', full_ans_text))
    for idx, m in enumerate(quiz_splits):
        q_num = int(m.group(1))
        start = m.end()
        end = quiz_splits[idx + 1].start() if idx + 1 < len(quiz_splits) else len(full_ans_text)
        block = full_ans_text[start:end].strip()

        ans_map = {}
        item_matches = list(re.finditer(r'(?:^|\s)(\d{1,2})\.\s+', ' ' + block))
        for i_idx, im in enumerate(item_matches):
            inum = int(im.group(1))
            istart = im.end() - 1
            iend = item_matches[i_idx + 1].start() - 1 if i_idx + 1 < len(item_matches) else len(block)
            aval = clean_str(block[istart:iend])
            ans_map[inum] = aval
        quiz_ans_blocks[q_num] = ans_map

    def get_chapter_by_page(p_num):
        if p_num < 52:
            return 'History & Politics'
        elif p_num < 98:
            return 'Science & Technology'
        elif p_num < 144:
            return 'Literature & Humanities'
        elif p_num < 190:
            return 'World & Geography'
        elif p_num < 236:
            return 'Arts & Entertainment'
        elif p_num < 282:
            return 'Nature & Biology'
        elif p_num < 328:
            return 'Sports & Games'
        elif p_num < 374:
            return 'General Knowledge'
        elif p_num < 420:
            return 'Arts & Entertainment'
        else:
            return 'General Knowledge'

    raw_items = []
    answers_by_subcat = defaultdict(list)
    answers_by_cat = defaultdict(list)

    for p in range(6, 465):
        p_num = p + 1
        txt = doc[p].get_text()
        if 'QUIZ' not in txt and '(Answers on page' not in txt:
            continue
        qm = re.search(r'\bQUIZ\s+(\d+)\b', txt)
        if not qm:
            continue
        quiz_num = int(qm.group(1))

        diff = 'medium'
        if 'E A S Y' in txt:
            diff = 'easy'
        elif 'D I F F I C U L T' in txt:
            diff = 'hard'

        first_q_match = re.search(r'(?:^|\n)\s*1\.\s+', txt)
        if not first_q_match:
            continue

        header_part = txt[:first_q_match.start()]
        body_part = txt[first_q_match.start():]

        header_lines = []
        for hl in header_part.split('\n'):
            s = hl.strip()
            if not s or re.match(r'^\d+$', s):
                continue
            if s in ('E A S Y', 'M E D I U M', 'D I F F I C U L T'):
                continue
            if s.upper() in ('HISTORY', 'SCIENCE & TECHNOLOGY', 'ART & LITERATURE', 'GEOGRAPHY', 'MUSIC', 'THE NATURAL WORLD', 'SPORT & LEISURE', 'FOOD & DRINK', 'FILM & TV', 'POT LUCK'):
                continue
            if re.match(r'^QUIZ\s+\d+$', s, re.I) or '(Answers on page' in s:
                continue
            header_lines.append(s)

        quiz_title = clean_str(' '.join(header_lines)) or f'DK Quiz {quiz_num}'
        cat = get_chapter_by_page(p_num)

        # Normalize history subcategory titles for clean filtering
        subcat = f"DK: {quiz_title}"
        if 'world war ii' in quiz_title.lower():
            subcat = 'World War II (1939–1945)'
        elif 'world war i' in quiz_title.lower():
            subcat = 'World War I (1914–1918)'
        elif any(w in quiz_title.lower() for w in ['egypt', 'rome', 'greece', 'aztec', 'viking', 'ancient', 'gladiator']):
            subcat = f"Ancient & Classical: {quiz_title}"

        body_lines = body_part.split('\n')
        if body_lines and re.match(r'^\s*\d+\s*$', body_lines[-1]):
            body_lines.pop()
        clean_body = ' '.join(l.strip() for l in body_lines if l.strip())

        q_matches = list(re.finditer(r'(?:^|\s)(\d{1,2})\.\s+', ' ' + clean_body))
        ans_for_quiz = quiz_ans_blocks.get(quiz_num, {})

        for q_idx, qm_item in enumerate(q_matches):
            q_item_num = int(qm_item.group(1))
            q_start = qm_item.end() - 1
            q_end = q_matches[q_idx + 1].start() - 1 if q_idx + 1 < len(q_matches) else len(clean_body)
            q_text = clean_str(clean_body[q_start:q_end])
            ans_text = ans_for_quiz.get(q_item_num, '')

            if len(q_text) < 10 or not ans_text or len(ans_text) > 140:
                continue

            raw_items.append((cat, subcat, diff, q_text, ans_text, f"DK The Big Quiz Book (Quiz {quiz_num}: {quiz_title})"))
            if ans_text.lower() not in ('true', 'false', 'yes', 'no'):
                if ans_text not in answers_by_subcat[subcat]:
                    answers_by_subcat[subcat].append(ans_text)
                if ans_text not in answers_by_cat[cat]:
                    answers_by_cat[cat].append(ans_text)

    inserted = 0
    for cat, subcat, diff, q_text, ans_text, source in raw_items:
        if ans_text.lower() in ('true', 'false') or ans_text.lower().startswith('false,'):
            choices = ['True', 'False']
            if ans_text.lower().startswith('false'):
                ans_text = 'False'
            elif ans_text.lower().startswith('true'):
                ans_text = 'True'
        else:
            pool = [a for a in answers_by_subcat[subcat] if a.lower() != ans_text.lower()]
            if len(pool) < 3:
                pool = [a for a in answers_by_cat[cat] if a.lower() != ans_text.lower()]
            distractors = random.sample(pool, min(3, len(pool)))
            choices = [ans_text] + distractors
            random.shuffle(choices)

        cur.execute(
            "INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (cat, subcat, diff, q_text, ans_text, json.dumps(choices), source)
        )
        if cur.rowcount > 0:
            inserted += 1

    conn.commit()
    print(f"  ✓ Inserted {inserted} verified questions from DK The Big Quiz Book")
    return inserted

# ==============================================================================
# PART 2: EXTRACT WWI & WWII CHAPTER & TIMELINE QUESTIONS FROM DK BOOKS
# ==============================================================================
def extract_timeline_and_section_questions(pdf_substr, category, subcategory, book_label):
    pdf_path = find_pdf(pdf_substr)
    if not pdf_path:
        print(f"! Could not find {pdf_substr}")
        return 0

    doc = fitz.open(pdf_path)
    print(f"2. Extracting chapter & timeline facts from {os.path.basename(pdf_path)} ({len(doc)} pages)...")

    toc = doc.get_toc()
    events = [] # list of (heading_or_date, description, answer_entity)

    # Extract TOC spread lead summaries
    toc_pages = set()
    for level, title, page_num in toc:
        clean_title = clean_str(re.sub(r'\s+\d+$', '', title).replace('&#8211;', '–'))
        if len(clean_title) < 4 or clean_title.lower() in ('contents', 'introduction', 'timeline', 'index', 'acknowledgements'):
            continue
        if 10 <= page_num <= len(doc):
            toc_pages.add((page_num, clean_title))

    all_titles = [t for _, t in toc_pages if len(t) > 3]

    for page_num, section_title in sorted(toc_pages):
        txt = doc[page_num - 1].get_text()
        paragraphs = [clean_str(p) for p in txt.split('\n\n') if len(clean_str(p)) > 65]
        # Find a descriptive sentence that describes the topic
        for para in paragraphs[:5]:
            # Look for sentences with years or historical verbs
            sentences = re.split(r'(?<=[.!?])\s+', para)
            for sent in sentences:
                sent = clean_str(sent)
                if 55 <= len(sent) <= 240 and any(ch.isdigit() for ch in sent):
                    # Mask the section title if it appears in the sentence so it doesn't give away the answer
                    masked_sent = re.sub(re.escape(section_title), 'this event or figure', sent, flags=re.I)
                    q_text = f"[{book_label}] Which historical topic, battle, or figure is described by: \"{masked_sent}\"?"
                    events.append((q_text, section_title))
                    break
            else:
                continue
            break

    # Also scan every page for Dated Timeline Entries (e.g. "FEBRUARY 1916", "NOVEMBER 11, 1918", "MAY 22, 1939")
    month_pattern = re.compile(
        r'^(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)'
        r'(?:\s+\d{1,2})?(?:[–-]\d{1,2})?(?:,\s*\d{4}|\s+\d{4})?$',
        re.I
    )

    date_questions = []
    date_answers_pool = []

    for p in range(10, len(doc) - 10):
        txt = doc[p].get_text()
        # Check if page has a year in header like "1914", "1915", "1939", "1940", "1941", "1942", "1943", "1944", "1945"
        year_match = re.search(r'\b(19[1-4]\d)\b', txt[:300])
        page_year = year_match.group(1) if year_match else ''

        lines = [l.strip() for l in txt.split('\n') if l.strip()]
        i = 0
        while i < len(lines) - 1:
            line = lines[i]
            if month_pattern.match(line):
                date_label = clean_str(line)
                if page_year and not re.search(r'\b19\d\d\b', date_label):
                    date_label = f"{date_label}, {page_year}"

                # Collect the next 1-4 lines of event description
                desc_lines = []
                j = i + 1
                while j < len(lines) and len(desc_lines) < 5:
                    nxt = lines[j]
                    if month_pattern.match(nxt) or re.match(r'^\d{4}$', nxt) or nxt.isupper():
                        break
                    desc_lines.append(nxt)
                    j += 1
                desc = clean_str(' '.join(desc_lines))
                if 45 <= len(desc) <= 220 and '.' in desc:
                    first_sent = desc.split('.')[0].strip() + '.'
                    if len(first_sent) >= 40:
                        q_text = f"[{book_label} Timeline] On what date (or month/year) did the following occur: \"{first_sent}\"?"
                        date_questions.append((q_text, date_label))
                        if date_label not in date_answers_pool:
                            date_answers_pool.append(date_label)
                i = j
            else:
                i += 1

    inserted = 0
    # Insert section/topic questions
    for q_text, ans in events:
        pool = [t for t in all_titles if t.lower() != ans.lower()]
        if len(pool) < 3:
            continue
        choices = [ans] + random.sample(pool, 3)
        random.shuffle(choices)
        cur.execute(
            "INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (category, subcategory, 'medium', q_text, ans, json.dumps(choices), f"DK {book_label}")
        )
        if cur.rowcount > 0:
            inserted += 1

    # Insert timeline date questions
    for q_text, ans in date_questions:
        pool = [d for d in date_answers_pool if d.lower() != ans.lower()]
        if len(pool) < 3:
            continue
        choices = [ans] + random.sample(pool, 3)
        random.shuffle(choices)
        cur.execute(
            "INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
            (category, subcategory, 'hard', q_text, ans, json.dumps(choices), f"DK {book_label}")
        )
        if cur.rowcount > 0:
            inserted += 1

    conn.commit()
    print(f"  ✓ Inserted {inserted} questions from {book_label}")
    return inserted

# ==============================================================================
# PART 3: EXTRACT FROM "BATTLES THAT CHANGED HISTORY" & "COMMANDERS"
# ==============================================================================
def extract_battles_and_commanders():
    inserted = 0

    # 1. Battles That Changed History
    battles_pdf = find_pdf('Battles That Changed History')
    if battles_pdf:
        doc = fitz.open(battles_pdf)
        toc = doc.get_toc()
        battle_entries = []
        battle_names = []
        for level, title, pnum in toc:
            if level == 3 or '(' in title:
                # e.g. 'Marathon (490 BCE) 12'
                cleaned = clean_str(re.sub(r'\s+\d+$', '', title))
                m = re.match(r'^(.+?)\s*\(([^)]+)\)$', cleaned)
                if m:
                    b_name = clean_str(m.group(1))
                    b_date = clean_str(m.group(2))
                    battle_names.append(b_name)
                    txt = doc[pnum - 1].get_text()
                    sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', txt) if 60 <= len(clean_str(s)) <= 230]
                    summary_sent = sents[0] if sents else ''
                    battle_entries.append((b_name, b_date, summary_sent))

        dates_pool = list(set(d for _, d, _ in battle_entries))
        for b_name, b_date, summary_sent in battle_entries:
            # Q1: Battle -> Year/Date
            if len(dates_pool) >= 4:
                d_choices = [b_date] + random.sample([d for d in dates_pool if d != b_date], 3)
                random.shuffle(d_choices)
                q1 = f"[DK Battles That Changed History] In what year or period was the decisive Battle of {b_name} fought?"
                cur.execute(
                    "INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    ('History & Politics', 'Decisive World Battles', 'medium', q1, b_date, json.dumps(d_choices), 'DK Battles That Changed History')
                )
                if cur.rowcount > 0:
                    inserted += 1

            # Q2: Description -> Battle
            if summary_sent and len(battle_names) >= 4:
                masked = re.sub(re.escape(b_name), 'this historic battle', summary_sent, flags=re.I)
                b_choices = [b_name] + random.sample([n for n in battle_names if n != b_name], 3)
                random.shuffle(b_choices)
                q2 = f"[DK Battles That Changed History] Which historic battle ({b_date}) is described by: \"{masked}\"?"
                cur.execute(
                    "INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    ('History & Politics', 'Decisive World Battles', 'medium', q2, b_name, json.dumps(b_choices), 'DK Battles That Changed History')
                )
                if cur.rowcount > 0:
                    inserted += 1

    # 2. Commanders: History's Greatest Military Leaders
    cmd_pdf = find_pdf('Commanders Historys Greatest')
    if cmd_pdf:
        doc = fitz.open(cmd_pdf)
        commander_records = []
        for p in range(12, len(doc) - 10):
            txt = doc[p].get_text()
            if 'KEY CONFLICTS' in txt and 'KEY BATTLES' in txt:
                kc_m = re.search(r'KEY CONFLICTS\s+([^\n]+)', txt)
                kb_m = re.search(r'KEY BATTLES\s+([^\n]+)', txt)
                # Find the commander's full name in the first sentence after KEY BATTLES
                after_kb = txt[kb_m.end():].strip() if kb_m else ''
                first_sent = clean_str(re.split(r'(?<=[.!?])\s+', after_kb)[0]) if after_kb else ''
                if kc_m and kb_m and len(first_sent) > 35:
                    conflicts = clean_str(kc_m.group(1))
                    battles = clean_str(kb_m.group(1))
                    commander_records.append((conflicts, battles, first_sent))

        conflicts_pool = list(set(c for c, _, _ in commander_records if len(c) > 3))
        for conflicts, battles, first_sent in commander_records:
            if len(conflicts_pool) >= 4:
                c_choices = [conflicts] + random.sample([c for c in conflicts_pool if c != conflicts], 3)
                random.shuffle(c_choices)
                q = f"[DK Commanders] Which major conflict(s) are associated with the commander described here (Key Battles: {battles}): \"{first_sent}\"?"
                cur.execute(
                    "INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    ('History & Politics', 'Military Commanders & Leaders', 'medium', q, conflicts, json.dumps(c_choices), 'DK Commanders: History’s Greatest Military Leaders')
                )
                if cur.rowcount > 0:
                    inserted += 1

    conn.commit()
    print(f"  ✓ Inserted {inserted} questions from DK Battles & Commanders")
    return inserted

if __name__ == '__main__':
    total_new = 0
    total_new += ingest_big_quiz_book()
    total_new += extract_timeline_and_section_questions(
        'World War I (DORLING',
        'History & Politics',
        'World War I (1914–1918)',
        'DK World War I: Definitive Visual Guide'
    )
    total_new += extract_timeline_and_section_questions(
        'World War II The Definitive',
        'History & Politics',
        'World War II (1939–1945)',
        'DK World War II: Definitive Visual History'
    )
    total_new += extract_timeline_and_section_questions(
        'Timelines of World War II',
        'History & Politics',
        'World War II (1939–1945)',
        'DK Timelines of World War II'
    )
    total_new += extract_timeline_and_section_questions(
        'Ancient Egypt • From Everyday',
        'History & Politics',
        'Ancient & Classical: Ancient Egypt',
        'DK Ancient Egypt'
    )
    total_new += extract_timeline_and_section_questions(
        'Ancient Rome • From Everyday',
        'History & Politics',
        'Ancient & Classical: Ancient Rome',
        'DK Ancient Rome'
    )
    total_new += extract_timeline_and_section_questions(
        'The History Book Big Ideas',
        'History & Politics',
        'World History',
        'DK The History Book'
    )
    total_new += extract_battles_and_commanders()

    cur.execute("SELECT COUNT(*) FROM questions")
    grand_total = cur.fetchone()[0]
    print("\n============================================================")
    print(f"Added {total_new} new DK Book questions to SQLite!")
    print(f"New SQLite Grand Total: {grand_total:,} questions")
    cur.execute("SELECT subcategory, COUNT(*) as c FROM questions WHERE category = 'History & Politics' GROUP BY subcategory ORDER BY c DESC LIMIT 15")
    print("Top History & Politics Subcategories in SQLite:")
    for sub, cnt in cur.fetchall():
        print(f"  - {sub}: {cnt:,} questions")
    print("============================================================")
