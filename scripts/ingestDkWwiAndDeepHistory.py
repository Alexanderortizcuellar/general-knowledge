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

def deep_extract_dk_book(pdf_substr, category, subcategory, book_label):
    pdf_path = find_pdf(pdf_substr)
    if not pdf_path:
        print(f"! Could not find {pdf_substr}")
        return 0

    doc = fitz.open(pdf_path)
    toc = doc.get_toc()
    print(f"Deep-scanning {os.path.basename(pdf_path)} ({len(doc)} pages)...")

    # Map every page to its nearest TOC spread title
    page_to_title = {}
    toc_titles = []
    sorted_toc = sorted([(pnum, clean_str(re.sub(r'\s+\d+$', '', title))) for lvl, title, pnum in toc if pnum >= 8], key=lambda x: x[0])

    for idx, (pnum, title) in enumerate(sorted_toc):
        t_clean = re.sub(r'^\d+\.\s*', '', title)
        if len(t_clean) < 4 or t_clean.lower() in ('contents', 'introduction', 'timeline', 'index', 'acknowledgements'):
            continue
        if t_clean not in toc_titles:
            toc_titles.append(t_clean)
        next_pnum = sorted_toc[idx + 1][0] if idx + 1 < len(sorted_toc) else len(doc)
        for p in range(pnum, min(next_pnum, pnum + 6)):
            page_to_title[p] = t_clean

    # Both UK ("28 June 1914", "16 AUGUST") and US ("AUGUST 1, 1936") timeline date formats
    date_line_pat = re.compile(
        r'^(?:'
        r'\d{1,2}(?:[–-]\d{1,2})?\s+(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)(?:\s+\d{4})?'
        r'|'
        r'(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)(?:\s+\d{1,2}(?:[–-]\d{1,2})?)?(?:,?\s+\d{4})?'
        r')$',
        re.I
    )

    timeline_events = [] # (date_str, desc_sent, section_title)
    spread_facts = []    # (section_title, fact_sent)

    for p_idx in range(10, len(doc) - 10):
        p_num = p_idx + 1
        txt = doc[p_idx].get_text()
        sec_title = page_to_title.get(p_num, '')

        # Detect page year context (e.g. 1914, 1915, 1916, 1917, 1918, 1939..1945)
        ym = re.search(r'\b(1[789]\d\d|20[012]\d)\b', txt[:350])
        page_year = ym.group(1) if ym else ''

        lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]

        # 1. Extract Timeline Date Boxes (UK & US formats)
        i = 0
        while i < len(lines) - 1:
            line = lines[i]
            if date_line_pat.match(line) and any(ch.isdigit() for ch in line):
                d_label = line
                if page_year and not re.search(r'\b\d{4}\b', d_label):
                    d_label = f"{d_label} {page_year}"

                desc_lines = []
                j = i + 1
                while j < len(lines) and len(desc_lines) < 5:
                    if date_line_pat.match(lines[j]) or lines[j].isupper():
                        break
                    desc_lines.append(lines[j])
                    j += 1
                desc = clean_str(' '.join(desc_lines))
                if 35 <= len(desc) <= 230 and '.' in desc:
                    first_s = desc.split('.')[0].strip() + '.'
                    if len(first_s) >= 32:
                        timeline_events.append((d_label, first_s))
                i = j
            else:
                i += 1

        # 2. Extract Spread Sentences linked to the TOC Chapter/Spread Title
        if sec_title and len(toc_titles) >= 4:
            sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', txt) if 65 <= len(clean_str(s)) <= 240]
            count_for_page = 0
            for s in sents:
                # Pick sentences with historical dates, numbers, or key actions
                if any(ch.isdigit() for ch in s) or sec_title.lower() in s.lower():
                    masked = re.sub(re.escape(sec_title), 'this historical campaign, battle, or topic', s, flags=re.I)
                    if len(masked) >= 60:
                        spread_facts.append((sec_title, masked))
                        count_for_page += 1
                        if count_for_page >= 3:
                            break

    inserted = 0
    dates_pool = list(set(d for d, _ in timeline_events))

    for d_label, first_s in timeline_events:
        if len(dates_pool) < 4:
            break
        choices = [d_label] + random.sample([d for d in dates_pool if d.lower() != d_label.lower()], 3)
        random.shuffle(choices)
        q_text = f"[{book_label} Timeline] On what date did the following event take place: \"{first_s}\"?"
        inserted += insert_question(category, subcategory, 'medium', q_text, d_label, choices, book_label)

    for sec_title, masked_s in spread_facts:
        if len(toc_titles) < 4:
            break
        choices = [sec_title] + random.sample([t for t in toc_titles if t.lower() != sec_title.lower()], 3)
        random.shuffle(choices)
        q_text = f"[{book_label}] Which chapter, battle, or historical topic is described here: \"{masked_s}\"?"
        inserted += insert_question(category, subcategory, 'medium', q_text, sec_title, choices, book_label)

    conn.commit()
    print(f"  ✓ Inserted +{inserted} deep-extracted questions from {book_label}")
    return inserted

if __name__ == '__main__':
    total_added = 0
    books_to_deep_scan = [
        ('World War I (DORLING', 'History & Politics', 'World War I (1914–1918)', 'DK World War I: Definitive Visual Guide'),
        ('World War II The Definitive', 'History & Politics', 'World War II (1939–1945)', 'DK World War II: Definitive Visual History'),
        ('World War II Map by Map', 'History & Politics', 'World War II (1939–1945)', 'DK World War II Map by Map'),
        ('Battles That Changed History', 'History & Politics', 'Decisive World Battles', 'DK Battles That Changed History'),
        ('Commanders Historys Greatest', 'History & Politics', 'Military Commanders & Leaders', 'DK Commanders: Greatest Military Leaders'),
        ('Ancient Rome • From Everyday', 'History & Politics', 'Ancient & Classical: Ancient Rome', 'DK Ancient Rome'),
        ('DK Eyewitness Ancient Rome', 'History & Politics', 'Ancient & Classical: Ancient Rome', 'DK Eyewitness Ancient Rome'),
        ('Ancient Egypt • From Everyday', 'History & Politics', 'Ancient & Classical: Ancient Egypt', 'DK Ancient Egypt'),
        ('The Little Book of History', 'History & Politics', 'World History', 'DK The Little Book of History'),
        ('Explanatorium of History', 'History & Politics', 'World History', 'DK Explanatorium of History'),
        ('History of Britain  Ireland (DK)', 'History & Politics', 'European & British History', 'DK History of Britain & Ireland'),
        ('Books That Changed History', 'History & Politics', 'Books & Ideas That Changed History', 'DK Books That Changed History'),
    ]

    for substr, cat, subcat, label in books_to_deep_scan:
        total_added += deep_extract_dk_book(substr, cat, subcat, label)

    cur.execute("SELECT COUNT(*) FROM questions")
    grand_total = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM questions WHERE category = 'History & Politics'")
    hist_total = cur.fetchone()[0]

    print("\n============================================================")
    print(f"Deep Extraction Added: +{total_added:,} new questions")
    print(f"Total History & Politics Questions in SQLite: {hist_total:,}")
    print(f"Grand Total Questions in SQLite Database: {grand_total:,}")
    cur.execute("""
        SELECT subcategory, COUNT(*) as c
        FROM questions
        WHERE category = 'History & Politics'
        GROUP BY subcategory
        ORDER BY c DESC
        LIMIT 15
    """)
    for sub, cnt in cur.fetchall():
        print(f"  - {sub}: {cnt:,} questions")
    print("============================================================")
