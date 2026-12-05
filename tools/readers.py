"""
Readers for the source formats used by build_data.py. Standard library only.

Every reader returns a "text": { book id: { chapter: { verse: text } } } with the plugin's book ids,
in the source's own numbering. Word readers return { book id: { chapter: { verse: [[surface, strong,
morph, gloss?], ...] } } }.
"""
import csv
import glob
import json
import os
import re
import xml.etree.ElementTree as ET
import zipfile

# The plugin's book ids, in Bible order. Books 1Esd..Bel are outside the Catholic canon or are
# the Greek parts of Daniel printed as books of their own (as in the KJV Apocrypha).
OT = ("Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps Prov Eccl Song "
      "Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal").split()
DC = "Tob Jdt Wis Sir Bar 1Macc 2Macc".split()
EXTRA = "1Esd 2Esd PrMan 3Macc 4Macc PrAz Sus Bel".split()
NT = ("Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus Phlm Heb Jas "
      "1Pet 2Pet 1John 2John 3John Jude Rev").split()
ORDER = ("Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Tob Jdt Esth 1Macc 2Macc "
         "Job Ps Prov Eccl Song Wis Sir Isa Jer Lam Bar Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag "
         "Zech Mal 1Esd 2Esd PrMan 3Macc 4Macc PrAz Sus Bel").split() + NT

# eBible.org VPL book codes -> plugin ids
VPL_BOOKS = {
    "GEN": "Gen", "EXO": "Exod", "LEV": "Lev", "NUM": "Num", "DEU": "Deut", "JOS": "Josh", "JDG": "Judg",
    "RUT": "Ruth", "1SA": "1Sam", "2SA": "2Sam", "1KI": "1Kgs", "2KI": "2Kgs", "1CH": "1Chr", "2CH": "2Chr",
    "EZR": "Ezra", "NEH": "Neh", "EST": "Esth", "ESG": "Esth", "JOB": "Job", "PSA": "Ps", "PRO": "Prov",
    "ECC": "Eccl", "SOL": "Song", "ISA": "Isa", "JER": "Jer", "LAM": "Lam", "EZE": "Ezek", "DAN": "Dan",
    "DNG": "Dan", "HOS": "Hos", "JOE": "Joel", "AMO": "Amos", "OBA": "Obad", "JON": "Jonah", "MIC": "Mic",
    "NAH": "Nah", "HAB": "Hab", "ZEP": "Zeph", "HAG": "Hag", "ZEC": "Zech", "MAL": "Mal",
    "TOB": "Tob", "JDT": "Jdt", "WIS": "Wis", "SIR": "Sir", "BAR": "Bar", "1MA": "1Macc", "2MA": "2Macc",
    "1ES": "1Esd", "4ES": "2Esd", "PRM": "PrMan", "3MA": "3Macc", "4MA": "4Macc", "PRA": "PrAz",
    "SUS": "Sus", "BEL": "Bel", "EPJ": "Bar",
    "MAT": "Matt", "MAR": "Mark", "LUK": "Luke", "JOH": "John", "ACT": "Acts", "ROM": "Rom", "1CO": "1Cor",
    "2CO": "2Cor", "GAL": "Gal", "EPH": "Eph", "PHI": "Phil", "COL": "Col", "1TH": "1Thess",
    "2TH": "2Thess", "1TI": "1Tim", "2TI": "2Tim", "TIT": "Titus", "PHM": "Phlm", "HEB": "Heb",
    "JAM": "Jas", "1PE": "1Pet", "2PE": "2Pet", "1JO": "1John", "2JO": "2John", "3JO": "3John",
    "JUD": "Jude", "REV": "Rev",
}


def clean(t):
    t = t or ""
    t = re.sub(r"\s*‘[^’]{0,20}/[^’]{0,20}’", "", t)  # SBLGNT end-of-paragraph/book tags
    t = re.sub(r"[⸀-⸅¶*_]", "", t)  # SBLGNT apparatus signs, pilcrows, footnote stars
    t = t.replace("||", " ").replace("[", "").replace("]", "")  # KJV-style italics brackets
    t = re.sub(r"\(\d+-\d+\)\s*", "", t)  # JPS Hebrew verse numbers
    t = re.sub(r"\s+", " ", t).strip()
    t = re.sub(r"\s+([,.;:!?’”])", r"\1", t)
    return re.sub(r"\s*_$", "", t)


def read_vpl(path, structure="plain"):
    """eBible.org VPL text ("GEN 1:1 In the beginning..."), from the zip or the extracted .txt.

    structure: "plain" keeps the codes as they are; "brenton" applies the Septuagint book structure
    (EZR = Ezra 1-10 + Nehemiah 11-23, EPJ = Baruch 6, SUS/BEL = Daniel 13/14);
    "catholic" puts SUS/BEL/PRA into Daniel as in Catholic Bibles (used for nothing yet).
    """
    if path.endswith(".zip"):
        with zipfile.ZipFile(path) as z:
            name = next(n for n in z.namelist() if n.endswith("_vpl.txt"))
            lines = z.read(name).decode("utf-8-sig").splitlines()
    else:
        lines = open(path, encoding="utf-8-sig").read().splitlines()
    books, unknown = {}, set()
    has_neh = any(l.startswith("NEH ") for l in lines)
    for line in lines:
        m = re.match(r"^(\w{3}) (\d+):(\d+)([a-z]*) ?(.*)$", line)
        if not m:
            if line.strip():
                raise ValueError("Unexpected line: " + line[:80])
            continue
        code, c, v, sub, text = m.group(1), int(m.group(2)), int(m.group(3)), m.group(4), clean(m.group(5))
        if code == "SIR" and c == 1 and v == 1 and structure == "brenton":
            # Brenton: 1:1 and 1:1a-g are the translator's prologue; 1:1h is the book's first verse.
            if sub != "h":
                continue
            sub = ""
        bid = VPL_BOOKS.get(code)
        if not bid:
            unknown.add(code)
            continue
        ch = c
        if code == "EZR" and not has_neh and c > 10:
            bid, ch = "Neh", c - 10
        elif code == "EPJ":
            ch = 6
        elif code in ("SUS", "BEL") and structure == "brenton":
            bid, ch = "Dan", 13 if code == "SUS" else 14
        vs = books.setdefault(bid, {}).setdefault(ch, {})
        if not text:
            continue
        # Lettered verses (Esther 1:1a, 3 Kingdoms 12:24a...) are additions that follow verse v:
        # they are kept as part of verse v.
        vs[v] = (vs[v] + " " + text) if v in vs else text
    return books, unknown


def read_getbible(path, ids):
    """getbible.net v2 JSON (books in order)."""
    d = json.load(open(path, encoding="utf-8"))
    assert len(d["books"]) == len(ids), len(d["books"])
    books = {}
    for bid, b in zip(ids, d["books"]):
        for c in b["chapters"]:
            for v in c["verses"]:
                t = clean(v["text"])
                if t:
                    books.setdefault(bid, {}).setdefault(c["chapter"], {})[v["verse"]] = t
    return books


# --- Hebrew: Open Scriptures Hebrew Bible (morphhb) ---------------------------------------------

OSIS_IDS = {
    "Gen": "Gen", "Exod": "Exod", "Lev": "Lev", "Num": "Num", "Deut": "Deut", "Josh": "Josh", "Judg": "Judg",
    "Ruth": "Ruth", "1Sam": "1Sam", "2Sam": "2Sam", "1Kgs": "1Kgs", "2Kgs": "2Kgs", "1Chr": "1Chr",
    "2Chr": "2Chr", "Ezra": "Ezra", "Neh": "Neh", "Esth": "Esth", "Job": "Job", "Ps": "Ps", "Prov": "Prov",
    "Eccl": "Eccl", "Song": "Song", "Isa": "Isa", "Jer": "Jer", "Lam": "Lam", "Ezek": "Ezek", "Dan": "Dan",
    "Hos": "Hos", "Joel": "Joel", "Amos": "Amos", "Obad": "Obad", "Jonah": "Jonah", "Mic": "Mic", "Nah": "Nah",
    "Hab": "Hab", "Zeph": "Zeph", "Hag": "Hag", "Zech": "Zech", "Mal": "Mal",
}
NS = "{http://www.bibletechnologies.net/2003/OSIS/namespace}"


def read_oshb(folder):
    """morphhb wlc/*.xml -> (text, words). Text keeps vowels and accents; maqaf joins words without a
    space; paragraph marks (pe, samekh) are dropped. Words are [surface, strong, morph]."""
    text, words = {}, {}
    for osis in OSIS_IDS:
        root = ET.parse(os.path.join(folder, osis + ".xml")).getroot()
        for verse in root.iter(NS + "verse"):
            b, c, v = verse.get("osisID").split(".")
            c, v = int(c), int(v)
            out, ws = "", []
            for el in verse:
                tag = el.tag.replace(NS, "")
                if tag == "w":
                    surface = "".join(el.itertext()).replace("/", "")
                    out += surface
                    ws.append([surface, el.get("lemma", ""), el.get("morph", "")])
                    out += " "
                elif tag == "seg":
                    kind = el.get("type", "")
                    if kind == "x-maqqef":
                        out = out.rstrip(" ") + "־"
                    elif kind == "x-sof-pasuq":
                        out = out.rstrip(" ") + "׃ "
                    elif kind in ("x-paseq",):
                        out += "׀ "
                    # x-pe / x-samekh / x-reversednun: paragraph marks, dropped
                # <note> (qere readings, variants) is skipped: the verse keeps the written text
            text.setdefault(OSIS_IDS[b], {}).setdefault(c, {})[v] = re.sub(r"\s+", " ", out).strip()
            words.setdefault(OSIS_IDS[b], {}).setdefault(c, {})[v] = ws
    return text, words


def read_versemap(path):
    """morphhb wlc/VerseMap.xml -> { (book, c, v) in WLC: [(book, c, v) in KJV, ...] } (differences only)."""
    out = {}
    for el in ET.parse(path).getroot().iter():
        if el.tag.endswith("verse") and el.get("wlc"):
            wb, wc, wv = el.get("wlc").split("!")[0].split(".")
            kb, kc, kv = el.get("kjv").split("!")[0].split(".")
            lst = out.setdefault((OSIS_IDS[wb], int(wc), int(wv)), [])
            if (OSIS_IDS[kb], int(kc), int(kv)) not in lst:
                lst.append((OSIS_IDS[kb], int(kc), int(kv)))
    return out


# --- Greek New Testament ------------------------------------------------------------------------

BYZ_FILES = {"MAT": "Matt", "MAR": "Mark", "LUK": "Luke", "JOH": "John", "ACT": "Acts", "ROM": "Rom",
             "1CO": "1Cor", "2CO": "2Cor", "GAL": "Gal", "EPH": "Eph", "PHP": "Phil", "COL": "Col",
             "1TH": "1Thess", "2TH": "2Thess", "1TI": "1Tim", "2TI": "2Tim", "TIT": "Titus", "PHM": "Phlm",
             "HEB": "Heb", "JAM": "Jas", "1PE": "1Pet", "2PE": "2Pet", "1JO": "1John", "2JO": "2John",
             "3JO": "3John", "JUD": "Jude", "REV": "Rev"}


def read_byz(folder):
    """byzantine-majority-text editions/rp2018-2023: accented text + Strong's and Robinson parsing."""
    text, words = {}, {}
    for code, bid in BYZ_FILES.items():
        for row in csv.DictReader(open(f"{folder}/csv/accented/no-variants/{code}.csv", encoding="utf-8")):
            text.setdefault(bid, {}).setdefault(int(row["chapter"]), {})[int(row["verse"])] = clean(row["text"])
        for row in csv.DictReader(open(f"{folder}/csv/strongs/with-parsing/{code}.csv", encoding="utf-8")):
            toks = re.findall(r"(\S+) ((?:\d+ )+)\{([^}]+)\}", row["text"])
            ws = [[w, s.split()[0], m] for w, s, m in toks]
            words.setdefault(bid, {}).setdefault(int(row["chapter"]), {})[int(row["verse"])] = ws
    return text, words


# Robinson's betacode (as in the byztxt files) -> Greek letters, without accents
BETA = dict(zip("abgdezhqiklmnxoprstufcyw", "αβγδεζηθικλμνξοπρστυφχψω"))
BETA["v"] = "ς"


def beta_to_greek(w):
    out = "".join(BETA.get(ch, ch) for ch in w.lower())
    return out[:-1] + "ς" if out.endswith("σ") else out


def read_wh(folder):
    """greektext-westcott-hort parsed/*.UWH: unaccented betacode with Strong's and parsing.
    Variant readings "| a | b |" keep the first (the text) reading."""
    names = {"MT": "Matt", "MR": "Mark", "LU": "Luke", "JOH": "John", "AC": "Acts", "RO": "Rom", "1CO": "1Cor",
             "2CO": "2Cor", "GA": "Gal", "EPH": "Eph", "PHP": "Phil", "COL": "Col", "1TH": "1Thess",
             "2TH": "2Thess", "1TI": "1Tim", "2TI": "2Tim", "TIT": "Titus", "PHM": "Phlm", "HEB": "Heb",
             "JAS": "Jas", "1PE": "1Pet", "2PE": "2Pet", "1JO": "1John", "2JO": "2John", "3JO": "3John",
             "JUDE": "Jude", "RE": "Rev"}
    text, words = {}, {}
    for path in sorted(glob.glob(os.path.join(folder, "*.UWH"))):
        code = os.path.basename(path).split(".")[0].upper()
        bid = names.get(code)
        if not bid:
            raise ValueError("Unknown WH book " + code)
        raw = open(path, encoding="latin-1").read()
        # verses start a line ("8:36 wv ..."); an omitted verse is a bare "8:37" line
        for m in re.finditer(r"^(\d+):(\d+)[ \t]*(.*?)(?=^\d+:\d+|\Z)", raw, re.S | re.M):
            c, v, body = int(m.group(1)), int(m.group(2)), m.group(3)
            # keep the first reading of "| reading | alternative |"
            body = re.sub(r"\|([^|]*)\|([^|]*)\|", r"\1", body)
            toks = re.findall(r"([a-z]+)\s+((?:\d+\s+)+)\{([^}]+)\}", body)
            ws = [[beta_to_greek(w), s.split()[0], mo] for w, s, mo in toks]
            if not ws:
                continue
            words.setdefault(bid, {}).setdefault(c, {})[v] = ws
            text.setdefault(bid, {}).setdefault(c, {})[v] = " ".join(w[0] for w in ws)
    return text, words


NA_BOOKS = {"Matt": "Matt", "Mark": "Mark", "Luke": "Luke", "John": "John", "Acts": "Acts", "Rom": "Rom",
            "1Cor": "1Cor", "2Cor": "2Cor", "Gal": "Gal", "Eph": "Eph", "Phil": "Phil", "Col": "Col",
            "1Thess": "1Thess", "2Thess": "2Thess", "1Tim": "1Tim", "2Tim": "2Tim", "Titus": "Titus",
            "Phlm": "Phlm", "Heb": "Heb", "Jas": "Jas", "1Pet": "1Pet", "2Pet": "2Pet", "1John": "1John",
            "2John": "2John", "3John": "3John", "Jude": "Jude", "Rev": "Rev"}


def read_na1904(csv_path, gloss_path=None):
    """Nestle1904 morph/Nestle1904.csv (tab-separated) and optional Berean interlinear glosses."""
    glosses = {}
    if gloss_path:
        for w in ET.parse(gloss_path).getroot().iter("w"):
            g = w.find("gloss")
            glosses[w.get("osisId")] = (g.text or "").strip() if g is not None else ""
    text, words = {}, {}
    counter = {}
    with open(csv_path, encoding="utf-8-sig") as f:
        for row in csv.reader(f, delimiter="\t"):
            if not row or row[0] == "BCV":
                continue
            ref, surface, morph, strong = row[0], row[1], row[2], row[4]
            m = re.match(r"^(\S+) (\d+):(\d+)$", ref)
            bid, c, v = NA_BOOKS[m.group(1)], int(m.group(2)), int(m.group(3))
            key = (bid, c, v)
            counter[key] = counter.get(key, 0) + 1
            g = glosses.get(f"{m.group(1)}.{c}.{v}!{counter[key]}", "")
            bare = re.sub(r"[.,;·:—“”‘’()\[\]]", "", surface)
            words.setdefault(bid, {}).setdefault(c, {}).setdefault(v, []).append([bare, strong, morph, g])
            vs = text.setdefault(bid, {}).setdefault(c, {})
            vs[v] = (vs[v] + " " + surface) if v in vs else surface
    return text, words


def read_lexicon(tbesg, tbesh, max_def=220):
    """STEPBible TBESG/TBESH -> { "G3056": [lemma, transliteration, gloss, short definition] }."""
    lex = {}
    for path in (tbesg, tbesh):
        for line in open(path, encoding="utf-8"):
            cols = line.rstrip("\n").split("\t")
            if len(cols) < 8 or not re.match(r"^[GH]\d{4}$", cols[0]):
                continue
            key = cols[0][0] + str(int(cols[0][1:]))
            if key in lex:
                continue
            d = re.sub(r"<[^>]+>", " ", cols[7])
            d = re.sub(r"\s+", " ", d.replace("__", "")).strip()
            if len(d) > max_def:
                d = d[:max_def].rsplit(" ", 1)[0] + "…"
            lex[key] = [cols[3].split(",")[0].strip(), cols[4].strip(), cols[6].strip(), d]
    return lex
