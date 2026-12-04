"""
Builds the Bible text files that ship with the Bible Reference plugin.

Usage:
  python build_data.py <getbible douayrheims.json> <getbible vulgate.json> \
      <grcbrent_vpl.txt> <eng-Brenton_vpl.txt> <output folder>

Sources (all public domain):
  https://api.getbible.net/v2/douayrheims.json   Douay-Rheims, Challoner revision
  https://api.getbible.net/v2/vulgate.json       Clementine Vulgate (Clementine Vulgate Project)
  https://ebible.org/Scriptures/grcbrent_vpl.zip      Brenton's Greek Septuagint
  https://ebible.org/Scriptures/eng-Brenton_vpl.zip   Brenton's English Septuagint (1851)

Output: dra.json, vulg.json, lxx.json, lxxe.json, each
  { name, license, source, versification, books: { "<book id>": [ [verse text, ...], ... ] } }
Verse n of chapter c is books[id][c-1][n-1]; "" marks a verse the edition doesn't have.
"""
import json
import re
import sys

IDS = ("Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Tob Jdt Esth Job Ps Prov "
       "Eccl Song Wis Sir Isa Jer Lam Bar Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal "
       "1Macc 2Macc Matt Mark Luke John Acts Rom 1Cor 2Cor Gal Eph Phil Col 1Thess 2Thess 1Tim 2Tim Titus "
       "Phlm Heb Jas 1Pet 2Pet 1John 2John 3John Jude Rev").split()

# Verses missing from getbible's Douay-Rheims, filled from bible-api.com 'dra' (1899 edition, public domain)
DRA_PATCH = {
    ("1Kgs", 17, 19): "And Elias said to her: Give me thy son. And he took him out of her bosom, and carried him into the upper chamber where he abode, and laid him upon his own bed.",
    ("Prov", 30, 29): "There are three things, which go well, and the fourth that walketh happily:",
    ("Bar", 6, 37): "They shall not pity the widow, nor do good to the fatherless.",
}


def clean(t):
    t = re.sub(r"\s+", " ", t or "").strip()
    return re.sub(r"\s*_$", "", t)


def chapters_from(verse_map):
    """{chapter: {verse: text}} -> [[text, ...], ...] with "" for gaps."""
    out = []
    for c in range(1, max(verse_map) + 1):
        vs = verse_map.get(c, {})
        out.append([vs.get(v, "") for v in range(1, (max(vs) if vs else 0) + 1)])
    return out


def from_getbible(path, patch):
    d = json.load(open(path, encoding="utf-8"))
    assert len(d["books"]) == len(IDS), len(d["books"])
    books = {}
    for bid, b in zip(IDS, d["books"]):
        vm = {}
        for c in b["chapters"]:
            for v in c["verses"]:
                vm.setdefault(c["chapter"], {})[v["verse"]] = clean(v["text"])
        for (pb, pc, pv), t in patch.items():
            if pb == bid and not vm.get(pc, {}).get(pv):
                vm[pc][pv] = t
        books[bid] = chapters_from(vm)
    return books


# Brenton (eBible.org) book codes -> plugin ids. EZR is 2 Esdras (Ezra 1-10 + Nehemiah as 11-23),
# EPJ is Baruch 6, SUS and BEL are Daniel 13 and 14. 1 Esdras, the Prayer of Manasseh and 3-4 Maccabees
# are left out: they are not in the Catholic canon.
LXX_BOOKS = {
    "GEN": "Gen", "EXO": "Exod", "LEV": "Lev", "NUM": "Num", "DEU": "Deut", "JOS": "Josh", "JDG": "Judg",
    "RUT": "Ruth", "1SA": "1Sam", "2SA": "2Sam", "1KI": "1Kgs", "2KI": "2Kgs", "1CH": "1Chr", "2CH": "2Chr",
    "JOB": "Job", "PSA": "Ps", "PRO": "Prov", "ECC": "Eccl", "SOL": "Song", "ISA": "Isa", "JER": "Jer",
    "LAM": "Lam", "EZE": "Ezek", "HOS": "Hos", "JOE": "Joel", "AMO": "Amos", "OBA": "Obad", "JON": "Jonah",
    "MIC": "Mic", "NAH": "Nah", "HAB": "Hab", "ZEP": "Zeph", "HAG": "Hag", "ZEC": "Zech", "MAL": "Mal",
    "TOB": "Tob", "JDT": "Jdt", "ESG": "Esth", "WIS": "Wis", "SIR": "Sir", "BAR": "Bar", "1MA": "1Macc",
    "2MA": "2Macc", "DNG": "Dan",
}


def from_vpl(path):
    books = {}
    order = []
    for line in open(path, encoding="utf-8-sig"):
        m = re.match(r"^(\w{3}) (\d+):(\d+)([a-z]*) ?(.*)$", line.rstrip("\n"))
        if not m:
            raise ValueError("Unexpected line: " + line[:80])
        code, c, v, sub, text = m.group(1), int(m.group(2)), int(m.group(3)), m.group(4), clean(m.group(5))
        if code == "SIR" and c == 1 and v == 1:
            # 1:1 and 1:1a-g are the translator's prologue; 1:1h is the book's first verse.
            if sub != "h":
                continue
            sub = ""
        bid, ch = None, c
        if code in LXX_BOOKS:
            bid = LXX_BOOKS[code]
        elif code == "EZR":
            bid, ch = ("Ezra", c) if c <= 10 else ("Neh", c - 10)
        elif code == "EPJ":
            bid, ch = "Bar", 6
        elif code == "SUS":
            bid, ch = "Dan", 13
        elif code == "BEL":
            bid, ch = "Dan", 14
        if not bid:
            continue
        if bid not in books:
            books[bid] = {}
            order.append(bid)
        vs = books[bid].setdefault(ch, {})
        # Lettered verses (Esther 1:1a, 3 Kingdoms 12:24a...) are additions that follow verse v:
        # they are kept as part of verse v.
        vs[v] = (vs[v] + " " + text).strip() if v in vs and sub else (text if not sub else text)
    return {bid: chapters_from(books[bid]) for bid in IDS if bid in books}


def write(folder, name, meta, books):
    meta = dict(meta)
    meta["books"] = books
    with open(f"{folder}/{name}", "w", encoding="utf-8") as f:
        json.dump(meta, f, ensure_ascii=False, separators=(",", ":"))
    print(name, sum(len(c) for b in books.values() for c in b), "verses")


def main():
    dra, vulg, grc, eng, out = sys.argv[1:6]
    write(out, "dra.json", {"name": "Douay-Rheims Bible, Challoner Revision", "license": "Public Domain",
          "source": "getbible.net douayrheims v2.0 (from sacredbible.org); 3 missing verses from bible-api.com dra",
          "versification": "Vulgate"}, from_getbible(dra, DRA_PATCH))
    write(out, "vulg.json", {"name": "Clementine Vulgate", "license": "Public Domain",
          "source": "getbible.net vulgate v2.0.1 (Clementine Vulgate Project)", "versification": "Vulgate"},
          from_getbible(vulg, {}))
    write(out, "lxx.json", {"name": "Septuagint (Greek), Brenton's edition", "license": "Public Domain",
          "source": "eBible.org grcbrent", "versification": "Septuagint"}, from_vpl(grc))
    write(out, "lxxe.json", {"name": "Septuagint in English, Brenton 1851", "license": "Public Domain",
          "source": "eBible.org eng-Brenton", "versification": "Septuagint"}, from_vpl(eng))


if __name__ == "__main__":
    main()
