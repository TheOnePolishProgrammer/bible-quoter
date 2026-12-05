"""
Builds the Bible files that the Bible Reference plugin downloads. Standard library only (Python 3.9+).

  python build_data.py fetch   --cache CACHE            download every source into CACHE
  python build_data.py build   --cache CACHE --out OUT [CODE ...]
                                                         build OUT/<code>.json (+ .json.gz), word data, lexicon
  python build_data.py catalog --out OUT --main ../main.js
                                                         write the catalog (sizes, hashes) into main.js
  python build_data.py verify-release --out OUT --tag TAG
                                                         download the release assets and compare hashes

Sources and licenses: see sources.py and THIRD_PARTY.md. Verse numbering: see v11n.py.

Each Bible file:
  { format: 2, code, name, rev, lang, script, dir, license, attribution, source, numbering,
    books: { "<book id>": [ [verse text, ...], ... ] },       verse v of chapter c = books[id][c-1][v-1]; "" = none
    maps:  { eng|heb|vul: { "<book id>": { "<chapter>": [[hs, len, vc, vs, book?], ...] } } } }
maps[n] lists the chapters where a verse typed in numbering n is not found under its own number:
typed verse v is in every run with hs <= v < hs+len, at verse vs+(v-hs) of chapter vc (of book, if given).
"""
import argparse
import gzip
import hashlib
import json
import os
import re
import subprocess
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import readers as R  # noqa: E402
import v11n as V  # noqa: E402
from sources import SOURCES, LEXICON, EBIBLE  # noqa: E402

REV = 1
DATA_TAG = "bibles-1"

GETBIBLE_IDS = ("Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Tob Jdt Esth Job Ps "
                "Prov Eccl Song Wis Sir Isa Jer Lam Bar Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech "
                "Mal 1Macc 2Macc").split() + R.NT

# Verses missing from getbible's Douay-Rheims, filled from bible-api.com 'dra' (1899 edition, public domain)
DRA_PATCH = {
    ("1Kgs", 17, 19): "And Elias said to her: Give me thy son. And he took him out of her bosom, and carried him into the upper chamber where he abode, and laid him upon his own bed.",
    ("Prov", 30, 29): "There are three things, which go well, and the fourth that walketh happily:",
    ("Bar", 6, 37): "They shall not pity the widow, nor do good to the fatherless.",
}

GITHUB = {
    "morphhb": "https://github.com/openscriptures/morphhb.git",
    "byzantine-majority-text": "https://github.com/byztxt/byzantine-majority-text.git",
    "greektext-westcott-hort": "https://github.com/byztxt/greektext-westcott-hort.git",
    "Nestle1904": "https://github.com/biblicalhumanities/Nestle1904.git",
    "STEPBible-Data": "https://github.com/STEPBible/STEPBible-Data.git",
}


# ------------------------------------------------------------------------------------------------
def fetch(cache):
    import urllib.request
    os.makedirs(f"{cache}/ebible", exist_ok=True)
    os.makedirs(f"{cache}/getbible", exist_ok=True)
    os.makedirs(f"{cache}/gh", exist_ok=True)
    for s in SOURCES:
        if s.get("ebible"):
            dest = f"{cache}/ebible/{s['ebible']}_vpl.zip"
            if not os.path.exists(dest):
                print("download", s["ebible"])
                urllib.request.urlretrieve(EBIBLE.format(id=s["ebible"]), dest)
        if s.get("fetch"):
            dest = f"{cache}/getbible/{s['fetch'].rsplit('/', 1)[1]}"
            if not os.path.exists(dest):
                print("download", s["fetch"])
                urllib.request.urlretrieve(s["fetch"], dest)
    for name, url in GITHUB.items():
        if not os.path.exists(f"{cache}/gh/{name}"):
            print("clone", url)
            subprocess.run(["git", "clone", "-q", "--depth", "1", url, f"{cache}/gh/{name}"], check=True)


# ------------------------------------------------------------------------------------------------
class Context:
    """Reference texts and maps shared by all builds."""

    def __init__(self, cache):
        self.cache = cache
        self.kjv, _ = R.read_vpl(f"{cache}/ebible/eng-kjv_vpl.zip")
        self.tr, _ = R.read_vpl(f"{cache}/ebible/grctr_vpl.zip")
        self.wlc, self.wlc_words = R.read_oshb(f"{cache}/gh/morphhb/wlc")
        vm = R.read_versemap(f"{cache}/gh/morphhb/wlc/VerseMap.xml")
        self.h2k, self.k2h, missing = V.heb_kjv_maps(vm, self.wlc, self.kjv)
        if missing:
            raise SystemExit(f"Hebrew/KJV map misses {len(missing)} KJV verses: {missing[:10]}")
        # P inventory: Hebrew numbering for the 39 books, KJV numbering for the rest
        self.p_inv = set(V.inventory(self.wlc))
        for a in V.inventory(self.kjv):
            if a[0] not in V.OT or (a[0] == "Esth" and a[1] * 100 + a[2] > 1003):
                self.p_inv.add(a)
        self.cache_maps = {}

    def eng_to_p(self, a):
        if a[0] in V.OT and not (a[0] == "Esth" and a[1] * 100 + a[2] > 1003):
            return self.k2h.get(a, [])
        return [a]

    def catholic_daniel_ref(self):
        k = self.kjv
        seq = [x for x in V.flat(k, ["Dan"]) if x[0][1] < 3 or x[0][1] == 3 and x[0][2] <= 23]
        seq += V.flat(k, ["PrAz"])
        seq += [x for x in V.flat(k, ["Dan"]) if x[0][1] > 3 or x[0][1] == 3 and x[0][2] > 23]
        seq += V.flat(k, ["Sus"]) + V.flat(k, ["Bel"])
        return seq


def read_source(ctx, s):
    c = ctx.cache
    r = s["reader"]
    words = None
    if r == "vpl":
        path = f"{c}/ebible/{s['ebible']}_vpl.zip"
        text, unknown = R.read_vpl(path, s.get("structure", "plain"))
        if unknown:
            print(f"  {s['code']}: skipped book codes {sorted(unknown)}")
    elif r == "getbible":
        text = R.read_getbible(f"{c}/getbible/{s['fetch'].rsplit('/', 1)[1]}", GETBIBLE_IDS)
        if s["code"] == "DRA":
            for (b, ch, v), t in DRA_PATCH.items():
                text[b].setdefault(ch, {}).setdefault(v, t)
    elif r == "oshb":
        text, words = ctx.wlc, ctx.wlc_words
    elif r == "byz":
        text, words = R.read_byz(f"{c}/gh/byzantine-majority-text/editions/rp2018-2023")
        for b in words:  # put the accented forms on the word data when the words line up
            for ch in words[b]:
                for v, ws in words[b][ch].items():
                    acc = [re.sub(r"[.,;·:—“”‘’()\[\]⸀-⸅]", "", w) for w in text[b][ch].get(v, "").split()]
                    acc = [w for w in acc if w]
                    if len(acc) == len(ws):
                        for w, a in zip(ws, acc):
                            w[0] = a
    elif r == "wh":
        text, words = R.read_wh(f"{c}/gh/greektext-westcott-hort/parsed")
        words = None  # WH word data isn't offered (NA1904 and BYZ cover the New Testament)
    elif r == "na1904":
        text, words = R.read_na1904(f"{c}/gh/Nestle1904/morph/Nestle1904.csv",
                                    f"{c}/gh/Nestle1904/glosses/berean-interlinear-glosses.xml")
        for b in words:
            for ch in words[b]:
                for ws in words[b][ch].values():
                    for w in ws:
                        w[1] = w[1].split("&")[0]
    else:
        raise ValueError(r)
    for b in s.get("skip_books", []):
        text.pop(b, None)
    return text, words


def native_to_p(ctx, s, text):
    """{ native addr: [P addrs] } and a report."""
    num = s["numbering"]
    report = []
    to_eng = {}
    to_p = {}
    books = [b for b in R.ORDER if b in text]
    if num == "hebrew":
        for a in V.inventory(text):
            to_p[a] = [a]
        return to_p, report
    if num == "greeknt":
        m, rep = V.align_to_reference(text, ctx.tr, V.tokens_grc, books)
        report += rep
        return {a: list(t) for a, t in m.items()}, report
    special = set()
    if num in ("vulgate", "lxx"):
        # Psalms: Greek/Latin numbers -> Hebrew, by rule (verse numbers already follow the Hebrew)
        special.add("Ps")
        for c, vs in text.get("Ps", {}).items():
            for v in vs:
                hc, hv = V.psalm_vul_to_heb(c, v, None)
                to_p[("Ps", c, v)] = [("Ps", hc, hv)]
    if num == "lxx" and "Jer" in text:
        special.add("Jer")
        heb_counts = {c: max(vs) for c, vs in ctx.wlc["Jer"].items()}
        for h in sorted(heb_counts):
            for hs, vc, vs, n in V.jer_heb_to_lxx_pieces(h, None, heb_counts):
                for i in range(n):
                    a = ("Jer", vc, vs + i)
                    if vc in text["Jer"] and vs + i in text["Jer"][vc]:
                        to_p.setdefault(a, []).append(("Jer", h, hs + i))
        for a in V.inventory(text, {"Jer"}):
            to_p.setdefault(a, [])
    dan = text.get("Dan", {})
    if dan and (max(dan) > 12 or len(dan.get(3, {})) > 40):
        special.add("Dan")
        m = V.align(V.flat(text, ["Dan"]), ctx.catholic_daniel_ref(), V.tokens_en if s["lang"] == "en" else V.tokens_grc)
        to_eng.update(m)
        report.append(f"Dan: Catholic Daniel aligned ({sum(1 for a, t in m.items() if t != [a])} renumbered)")
    rest = [b for b in books if b not in special]
    if s["lang"] == "en":
        m, rep = V.align_to_reference(text, ctx.kjv, V.tokens_en, rest)
        report += rep
        to_eng.update(m)
    else:
        for a in V.inventory(text, set(rest)):
            to_eng[a] = [a]
    for a, es in to_eng.items():
        ps = []
        for e in es:
            for p in ctx.eng_to_p(e):
                if p not in ps:
                    ps.append(p)
        to_p[a] = ps
    return to_p, report


def typed_schemes(ctx, dra_to_p):
    """{ scheme: (typed addr -> [P addrs], typed inventory) }"""
    # eng: the KJV's numbering (and Daniel 13/14 for Susanna and Bel)
    eng = {}
    for a in V.inventory(ctx.kjv):
        eng[a] = ctx.eng_to_p(a)
    for book, ch in (("Sus", 13), ("Bel", 14)):
        for c, vs in ctx.kjv.get(book, {}).items():
            for v in vs:
                eng[("Dan", ch, v)] = [(book, c, v)]
    # heb: Hebrew numbering (NABRE); Daniel numbered as in the Vulgate; NT as in the NABRE
    heb = {}
    for a in V.inventory(ctx.wlc):
        if a[0] != "Dan":
            heb[a] = [a]
    for a in V.inventory(ctx.kjv):
        if a[0] not in V.OT:
            heb[a] = [a]
        elif a[0] == "Esth" and a[1] * 100 + a[2] > 1003:
            heb[a] = [a]
    for a, ps in dra_to_p.items():
        if a[0] == "Dan":
            heb[a] = list(ps)
    heb[("3John", 1, 15)] = [("3John", 1, 14)]
    heb[("2Cor", 13, 12)] = [("2Cor", 13, 12), ("2Cor", 13, 13)]
    heb[("2Cor", 13, 13)] = [("2Cor", 13, 14)]
    heb.pop(("2Cor", 13, 14), None)
    heb[("Rev", 12, 18)] = [("Rev", 13, 1)]
    # vul: Douay-Rheims numbering
    vul = {a: list(ps) for a, ps in dra_to_p.items()}
    out = {}
    for name, m in (("eng", eng), ("heb", heb), ("vul", vul)):
        inv = sorted(m, key=V.addr_key)
        out[name] = (m, inv)
    return out


def chapters_list(text):
    out = {}
    for b in R.ORDER:
        if b not in text:
            continue
        chs = text[b]
        arr = []
        for c in range(1, max(chs) + 1):
            vs = chs.get(c, {})
            arr.append([vs.get(v, "") for v in range(1, (max(vs) if vs else 0) + 1)])
        out[b] = arr
    return out


def write_json(out, name, obj):
    raw = json.dumps(obj, ensure_ascii=False, separators=(",", ":")).encode("utf-8")
    with open(f"{out}/{name}", "wb") as f:
        f.write(raw)
    gz = gzip.compress(raw, 9, mtime=0)
    with open(f"{out}/{name}.gz", "wb") as f:
        f.write(gz)
    return {"raw": len(raw), "gz": len(gz), "sha": hashlib.sha256(gz).hexdigest(),
            "shaRaw": hashlib.sha256(raw).hexdigest()}


def build(cache, out, codes):
    os.makedirs(out, exist_ok=True)
    ctx = Context(cache)
    print("reference texts loaded")
    by_code = {s["code"]: s for s in SOURCES}
    # the Douay-Rheims map is needed for the typed numberings
    dra_src = by_code["DRA"]
    dra_text, _ = read_source(ctx, dra_src)
    dra_to_p, rep = native_to_p(ctx, dra_src, dra_text)
    schemes = typed_schemes(ctx, dra_to_p)
    maps_cache = {"DRA": (dra_to_p, rep)}
    stats = {}
    for s in SOURCES:
        if codes and s["code"] not in codes:
            continue
        text, words = (dra_text, None) if s["code"] == "DRA" else read_source(ctx, s)
        if s.get("same_as"):
            other = by_code[s["same_as"]]
            if other["code"] not in maps_cache:
                ot, _ = read_source(ctx, other)
                maps_cache[other["code"]] = native_to_p(ctx, other, ot) + (ot,)
            to_p = maps_cache[other["code"]][0]
            inv_a = set(V.inventory(text))
            inv_b = set(to_p)
            if inv_a != inv_b:
                diff = sorted(inv_a ^ inv_b, key=V.addr_key)
                print(f"  {s['code']}: {len(diff)} verses differ from {other['code']}: {diff[:8]}; those keep their own numbers")
                to_p = {a: to_p.get(a, [a]) for a in inv_a}
            rep = [f"verse map of {other['code']}"]
        elif s["code"] in maps_cache:
            to_p, rep = maps_cache[s["code"]][:2]
        else:
            to_p, rep = native_to_p(ctx, s, text)
        native_inv = V.inventory(text)
        native_set = {}
        for a in native_inv:
            native_set.setdefault((a[0], a[1]), []).append(a)
        maps = {}
        unreachable = {}
        for name, (typed_to_p, typed_inv) in schemes.items():
            books_here = {a[0] for a in native_inv}
            if name == "vul" and s["numbering"] == "vulgate":
                # the Bible's own numbering: every verse is where it is typed
                t2n = {a: [a] for a in native_inv}
            else:
                t2n = V.compose(to_p, typed_to_p, typed_inv, native_inv)
            maps[name] = V.build_maps(t2n, native_set)
            unreachable[name] = sum(1 for a in typed_inv if a[0] in books_here and not t2n.get(a))
        obj = {
            "format": 2, "code": s["code"], "name": s["name"], "rev": REV, "lang": s["lang"],
            "script": s.get("script"), "dir": s.get("dir", "ltr"), "license": s["license"],
            "attribution": s.get("attribution", ""), "source": s["source"], "numbering": s["numbering"],
            "books": chapters_list(text), "maps": maps,
        }
        fname = s["code"].lower() + ".json"
        info = write_json(out, fname, obj)
        nverses = len(native_inv)
        print(f"{s['code']}: {nverses} verses, {len(obj['books'])} books, {info['gz'] / 1e6:.2f} MB gz; "
              f"typed verses not found: eng {unreachable['eng']}, heb {unreachable['heb']}, vul {unreachable['vul']}")
        for line in rep:
            print("   ", line)
        stats[s["code"]] = dict(info, file=fname)
        if words and s.get("words"):
            wobj = {"format": 2, "code": "WORDS-" + s["code"], "text": s["code"], "rev": REV,
                    "license": s["license"], "attribution": s.get("attribution", ""),
                    "books": chapters_list({b: {c: {v: ws for v, ws in vs.items()} for c, vs in chs.items()}
                                            for b, chs in words.items()})}
            # chapters_list fills gaps with "" -> use [] for word lists
            for b in wobj["books"]:
                wobj["books"][b] = [[w if w != "" else [] for w in ch] for ch in wobj["books"][b]]
            winfo = write_json(out, s["words"], wobj)
            stats["WORDS-" + s["code"]] = dict(winfo, file=s["words"])
            print(f"  word data {s['words']}: {winfo['gz'] / 1e6:.2f} MB gz")
    if not codes or "LEXICON" in codes:
        lex = R.read_lexicon(*[f"{cache}/gh/STEPBible-Data/Lexicons/{n}" for n in (
            "TBESG - Translators Brief lexicon of Extended Strongs for Greek - STEPBible.org CC BY.txt",
            "TBESH - Translators Brief lexicon of Extended Strongs for Hebrew - STEPBible.org CC BY.txt")])
        info = write_json(out, LEXICON["file"], {"format": 2, "code": "LEXICON", "rev": REV,
                                                 "license": LEXICON["license"],
                                                 "attribution": LEXICON["attribution"], "entries": lex})
        stats["LEXICON"] = dict(info, file=LEXICON["file"])
        print(f"lexicon: {len(lex)} entries, {info['gz'] / 1e6:.2f} MB gz")
    old = {}
    if os.path.exists(f"{out}/stats.json"):
        old = json.load(open(f"{out}/stats.json", encoding="utf-8"))
    old.update(stats)
    json.dump(old, open(f"{out}/stats.json", "w", encoding="utf-8"), indent=1)


# ------------------------------------------------------------------------------------------------
def catalog(out, main_js):
    """Writes the generated catalog (file sizes and hashes) into main.js between the markers."""
    stats = json.load(open(f"{out}/stats.json", encoding="utf-8"))
    lines = [f'const DATA_TAG = "{DATA_TAG}";', "const DATA_FILES = {"]
    for code in sorted(stats):
        st = stats[code]
        lines.append(f'  "{code}": {{ file: "{st["file"]}", rev: {REV}, gz: {st["gz"]}, raw: {st["raw"]}, '
                     f'sha: "{st["sha"]}", shaRaw: "{st["shaRaw"]}" }},')
    lines.append("};")
    block = "\n".join(lines)
    src = open(main_js, encoding="utf-8").read()
    a, b = "/* BEGIN GENERATED CATALOG */", "/* END GENERATED CATALOG */"
    i, j = src.index(a), src.index(b)
    src = src[:i + len(a)] + "\n" + block + "\n" + src[j:]
    open(main_js, "w", encoding="utf-8", newline="\n").write(src)
    print(f"catalog: {len(stats)} files written into {main_js}")


def verify_release(out, tag):
    import urllib.request
    stats = json.load(open(f"{out}/stats.json", encoding="utf-8"))
    base = f"https://github.com/TheOnePolishProgrammer/bible-reference/releases/download/{tag}"
    bad = 0
    for code, st in sorted(stats.items()):
        for name, key in ((st["file"] + ".gz", "sha"), (st["file"], "shaRaw")):
            data = urllib.request.urlopen(f"{base}/{name}").read()
            ok = hashlib.sha256(data).hexdigest() == st[key]
            bad += not ok
            print(("ok  " if ok else "BAD ") + name, len(data))
    print("all assets match" if not bad else f"{bad} assets differ")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("command", choices=["fetch", "build", "catalog", "verify-release"])
    ap.add_argument("codes", nargs="*")
    ap.add_argument("--cache", default=os.path.join(os.path.dirname(__file__), "cache"))
    ap.add_argument("--out", default=os.path.join(os.path.dirname(__file__), "..", "release"))
    ap.add_argument("--main", default=os.path.join(os.path.dirname(__file__), "..", "main.js"))
    ap.add_argument("--tag", default=DATA_TAG)
    a = ap.parse_args()
    sys.stdout.reconfigure(encoding="utf-8")
    if a.command == "fetch":
        fetch(a.cache)
    elif a.command == "build":
        build(a.cache, a.out, set(a.codes))
    elif a.command == "catalog":
        catalog(a.out, a.main)
    else:
        verify_release(a.out, a.tag)


if __name__ == "__main__":
    main()
