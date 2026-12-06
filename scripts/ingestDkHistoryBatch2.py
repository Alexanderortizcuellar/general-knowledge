import fitz
import glob
import os
import re
import json
import sqlite3
import random

BASE_PDF_DIR = r'C:\Users\ASUS\Downloads\data\pdfs'
DB_PATH = os.path.join(os.getcwd(), 'data', 'general-knowledge.sqlite')

conn = sqlite3.connect(DB_PATH)
cur = conn.cursor()

def clean_str(s):
    if not s:
        return ''
    s = re.sub(r'\x00+', '', s)
    s = re.sub(r'&#8211;', '–', s)
    s = re.sub(r'\s+', ' ', s).strip()
    return s

def find_pdf(name_substr):
    matches = [
        f for f in glob.glob(BASE_PDF_DIR + '/**/*.pdf', recursive=True)
        if name_substr.lower() in os.path.basename(f).lower()
    ]
    return matches[0] if matches else None

def insert_question(cat, subcat, diff, q_text, ans_text, choices, source):
    cur.execute(
        "INSERT OR IGNORE INTO questions (category, subcategory, difficulty, question, answer, choices_json, source) VALUES (?, ?, ?, ?, ?, ?, ?)",
        (cat, subcat, diff, q_text, ans_text, json.dumps(choices), source)
    )
    return 1 if cur.rowcount > 0 else 0

# ==============================================================================
# 1. EXTRACT FROM "TIMELINES OF WORLD WAR II" (DK, 322 Pages)
# ==============================================================================
def ingest_timelines_of_wwii():
    pdf_path = find_pdf('Timelines of World War II')
    if not pdf_path:
        return 0
    doc = fitz.open(pdf_path)
    print(f"1. Scanning {os.path.basename(pdf_path)} ({len(doc)} pages)...")

    date_pat = re.compile(
        r'^(?:\d{1,2}(?:[–-]\d{1,2})?\s+)?'
        r'(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)'
        r'(?:\s+\d{1,2}(?:[–-]\d{1,2})?)?'
        r'(?:,?\s+19[1-4]\d)?$',
        re.I
    )

    entries = [] # (date_str, title_str, desc_sent)
    for p in range(10, len(doc) - 10):
        txt = doc[p].get_text()
        lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]
        # Look for the spread year at the top of the page
        page_year = ''
        for hl in lines[:6]:
            ym = re.match(r'^(19[1-4]\d)(?:[–-]\d{2,4})?$', hl)
            if ym:
                page_year = ym.group(1)
                break

        i = 0
        while i < len(lines) - 2:
            line = lines[i]
            if date_pat.match(line):
                d_str = line
                if page_year and not re.search(r'\b19[1-4]\d\b', d_str):
                    d_str = f"{d_str} ({page_year})"

                # Next line is often the event title (or another date if two dates are stacked)
                if date_pat.match(lines[i + 1]) and i + 2 < len(lines):
                    d_str = lines[i + 1]
                    if page_year and not re.search(r'\b19[1-4]\d\b', d_str):
                        d_str = f"{d_str} ({page_year})"
                    i += 1

                title_candidate = lines[i + 1]
                if 4 <= len(title_candidate) <= 65 and not title_candidate.endswith('.'):
                    # Collect body lines
                    body_lines = []
                    j = i + 2
                    while j < len(lines) and len(body_lines) < 7:
                        if date_pat.match(lines[j]):
                            break
                        body_lines.append(lines[j])
                        j += 1
                    body_text = clean_str(' '.join(body_lines))
                    sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', body_text) if 45 <= len(clean_str(s)) <= 240]
                    if sents:
                        entries.append((d_str, title_candidate, sents[0]))
                    i = j
                    continue
            i += 1

    titles_pool = list(set(t for _, t, _ in entries))
    dates_pool = list(set(d for d, _, _ in entries))
    inserted = 0

    for d_str, title_str, sent in entries:
        # Question A: Description -> WWII Event / Operation Title
        if len(titles_pool) >= 4:
            masked = re.sub(re.escape(title_str), 'this World War II event', sent, flags=re.I)
            choices = [title_str] + random.sample([t for t in titles_pool if t.lower() != title_str.lower()], 3)
            random.shuffle(choices)
            q_a = f"[DK Timelines of WWII • {d_str}] Which World War II event, pact, or operation is described here: \"{masked}\"?"
            inserted += insert_question(
                'History & Politics',
                'World War II (1939–1945)',
                'medium',
                q_a,
                title_str,
                choices,
                'DK Timelines of World War II'
            )

        # Question B: Event Title + Summary -> Date
        if len(dates_pool) >= 4 and re.search(r'\b19[1-4]\d\b', d_str):
            d_choices = [d_str] + random.sample([d for d in dates_pool if d.lower() != d_str.lower()], 3)
            random.shuffle(d_choices)
            q_b = f"[DK Timelines of WWII] When did \"{title_str}\" take place ({sent})?"
            inserted += insert_question(
                'History & Politics',
                'World War II (1939–1945)',
                'hard',
                q_b,
                d_str,
                d_choices,
                'DK Timelines of World War II'
            )

    conn.commit()
    print(f"  ✓ Inserted {inserted} questions from DK Timelines of World War II")
    return inserted

# ==============================================================================
# 2. EXTRACT FROM "TIMELINES OF WORLD HISTORY, 2022 EDITION" (DK, 322 Pages)
# ==============================================================================
def ingest_timelines_of_world_history():
    pdf_path = find_pdf('Timelines of World History, 2022')
    if not pdf_path:
        return 0
    doc = fitz.open(pdf_path)
    print(f"2. Scanning {os.path.basename(pdf_path)} ({len(doc)} pages)...")

    year_pat = re.compile(
        r'^(?:c\.\s*)?\d{1,4}(?:[–-]\d{1,4})?\s*(?:bce|ce|bc|ad)?$|^(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)?\s*\d{4}$',
        re.I
    )

    entries = []
    for p in range(10, len(doc) - 15):
        txt = doc[p].get_text()
        lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]
        i = 0
        while i < len(lines) - 2:
            line = lines[i]
            if year_pat.match(line) and any(c.isdigit() for c in line) and len(line) >= 3:
                y_str = line
                title_parts = []
                j = i + 1
                # Title lines in this book are short phrases before the first sentence with a period
                while j < len(lines) and len(title_parts) < 2:
                    if '.' in lines[j] or len(lines[j]) > 50 or year_pat.match(lines[j]):
                        break
                    title_parts.append(lines[j])
                    j += 1
                title_str = clean_str(' '.join(title_parts))
                if 4 <= len(title_str) <= 65:
                    body_lines = []
                    while j < len(lines) and len(body_lines) < 6:
                        if year_pat.match(lines[j]):
                            break
                        body_lines.append(lines[j])
                        j += 1
                    body_text = clean_str(' '.join(body_lines))
                    sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', body_text) if 45 <= len(clean_str(s)) <= 240]
                    if sents:
                        entries.append((y_str, title_str, sents[0]))
                    i = j
                    continue
            i += 1

    titles_pool = list(set(t for _, t, _ in entries))
    inserted = 0
    for y_str, title_str, sent in entries:
        if len(titles_pool) < 4:
            continue
        masked = re.sub(re.escape(title_str), 'this historical milestone', sent, flags=re.I)
        choices = [title_str] + random.sample([t for t in titles_pool if t.lower() != title_str.lower()], 3)
        random.shuffle(choices)
        q_text = f"[DK Timelines of World History • {y_str}] Which historical milestone or development is described here: \"{masked}\"?"
        inserted += insert_question(
            'History & Politics',
            'World History',
            'medium',
            q_text,
            title_str,
            choices,
            'DK Timelines of World History (2022 Edition)'
        )

    conn.commit()
    print(f"  ✓ Inserted {inserted} questions from DK Timelines of World History")
    return inserted

# ==============================================================================
# 3. UNIVERSAL TOC + TIMELINE EXTRACTOR FOR MAJOR DK HISTORY VOLUMES
# ==============================================================================
def ingest_dk_history_volume(pdf_substr, subcat_label, book_title):
    pdf_path = find_pdf(pdf_substr)
    if not pdf_path:
        print(f"! Not found: {pdf_substr}")
        return 0
    doc = fitz.open(pdf_path)
    toc = doc.get_toc()
    print(f"3. Scanning {os.path.basename(pdf_path)} ({len(doc)} pages, {len(toc)} TOC chapters)...")

    toc_entries = []
    for level, title, pnum in toc:
        t_clean = clean_str(re.sub(r'\s+\d+$', '', title))
        t_clean = re.sub(r'^\d+\.\s*', '', t_clean)
        if len(t_clean) < 4 or t_clean.lower() in ('contents', 'introduction', 'timeline', 'index', 'acknowledgments', 'acknowledgements', 'foreword'):
            continue
        if 8 <= pnum <= len(doc) - 5:
            toc_entries.append((pnum, t_clean))

    titles_pool = list(set(t for _, t in toc_entries))
    inserted = 0

    for pnum, section_title in toc_entries:
        if len(titles_pool) < 4:
            break
        txt = doc[pnum - 1].get_text()
        sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', txt) if 55 <= len(clean_str(s)) <= 240]
        picked = 0
        for sent in sents:
            if any(c.isdigit() for c in sent) or len(sent) > 85:
                masked = re.sub(re.escape(section_title), 'this historical subject', sent, flags=re.I)
                choices = [section_title] + random.sample([t for t in titles_pool if t.lower() != section_title.lower()], 3)
                random.shuffle(choices)
                q_text = f"[{book_title}] Which historical event, campaign, or figure is described by: \"{masked}\"?"
                if insert_question('History & Politics', subcat_label, 'medium', q_text, section_title, choices, book_title):
                    inserted += 1
                    picked += 1
                if picked >= 2:
                    break

    # Also extract month/year timeline boxes from pages
    month_pat = re.compile(
        r'^(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)'
        r'(?:\s+\d{1,2})?(?:[–-]\d{1,2})?(?:,\s*\d{4}|\s+\d{4})?$',
        re.I
    )
    date_items = []
    for p in range(10, len(doc) - 10):
        txt = doc[p].get_text()
        ym = re.search(r'\b(1[789]\d\d|20[012]\d)\b', txt[:350])
        page_year = ym.group(1) if ym else ''
        lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]
        i = 0
        while i < len(lines) - 1:
            if month_pat.match(lines[i]):
                d_label = lines[i]
                if page_year and not re.search(r'\b\d{4}\b', d_label):
                    d_label = f"{d_label}, {page_year}"
                desc_lines = []
                j = i + 1
                while j < len(lines) and len(desc_lines) < 5:
                    if month_pat.match(lines[j]) or lines[j].isupper():
                        break
                    desc_lines.append(lines[j])
                    j += 1
                desc = clean_str(' '.join(desc_lines))
                if 45 <= len(desc) <= 220 and '.' in desc:
                    first_s = desc.split('.')[0].strip() + '.'
                    if len(first_s) >= 40:
                        date_items.append((d_label, first_s))
                i = j
            else:
                i += 1

    dates_pool = list(set(d for d, _ in date_items))
    for d_label, first_s in date_items:
        if len(dates_pool) < 4:
            break
        choices = [d_label] + random.sample([d for d in dates_pool if d.lower() != d_label.lower()], 3)
        random.shuffle(choices)
        q_text = f"[{book_title} Timeline] When did the following historical event occur: \"{first_s}\"?"
        inserted += insert_question('History & Politics', subcat_label, 'hard', q_text, d_label, choices, book_title)

    conn.commit()
    print(f"  ✓ Inserted {inserted} questions from {book_title}")
    return inserted

if __name__ == '__main__':
    added = 0
    added += ingest_timelines_of_wwii()
    added += ingest_timelines_of_world_history()

    volumes = [
        ('World War II Map by Map', 'World War II (1939–1945)', 'DK World War II Map by Map'),
        ('The American Revolution A Visual History', 'American Revolution & Civil War', 'DK The American Revolution'),
        ('The Civil War_A Visual History', 'American Revolution & Civil War', 'DK The American Civil War'),
        ('The Vietnam War The Definitive', 'Cold War & Modern Conflicts', 'DK The Vietnam War'),
        ('Imperial China  The Definitive', 'Ancient & Imperial Civilizations', 'DK Imperial China'),
        ('Ancient Egypt The Definitive Illustrated', 'Ancient & Classical: Ancient Egypt', 'DK Ancient Egypt Definitive History'),
        ('History Year by Year', 'World History', 'DK History Year by Year'),
        ('Timelines of History The Ultimate', 'World History', 'DK Timelines of History'),
        ('History of the World Map by Map', 'World History', 'DK History of the World Map by Map'),
        ('World History From the Ancient World', 'World History', 'DK World History'),
        ('History The Definitive Visual Guide', 'World History', 'DK History: Definitive Visual Guide'),
        ('The Encyclopedia of War', 'Military History & Warfare', 'DK The Encyclopedia of War'),
        ('The Illustrated Encyclopedia of Warfare', 'Military History & Warfare', 'DK Illustrated Encyclopedia of Warfare'),
        ('Battle at Sea - 3,000 Years', 'Military History & Warfare', 'DK Battle at Sea: 3,000 Years of Naval Warfare'),
        ('Masters of War A Visual History', 'Military History & Warfare', 'DK Masters of War'),
        ('Civilization A History of the World in 1,000 Objects', 'Ancient & Imperial Civilizations', 'DK Civilization in 1,000 Objects'),
    ]

    for substr, subcat, title in volumes:
        added += ingest_dk_history_volume(substr, subcat, title)

    cur.execute("SELECT COUNT(*) FROM questions")
    grand_total = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM questions WHERE category = 'History & Politics'")
    history_total = cur.fetchone()[0]

    print("\n============================================================")
    print(f"Batch 2 Added: +{added:,} DK History, WWI & WWII questions")
    print(f"Total History & Politics Questions in SQLite: {history_total:,}")
    print(f"Grand Total Questions in SQLite Database: {grand_total:,}")
    print("\nBreakdown of History & Politics Sub-Topics in SQLite:")
    cur.execute("""
        SELECT subcategory, COUNT(*) as c
        FROM questions
        WHERE category = 'History & Politics'
        GROUP BY subcategory
        ORDER BY c DESC
        LIMIT 20
    """)
    for sub, cnt in cur.fetchall():
        print(f"  - {sub}: {cnt:,} questions")
    print("============================================================")
