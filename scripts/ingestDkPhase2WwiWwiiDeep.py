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

# Complete printed Table of Contents mapping for WWII pages 258-353 (which were omitted from PDF bookmark TOC)
WWII_MISSING_TOC_SPREADS = [
    (260, "D-Day Landings", "Airdrops followed by landings on five Normandy beaches; US troops face heavy fire on Omaha Beach before establishing beachheads."),
    (262, "Omaha Beach Landing", "Allied assault troops fight through intense German cliff defences on Omaha Beach on June 6, 1944."),
    (264, "Breakout from Normandy", "Fierce German resistance around Caen, St. Lô, and Falaise before the Allies break out from Normandy and advance toward Paris."),
    (266, "Personal Gear", "Compact fighting equipment, rations, compasses, and personal morale items carried by soldiers in World War II."),
    (268, "Hitler Bomb Plot", "July 1944 failed attempt by German officers led by Claus von Stauffenberg to assassinate Hitler at his Rastenburg headquarters."),
    (270, "Liberation of France and Belgium", "Allied liberation of Paris, eastern France, and Belgium in late summer 1944."),
    (272, "Red Army Offensive (Operation Bagration)", "Massive Soviet summer 1944 offensive that destroys German Army Group Centre and reaches Poland and the Balkans."),
    (274, "Warsaw Uprising", "1944 armed uprising against the German occupation by the Polish underground Home Army in Warsaw."),
    (276, "Resistance and Civil War in Greece", "German and Italian withdrawal from Greece followed by fighting between EDES and communist-backed ELAS resistance groups."),
    (278, "Balkan Snakepit (Yugoslav Partisans)", "Struggle in Yugoslavia involving royalist Chetniks and Josip Broz Tito's Communist Partisans uniting with the Red Army."),
    (280, "German Secret Weapons (V-1 and V-2)", "German retaliation campaign against Britain and Allied ports using V-1 flying bombs and V-2 ballistic rockets."),
    (282, "Operation Market Garden", "September 1944 Allied airborne operation attempting to capture bridges in the Netherlands and cross the Lower Rhine at Arnhem."),
    (284, "Machine and Submachine Guns", "Rapid-fire automatic infantry weapons of World War II including the MP40, Sten, Thompson, PPSh-41, and MG42."),
    (286, "Battle of the Bulge", "December 1944 German Ardennes counter-offensive that encircles US troops at Bastogne before being driven back."),
    (288, "George S. Patton", "Hard-driving American general who commanded the US Third Army across France, the Ardennes relief, and into Germany."),
    (292, "Endgame 1945", "The final Allied campaigns in Europe and the Pacific that brought World War II to an end in 1945."),
    (296, "Destruction of Germany's Cities & Yalta", "Allied fire-bombing of Dresden and German urban centers alongside the Yalta Conference of Roosevelt, Churchill, and Stalin."),
    (298, "The Bombing of Dresden", "February 1945 RAF and USAAF incendiary bombing raid that created a devastating firestorm in the German city of Dresden."),
    (300, "The Allies Invade the Reich", "American, British, and French armies cross the Rhine while Soviet forces advance from the East into heartland Germany."),
    (302, "Liberating the Nazi Death Camps", "Allied discovery and liberation of concentration and extermination camps revealing the full scale of Nazi atrocities."),
    (304, "Discovery of Belsen", "British liberation of the Bergen-Belsen concentration camp in April 1945."),
    (306, "Final Offensives in Europe & Fall of Berlin", "US and Soviet forces meet on the Elbe while the Red Army fights house-to-house to capture Berlin."),
    (308, "Deaths of the Dictators", "Adolf Hitler's suicide in his Berlin bunker, Karl Dönitz's succession, and the killing of Benito Mussolini by Italian partisans."),
    (310, "VE Day (Victory in Europe)", "Celebrations across Allied nations marking the unconditional surrender of Nazi Germany in May 1945."),
    (312, "The Battle for Iwo Jima", "February–March 1945 US Marine assault against fierce Japanese defence from tunnels and bunkers on Iwo Jima."),
    (314, "Okinawa", "Grim 1945 land and naval battle for Okinawa marked by massive kamikaze attacks on the Allied fleet."),
    (316, "Japan under Siege", "B-29 firebombing of Japanese cities, aerial mining of home waters, and the US submarine blockade of Japan."),
    (318, "Subjects of the Emperor (Japanese Home Front)", "Life on the Japanese home front under intense bombing, food shortages, and preparation for a final homeland defense."),
    (320, "Potsdam Conference", "July–August 1945 Allied summit in occupied Germany that issued the demand for Japan's unconditional surrender."),
    (322, "Medals and Decorations of World War II", "Military gallantry and campaign medals awarded by Britain, the United States, the Soviet Union, Germany, and Japan."),
    (324, "Hiroshima and Nagasaki", "August 1945 US atomic bombings of Hiroshima and Nagasaki alongside the Soviet invasion of Manchuria."),
    (326, "Hiroshima Atomic Bombing", "Devastation of Hiroshima on August 6, 1945, by the Little Boy atomic bomb dropped from the B-29 Enola Gay."),
    (328, "Japan Surrenders (VJ Day)", "Emperor Hirohito's radio broadcast announcing Japan's acceptance of Allied terms and the formal surrender aboard USS Missouri."),
    (332, "Aftermath 1946–1950", "Postwar reconstruction, geopolitical realignment, and the emergence of the Cold War superpower rivalry."),
    (336, "Counting the Cost", "The immense military and civilian death toll of World War II and the crisis of millions of refugees and displaced persons."),
    (338, "Postwar Refugees", "Mass displacement and migration of millions of civilians across Europe and Asia after the end of World War II."),
    (340, "The Fate of the Defeated (Nuremberg & Tokyo Trials)", "Allied occupation of Germany and Japan and the war crimes tribunals at Nuremberg and Tokyo."),
    (342, "The Iron Curtain", "Winston Churchill's Iron Curtain speech, the Marshall Plan, the Berlin Blockade, and the division of Germany."),
    (344, "Rebirth of Japan and West Germany", "Democratic constitutional reform and rapid postwar economic recovery in US-backed West Germany and Japan."),
    (346, "The End of Empires", "Postwar decolonization including independence for India and Indonesia and the 1948 creation of the State of Israel."),
    (348, "Red China", "Mao Zedong's Communist victory over Chiang Kai-shek's Nationalists and the 1949 founding of the People's Republic of China."),
    (350, "The Cold War", "Nuclear arms race and ideological confrontation between the United States and the Soviet Union after 1945."),
    (352, "The War Remembered", "Memorials, cemeteries, films, and historical commemorations dedicated to World War II.")
]

def extract_deep_wwi_and_wwii():
    total_inserted = 0

    configs = [
        ('World War I (DORLING', 'History & Politics', 'World War I (1914–1918)', 'DK World War I: Definitive Visual Guide', []),
        ('World War II The Definitive', 'History & Politics', 'World War II (1939–1945)', 'DK World War II: Definitive Visual History', WWII_MISSING_TOC_SPREADS),
    ]

    for pdf_substr, cat, subcat, label, extra_spreads in configs:
        pdf_path = find_pdf(pdf_substr)
        if not pdf_path:
            continue
        doc = fitz.open(pdf_path)
        print(f"=== Phase 2 Chapter-by-Chapter Extraction: {os.path.basename(pdf_path)} ===")

        # Build comprehensive page -> spread title map
        raw_toc = [(pnum, clean_str(re.sub(r'\s+\d+$', '', title))) for lvl, title, pnum in doc.get_toc() if 10 <= pnum <= 353]
        for pnum, title, _ in extra_spreads:
            raw_toc.append((pnum, title))
        raw_toc.sort(key=lambda x: x[0])

        page_to_title = {}
        spread_titles = []
        for idx, (pnum, title) in enumerate(raw_toc):
            t_clean = re.sub(r'^\d+\.\s*', '', title).strip()
            if len(t_clean) < 4 or t_clean.lower() in ('contents', 'introduction', 'timeline', 'index', 'acknowledgements', 'acknowledgments'):
                continue
            if t_clean not in spread_titles:
                spread_titles.append(t_clean)
            next_p = raw_toc[idx + 1][0] if idx + 1 < len(raw_toc) else 354
            for p in range(pnum, min(next_p, pnum + 5)):
                page_to_title[p] = t_clean

        book_inserted = 0

        # 1. Insert questions from extra_spreads descriptions (WWII 1944-1950 chapters)
        for pnum, title, summary in extra_spreads:
            choices = [title] + random.sample([t for t in spread_titles if t.lower() != title.lower()], 3)
            random.shuffle(choices)
            q_text = f"[{label} Chapters] Which 1944–1950 World War II event, campaign, or chapter is summarized by: \"{summary}\"?"
            book_inserted += insert_question(cat, subcat, 'medium', q_text, title, choices, label)

        # 2. Extract Printed Contents Page Summaries (pages 6-9)
        for cp in range(5, 10):
            ctxt = doc[cp].get_text()
            lines = [clean_str(l) for l in ctxt.split('\n') if clean_str(l)]
            for i in range(len(lines) - 1):
                candidate_title = re.sub(r'^[■O]\s*', '', lines[i]).strip()
                # Check if candidate_title matches a known spread title
                matched_t = next((t for t in spread_titles if t.lower() == candidate_title.lower()), None)
                if matched_t:
                    # Collect 1-3 description lines after title (skipping page numbers)
                    desc_parts = []
                    j = i + 1
                    while j < len(lines) and len(desc_parts) < 3:
                        if re.match(r'^\d{1,3}$', lines[j]):
                            j += 1
                            continue
                        if any(t.lower() == re.sub(r'^[■O]\s*', '', lines[j]).strip().lower() for t in spread_titles):
                            break
                        if lines[j].isupper() and len(lines[j]) > 5:
                            break
                        desc_parts.append(lines[j])
                        j += 1
                    summary_txt = clean_str(' '.join(desc_parts))
                    if 35 <= len(summary_txt) <= 240:
                        choices = [matched_t] + random.sample([t for t in spread_titles if t.lower() != matched_t.lower()], 3)
                        random.shuffle(choices)
                        q_text = f"[{label} Chapter Overview] Which chapter or battle spread in {label} covers: \"{summary_txt}\"?"
                        book_inserted += insert_question(cat, subcat, 'easy', q_text, matched_t, choices, label)

        # 3. Scan every page (12..352) for Weapon/Gear items, Quotes, KEY MOMENT boxes, Tactical Map steps, and Sub-Section facts
        weapon_records = [] # (item_name, item_desc, spread_title)
        quote_records = []  # (speaker_attr, quote_text, spread_title)
        spread_sentences = [] # (spread_title, sentence)

        for p_idx in range(11, min(352, len(doc))):
            p_num = p_idx + 1
            sec_title = page_to_title.get(p_num, '')
            txt = doc[p_idx].get_text()
            flat_txt = clean_str(txt)

            # A. Numbered Weapon / Equipment / Aircraft / Gear items
            # Format 1 (WWI): "1 Mauser Gewehr 98 (German) entered service in 1898..."
            for m in re.finditer(r'\b(?:\d{1,2})\s+([A-Z0-9][A-Za-z0-9\s.\-–/“”\"]{2,38}?\([A-Za-z\s\-]+\))\s+([A-Z][^.]{25,220}\.)', flat_txt):
                w_name = clean_str(m.group(1))
                w_desc = clean_str(m.group(2))
                if len(w_name) >= 6 and len(w_desc) >= 28:
                    weapon_records.append((w_name, w_desc, sec_title or 'Military Technology'))

            # Format 2 (WWII): "O 1 Karabiner 98k, an improved version of the 1898 Mauser..."
            for m in re.finditer(r'\bO\s+\d{1,2}\s+([A-Z0-9][A-Za-z0-9\s.\-–/]{2,40}?),\s+([^.]{25,220}\.)', flat_txt):
                w_name = clean_str(m.group(1))
                w_desc = clean_str(m.group(2))
                if len(w_name) >= 4 and len(w_desc) >= 25:
                    weapon_records.append((w_name, w_desc, sec_title or 'Military Equipment'))

            # B. Historical Quotations with ALL-CAPS Attribution
            lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]
            for idx_l in range(len(lines) - 1):
                if (lines[idx_l].startswith('“') or lines[idx_l].startswith('"')) and len(lines[idx_l]) >= 20:
                    # Collect quote lines until closing quote
                    q_lines = [lines[idx_l]]
                    k = idx_l + 1
                    while k < len(lines) and len(q_lines) < 4 and not (q_lines[-1].endswith('”') or q_lines[-1].endswith('"')):
                        q_lines.append(lines[k])
                        k += 1
                    q_full = clean_str(' '.join(q_lines)).strip('“”"')
                    if k < len(lines) and 30 <= len(q_full) <= 240:
                        attr = lines[k]
                        # Attribution in DK WWI/WWII is uppercase, e.g. "GERMAN GENERAL ERICH LUDENDORFF, DESCRIBING PASSCHENDAELE, AUTUMN 1917"
                        if attr.isupper() and 12 <= len(attr) <= 115 and not re.match(r'^(JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER|BEFORE|AFTER|TIMELINE)\b', attr):
                            quote_records.append((attr.title(), q_full, sec_title))

            # C. Deep Spread Sentences (up to 6 distinct sentences per page that weren't captured in Phase 1)
            if sec_title and len(spread_titles) >= 6:
                raw_sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', txt)]
                page_taken = 0
                for s in raw_sents:
                    if 55 <= len(s) <= 235 and not s.isupper():
                        # Avoid pure photo credits or page numbers
                        if any(skip in s.lower() for skip in ['getty images', 'corbis', 'alamy', 'see pp.', 'see p.']):
                            continue
                        masked = re.sub(re.escape(sec_title), 'this campaign, battle, or historical development', s, flags=re.I)
                        if len(masked) >= 55:
                            spread_sentences.append((sec_title, masked))
                            page_taken += 1
                            if page_taken >= 7:
                                break

        # Insert Weapon / Equipment questions
        weapon_names_pool = list(set(w[0] for w in weapon_records))
        for w_name, w_desc, s_title in weapon_records:
            if len(weapon_names_pool) < 4:
                break
            masked_desc = re.sub(re.escape(w_name.split('(')[0].strip()), 'this weapon or piece of equipment', w_desc, flags=re.I)
            choices = [w_name] + random.sample([w for w in weapon_names_pool if w.lower() != w_name.lower()], 3)
            random.shuffle(choices)
            q_text = f"[{label} — {s_title}] Which specific weapon, aircraft, or military equipment item is described here: \"{masked_desc}\"?"
            book_inserted += insert_question(cat, subcat, 'hard', q_text, w_name, choices, label)

        # Insert Quotation questions
        speakers_pool = list(set(q[0] for q in quote_records))
        for speaker_attr, q_full, s_title in quote_records:
            if len(speakers_pool) < 4:
                break
            choices = [speaker_attr] + random.sample([sp for sp in speakers_pool if sp.lower() != speaker_attr.lower()], 3)
            random.shuffle(choices)
            ctx = f" ({s_title})" if s_title else ""
            q_text = f"[{label} Eyewitness & Quotes{ctx}] Who is attributed with the historical quote: \"{q_full}\"?"
            book_inserted += insert_question(cat, subcat, 'hard', q_text, speaker_attr, choices, label)

        # Insert Deep Spread Sentences
        for s_title, masked_s in spread_sentences:
            choices = [s_title] + random.sample([t for t in spread_titles if t.lower() != s_title.lower()], 3)
            random.shuffle(choices)
            q_text = f"[{label} Deep Study] Which historical battle, campaign, or chapter is described by: \"{masked_s}\"?"
            book_inserted += insert_question(cat, subcat, 'medium', q_text, s_title, choices, label)

        conn.commit()
        print(f"  ✓ +{book_inserted:,} new Phase 2 questions from {label} (weapons={len(weapon_records)}, quotes={len(quote_records)}, deep_facts={len(spread_sentences)})")
        total_inserted += book_inserted

    return total_inserted


def extract_wwii_map_by_map_and_timelines_deep():
    total_inserted = 0

    # 1. World War II Map by Map: Printed TOC map + Glossary + Deep Spread Facts + Tactical Map Boxes
    pdf_path = find_pdf('World War II Map by Map')
    if pdf_path:
        doc = fitz.open(pdf_path)
        label = 'DK World War II Map by Map'
        cat = 'History & Politics'
        subcat = 'World War II (1939–1945)'
        print(f"=== Phase 2 Deep Map-by-Map Extraction: {os.path.basename(pdf_path)} ===")

        # Parse printed TOC on pages 5-7 ("192 V-weapons", "186 The D-Day Landings", etc.)
        page_to_topic = {}
        topics_pool = []
        raw_entries = []
        for cp in range(4, 7):
            for line in doc[cp].get_text().split('\n'):
                line = clean_str(line)
                m = re.match(r'^(\d{2,3})\s+([A-Z][A-Za-z0-9\s,\-–’\']{3,55})$', line)
                if m:
                    pnum = int(m.group(1))
                    t_title = clean_str(m.group(2))
                    if t_title.lower() not in ('glossary', 'index', 'acknowledgments', 'acknowledgements'):
                        raw_entries.append((pnum, t_title))
                        if t_title not in topics_pool:
                            topics_pool.append(t_title)

        raw_entries.sort(key=lambda x: x[0])
        for idx, (pnum, t_title) in enumerate(raw_entries):
            next_p = raw_entries[idx + 1][0] if idx + 1 < len(raw_entries) else 276
            for p in range(pnum, min(next_p, pnum + 6)):
                page_to_topic[p] = t_title

        inserted_map = 0
        # Extract Glossary on pages 276-277
        glossary_items = []
        for gp in [275, 276]:
            if gp < len(doc):
                gtxt = doc[gp].get_text()
                # Match Glossary lines starting with bold term
                blocks = [clean_str(b[4]) for b in doc[gp].get_text("blocks") if clean_str(b[4])]
                for b in blocks:
                    if b.upper().startswith('GLOSSARY') or b.isdigit():
                        continue
                    # Split term and definition
                    m = re.match(r'^([A-Z][A-Za-z0-9\s,\-–/()]{2,32}?)\s+((?:The|A|An|German|US|British|Italian|Soviet|Large|Blanket|Military|Collective|Group|Cargo|Organization| Officially|Temporary)\b.+)$', b)
                    if m:
                        glossary_items.append((clean_str(m.group(1)), clean_str(m.group(2))))

        g_terms = list(set(g[0] for g in glossary_items))
        for term, defn in glossary_items:
            if len(g_terms) >= 4:
                choices = [term] + random.sample([t for t in g_terms if t.lower() != term.lower()], 3)
                random.shuffle(choices)
                q_text = f"[{label} Glossary] Which World War II term or organization is defined as: \"{defn}\"?"
                inserted_map += insert_question(cat, subcat, 'easy', q_text, term, choices, label)

        # Extract deep spread paragraphs & tactical map boxes across all 274 pages
        for p_idx in range(10, min(275, len(doc))):
            p_num = p_idx + 1
            topic = page_to_topic.get(p_num, '')
            if not topic or len(topics_pool) < 4:
                continue
            txt = doc[p_idx].get_text()
            sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', txt)]
            taken = 0
            for s in sents:
                if 55 <= len(s) <= 235 and not s.isupper():
                    if any(skip in s.lower() for skip in ['see pp.', 'see p.', 'flag marked']):
                        continue
                    masked = re.sub(re.escape(topic), 'this World War II campaign or event', s, flags=re.I)
                    choices = [topic] + random.sample([t for t in topics_pool if t.lower() != topic.lower()], 3)
                    random.shuffle(choices)
                    q_text = f"[{label}] Which World War II campaign, theatre, or event is described here: \"{masked}\"?"
                    inserted_map += insert_question(cat, subcat, 'medium', q_text, topic, choices, label)
                    taken += 1
                    if taken >= 6:
                        break

        conn.commit()
        print(f"  ✓ +{inserted_map:,} new Phase 2 questions from {label}")
        total_inserted += inserted_map

    # 2. Timelines of World War II: Extract second & third sentence details + event title matching
    tl_path = find_pdf('Timelines of World War II')
    if tl_path:
        doc = fitz.open(tl_path)
        label = 'DK Timelines of World War II'
        cat = 'History & Politics'
        subcat = 'World War II (1939–1945)'
        print(f"=== Phase 2 Deep Timelines of WWII Extraction: {os.path.basename(tl_path)} ===")

        date_pat = re.compile(
            r'^(?:\d{1,2}(?:[–-]\d{1,2})?\s+)?(?:January|February|March|April|May|June|July|August|September|October|November|December)(?:\s+\d{1,2}(?:[–-]\d{1,2})?)?(?:,?\s+19[34]\d)?$',
            re.I
        )
        events = [] # (event_title_with_date, body_sentence)
        for p_idx in range(8, len(doc) - 10):
            txt = doc[p_idx].get_text()
            ym = re.search(r'\b(193\d|194\d)\b', txt[:250])
            page_year = ym.group(1) if ym else ''
            lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]
            i = 0
            while i < len(lines) - 2:
                if date_pat.match(lines[i]) and any(ch.isdigit() for ch in lines[i]):
                    d_str = lines[i]
                    if page_year and not re.search(r'19[34]\d', d_str):
                        d_str = f"{d_str} {page_year}"
                    ev_title = lines[i + 1]
                    body_lines = []
                    j = i + 2
                    while j < len(lines) and len(body_lines) < 7:
                        if date_pat.match(lines[j]) or lines[j].startswith('△') or lines[j].startswith('▽') or lines[j].startswith('◁') or lines[j].startswith('▷'):
                            break
                        body_lines.append(lines[j])
                        j += 1
                    body = clean_str(' '.join(body_lines))
                    sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', body) if 45 <= len(clean_str(s)) <= 230]
                    if len(ev_title) >= 5 and len(sents) >= 1:
                        label_ans = f"{ev_title} ({d_str})"
                        for s in sents[:2]:
                            masked = re.sub(re.escape(ev_title), 'this World War II event', s, flags=re.I)
                            events.append((label_ans, masked))
                    i = j
                else:
                    i += 1

        ans_pool = list(set(e[0] for e in events))
        inserted_tl = 0
        for label_ans, masked in events:
            if len(ans_pool) < 4:
                break
            choices = [label_ans] + random.sample([a for a in ans_pool if a.lower() != label_ans.lower()], 3)
            random.shuffle(choices)
            q_text = f"[{label} Deep Detail] Which World War II event and date is described by: \"{masked}\"?"
            inserted_tl += insert_question(cat, subcat, 'medium', q_text, label_ans, choices, label)

        conn.commit()
        print(f"  ✓ +{inserted_tl:,} new Phase 2 questions from {label}")
        total_inserted += inserted_tl

    return total_inserted


def extract_aviation_and_naval_wwi_wwii():
    """Extract dedicated WWI and WWII chapters from Flight, Ship, and Battle at Sea."""
    total_inserted = 0

    chapter_ranges = [
        # (pdf_substr, start_page, end_page, subcategory, book_label)
        ('Flight The Complete', 68, 118, 'World War I (1914–1918)', 'DK Flight: WWI Aviation (1914–1918)'),
        ('Flight The Complete', 188, 260, 'World War II (1939–1945)', 'DK Flight: WWII Battle for the Skies (1939–1945)'),
        ('Ship - 5,000 Years', 270, 300, 'World War I (1914–1918)', 'DK Ship: WWI Naval Warfare'),
        ('Ship - 5,000 Years', 301, 340, 'World War II (1939–1945)', 'DK Ship: WWII Naval Operations'),
        ('Battle at Sea', 258, 271, 'World War I (1914–1918)', 'DK Battle at Sea: WWI Warships & U-Boats'),
        ('Battle at Sea', 278, 329, 'World War II (1939–1945)', 'DK Battle at Sea: WWII Atlantic, Mediterranean & Pacific'),
    ]

    for pdf_substr, p_start, p_end, subcat, label in chapter_ranges:
        pdf_path = find_pdf(pdf_substr)
        if not pdf_path:
            continue
        doc = fitz.open(pdf_path)
        toc = doc.get_toc()
        page_to_title = {}
        titles_pool = []
        sorted_toc = sorted([(p, clean_str(re.sub(r'\s+\d+$', '', t))) for l, t, p in toc if p_start - 5 <= p <= p_end + 5], key=lambda x: x[0])

        for idx, (pnum, title) in enumerate(sorted_toc):
            t_clean = re.sub(r'^\d+\s*', '', title).strip()
            if len(t_clean) >= 4:
                if t_clean not in titles_pool:
                    titles_pool.append(t_clean)
                next_p = sorted_toc[idx + 1][0] if idx + 1 < len(sorted_toc) else p_end + 1
                for p in range(pnum, min(next_p, pnum + 8)):
                    page_to_title[p] = t_clean

        inserted = 0
        for p_idx in range(p_start - 1, min(p_end, len(doc))):
            p_num = p_idx + 1
            txt = doc[p_idx].get_text()
            lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]
            # Also detect uppercase feature headings on the page
            upper_headings = [l.title() for l in lines[:12] if l.isupper() and 5 <= len(l) <= 45 and not l.isdigit()]
            topic = page_to_title.get(p_num) or (upper_headings[0] if upper_headings else '')
            if topic and topic not in titles_pool:
                titles_pool.append(topic)

        for p_idx in range(p_start - 1, min(p_end, len(doc))):
            p_num = p_idx + 1
            txt = doc[p_idx].get_text()
            lines = [clean_str(l) for l in txt.split('\n') if clean_str(l)]
            upper_headings = [l.title() for l in lines[:12] if l.isupper() and 5 <= len(l) <= 45 and not l.isdigit()]
            topic = page_to_title.get(p_num) or (upper_headings[0] if upper_headings else '')
            if not topic or len(titles_pool) < 4:
                continue

            sents = [clean_str(s) for s in re.split(r'(?<=[.!?])\s+', txt) if 55 <= len(clean_str(s)) <= 230]
            taken = 0
            for s in sents:
                if not s.isupper():
                    masked = re.sub(re.escape(topic), 'this military aviation or naval topic', s, flags=re.I)
                    choices = [topic] + random.sample([t for t in titles_pool if t.lower() != topic.lower()], 3)
                    random.shuffle(choices)
                    q_text = f"[{label}] Which topic, aircraft, warship, or engagement is described here: \"{masked}\"?"
                    inserted += insert_question('History & Politics', subcat, 'medium', q_text, topic, choices, label)
                    taken += 1
                    if taken >= 5:
                        break

        conn.commit()
        print(f"  ✓ +{inserted:,} questions from {label}")
        total_inserted += inserted

    return total_inserted


if __name__ == '__main__':
    added = 0
    added += extract_deep_wwi_and_wwii()
    added += extract_wwii_map_by_map_and_timelines_deep()
    added += extract_aviation_and_naval_wwi_wwii()

    cur.execute("SELECT COUNT(*) FROM questions")
    grand_total = cur.fetchone()[0]
    cur.execute("SELECT COUNT(*) FROM questions WHERE category = 'History & Politics'")
    hist_total = cur.fetchone()[0]

    print("\n============================================================")
    print(f"Phase 2 WWI & WWII Deep Dive Added: +{added:,} new questions")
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
