"""
Verse numbering ("versification") for build_data.py.

Bibles number some passages differently: Hebrew vs English chapters (Malachi 3:19 = 4:1), psalm
titles counted as verses, the Greek/Latin psalm numbers, the Greek parts of Daniel and Esther,
the Septuagint's order in Jeremiah, and many small differences where one edition splits a verse
that another doesn't.

Everything is mapped through a pivot numbering P:
  * the Hebrew Bible's 39 books: the Westminster Leningrad Codex (Hebrew numbering, psalm titles
    as verses) -- it is the finest-grained numbering for them;
  * everything else: the King James Version (KJV Apocrypha for Tobit...2 Esdras, with the Greek
    parts of Daniel as the books PrAz, Sus and Bel, and Esther 10:4-16:24 for the Greek parts of Esther).

For every Bible file, native_to_p() gives { native address: [P addresses] }. For each numbering
a user can type (eng, heb, vul), typed_to_p() gives the same. build_maps() composes them into the
"maps" stored in the file, which main.js uses to find typed verses.

Where an edition's verse divisions differ from the reference (most often the Douay-Rheims), the
book is aligned verse by verse with the reference text by word overlap (align()).
"""
import re
from readers import OT, ORDER, NT

# ------------------------------------------------------------------------------------------------
# Addresses are (book, chapter, verse). A "text" is { book: { chapter: { verse: text } } }.


def inventory(text, books=None):
    out = []
    for b in ORDER:
        if b not in text or (books and b not in books):
            continue
        for c in sorted(text[b]):
            for v in sorted(text[b][c]):
                out.append((b, c, v))
    return out


# ------------------------------------------------------------------------------------------------
# Hebrew <-> KJV (OSHB VerseMap)


def heb_kjv_maps(versemap, wlc_text, kjv_text):
    """(heb->kjv, kjv->heb) as { addr: [addrs] }, for the 39 books, from the OSHB VerseMap.

    The VerseMap leaves out psalm titles ("pre-verse material"): a Hebrew verse before the first
    listed verse of a psalm belongs to KJV verse 1, where the KJV prints the title.
    """
    h2k = {}
    first_listed = {}
    for (b, c, v), ks in versemap.items():
        if b == "Ps" and ks[0][1] == c:
            key = (b, c)
            if key not in first_listed or v < first_listed[key][0]:
                first_listed[key] = (v, ks[0])
    for b in OT:
        for c, vs in wlc_text.get(b, {}).items():
            for v in vs:
                a = (b, c, v)
                if a in versemap:
                    h2k[a] = list(versemap[a])
                elif b == "Ps" and (b, c) in first_listed and v < first_listed[(b, c)][0]:
                    h2k[a] = [first_listed[(b, c)][1]]
                else:
                    h2k[a] = [a]
    # "partial" entries: the rest of a split verse is the KJV verse after the one listed
    k2h = invert(h2k)
    for a in inventory(kjv_text, set(OT)):
        if a in k2h or a[0] == "Esth" and a[1] * 100 + a[2] > 1003:
            continue
        prev = (a[0], a[1], a[2] - 1)
        for h in k2h.get(prev, [])[-1:]:
            h2k[h].append(a)
    k2h = invert(h2k)
    # sanity: every KJV verse of these books is reached (except the Greek parts of Esther)
    missing = [a for a in inventory(kjv_text, set(OT)) if a not in k2h and not (a[0] == "Esth" and a[1] * 100 + a[2] > 1003)]
    return h2k, k2h, missing


def invert(m):
    out = {}
    for a, bs in m.items():
        for b in bs:
            lst = out.setdefault(b, [])
            if a not in lst:
                lst.append(a)
    for b in out:
        out[b].sort(key=addr_key)
    return out


BOOK_INDEX = {b: i for i, b in enumerate(ORDER)}


def addr_key(a):
    return (BOOK_INDEX.get(a[0], 999), a[1], a[2])


# ------------------------------------------------------------------------------------------------
# Rule-based numberings (Greek/Latin psalms, Septuagint Jeremiah) -> Hebrew


def psalm_vul_to_heb(c, v, counts):
    """Douay/Vulgate/Septuagint psalm (c, v) -> Hebrew psalm (c, v). Verse numbers follow the
    Hebrew (titles as verses); only the chapters differ. counts: Hebrew verses per psalm."""
    if c <= 8 or c >= 148:
        return (c, v)
    if c == 9:
        return (9, v) if v <= 21 else (10, v - 21)
    if c <= 112:
        return (c + 1, v)
    if c == 113:
        return (114, v) if v <= 8 else (115, v - 8)
    if c == 114:
        return (116, v)
    if c == 115:
        return (116, v + 9)
    if c <= 145:
        return (c + 1, v)
    if c == 146:
        return (147, v)
    if c == 147:
        return (147, v + 11)
    return (c, v)


# Hebrew Jeremiah chapter -> Septuagint pieces (hebrew first verse, lxx chapter, lxx first verse, count)
def jer_heb_to_lxx_pieces(h, lxx_counts, heb_counts):
    whole = lambda vc: [(1, vc, 1, heb_counts.get(h, 0))]
    if h <= 24 or h == 52:
        return whole(h)
    if h == 25:
        return [(1, 25, 1, 13), (15, 32, 15, heb_counts[25] - 14)]
    if h <= 43:
        return whole(h + 7)
    if h == 44:
        return [(1, 51, 1, 30)]
    if h == 45:
        return [(1, 51, 31, 5)]
    if h == 46:
        return whole(26)
    if h == 47:
        return [(1, 29, 1, 7)]
    if h == 48:
        return whole(31)
    if h == 49:
        return [(1, 30, 17, 6), (7, 30, 1, 16), (23, 30, 29, 5), (28, 30, 23, 6), (34, 25, 15, 6)]
    if h == 50:
        return whole(27)
    if h == 51:
        return whole(28)
    return whole(h)


# ------------------------------------------------------------------------------------------------
# Alignment by word overlap


STOP = set("""the and of to in that he his him they them their it is was be for not with as are were
shall will which this from had have has but all by on unto thee thou thy thine ye you your yours
upon there then when what who whom said saith say also into out so me my mine we us our i an or
at one o no nor do did done hath doth art let may might would could should even before after
over under up down these those such any every own than more most very""".split())


def tokens_en(t):
    ws = re.findall(r"[a-z]+", t.lower())
    return frozenset(w[:5] for w in ws if len(w) > 2 and w not in STOP)


def strip_greek(t):
    import unicodedata
    t = unicodedata.normalize("NFD", t.lower())
    t = "".join(ch for ch in t if not unicodedata.combining(ch))
    return t.replace("ς", "σ")


def tokens_grc(t):
    return frozenset(re.findall(r"[α-ω]+", strip_greek(t)))


def dice(a, b):
    if not a or not b:
        return 0.0
    return 2 * len(a & b) / (len(a) + len(b))


def align(nat, ref, tok, band=40, gate=0.12):
    """Monotonic alignment of two verse sequences [(addr, text)] by word overlap.

    Returns { native addr: [ref addrs] }. Moves: 1-1, 1-2, 2-1, 1-3, 3-1 (verse splits/merges) and
    skips. Unmatched native verses are paired with unmatched reference verses in the same gap.
    """
    A = [tok(t) for _, t in nat]
    B = [tok(t) for _, t in ref]
    n, m = len(A), len(B)
    NEG = -1e9
    width = band + abs(n - m)
    # score[i][j] for prefixes; stored as dict rows over the band
    score = [dict() for _ in range(n + 1)]
    back = [dict() for _ in range(n + 1)]

    def center(i):
        return i * m / n if n else 0

    def inband(i, j):
        return abs(j - center(i)) <= width

    def union(S, i, k):
        out = set()
        for x in S[i:i + k]:
            out |= x
        return out

    score[0][0] = 0.0
    moves = ((1, 1), (1, 0), (0, 1), (2, 1), (1, 2), (3, 1), (1, 3))
    for i in range(n + 1):
        lo = max(0, int(center(i) - width))
        hi = min(m, int(center(i) + width) + 1)
        for j in range(lo, hi + 1):
            if i == 0 and j == 0:
                continue
            best, arg = NEG, None
            for di, dj in moves:
                pi, pj = i - di, j - dj
                if pi < 0 or pj < 0:
                    continue
                prev = score[pi].get(pj)
                if prev is None:
                    continue
                if di == 0 or dj == 0:
                    s = prev
                elif di == 1 and dj == 1:
                    s = prev + dice(A[pi], B[pj]) - gate
                else:
                    s = prev + dice(union(A, pi, di), union(B, pj, dj)) - gate - 0.04 * (di + dj - 2)
                if s > best:
                    best, arg = s, (di, dj)
            if arg is not None:
                score[i][j] = best
                back[i][j] = arg
    if m not in score[n]:
        raise ValueError("alignment failed (band too narrow)")
    groups = []
    i, j = n, m
    while i or j:
        di, dj = back[i][j]
        groups.append((list(range(i - di, i)), list(range(j - dj, j))))
        i, j = i - di, j - dj
    groups.reverse()
    # pair up skips inside each gap between matched groups
    out = {}
    pend_a, pend_b = [], []

    def flush():
        k = min(len(pend_a), len(pend_b))
        for x in range(k):
            out[nat[pend_a[x]][0]] = [ref[pend_b[x]][0]]
        for x in pend_a[k:]:
            out[nat[x][0]] = []
        pend_a.clear()
        pend_b.clear()

    for ga, gb in groups:
        if ga and gb:
            flush()
            for a in ga:
                out[nat[a][0]] = [ref[b][0] for b in gb]
        elif ga:
            pend_a.extend(ga)
        else:
            pend_b.extend(gb)
    flush()
    return out


def mean_sim(nat_text, ref_text, pairs, tok):
    sims = [dice(tok(nat_text[a]), tok(ref_text[b])) for a, b in pairs]
    return sum(sims) / len(sims) if sims else 0.0


def flat(text, books):
    """[(addr, verse text)] for the given books, in order."""
    out = []
    for b in books:
        for c in sorted(text.get(b, {})):
            for v in sorted(text[b][c]):
                out.append(((b, c, v), text[b][c][v]))
    return out


def align_to_reference(text, ref, tok, books, ref_books=None, min_sim=0.15):
    """{ native addr: [ref addrs] } for the given books.

    Chapters with the same verse numbers as the reference are taken as identical. Runs of chapters
    that differ are aligned verse by verse (with a chapter of context on each side); a book whose
    chapters don't correspond at all (ref_books gives several reference books) is aligned whole.
    An alignment whose matched verses are too unlike (another recension, e.g. the Vulgate's Tobit)
    is discarded, and the verses keep their own numbers.
    """
    out = {}
    report = []
    for b in books:
        if b not in text:
            continue
        rbooks = (ref_books or {}).get(b, [b])
        whole = len(rbooks) > 1 or rbooks[0] != b or b not in ref
        if whole:
            regions = [(None, None)]
        else:
            chs = sorted(set(text[b]) | set(ref[b]))
            bad = [c for c in chs if sorted(text[b].get(c, {})) != sorted(ref[b].get(c, {}))]
            regions = []
            for c in bad:
                lo, hi = c - 1, c + 1
                if regions and lo <= regions[-1][1]:
                    regions[-1] = (regions[-1][0], hi)
                else:
                    regions.append((lo, hi))
        for c in text[b]:
            for v in text[b][c]:
                out[(b, c, v)] = [(b, c, v)]
        for lo, hi in regions:
            if lo is None:
                nat = flat(text, [b])
                rf = flat(ref, rbooks)
            else:
                nat = [x for x in flat(text, [b]) if lo <= x[0][1] <= hi]
                rf = [x for x in flat(ref, [b]) if lo <= x[0][1] <= hi]
            if not nat or not rf:
                continue
            m = align(nat, rf, tok)
            nt = dict(nat)
            rt = dict(rf)
            pairs = [(a, t[0]) for a, t in m.items() if len(t) == 1]
            sim = mean_sim(nt, rt, pairs, tok)
            where = f"{b}" if lo is None else f"{b} {max(lo, 1)}-{hi}"
            if sim < min_sim:
                report.append(f"{where}: alignment too weak ({sim:.2f}), numbers kept")
                continue
            # verses left over (a passage the edition puts elsewhere, like the doxology that the
            # Byzantine text has at Romans 14:24-26): match them anywhere in the book
            used = {r for t in m.values() for r in t}
            all_ref = flat(ref, rbooks)
            for a, t in m.items():
                if t:
                    continue
                ta = tok(nt[a])
                best, arg = 0.0, None
                for r, rtext in all_ref:
                    if r in used:
                        continue
                    d = dice(ta, tok(rtext))
                    if d > best:
                        best, arg = d, r
                if arg and best >= 0.45:
                    m[a] = [arg]
                    used.add(arg)
            out.update(m)
            changed = sum(1 for a, t in m.items() if t != [a])
            report.append(f"{where}: {changed} of {len(nat)} verses renumbered (similarity {sim:.2f})")
    return out, report


# ------------------------------------------------------------------------------------------------
# Composing the maps stored in each Bible file


def compose(native_to_p, typed_to_p, typed_inventory, native_inventory):
    """typed addr -> [native addrs] (via P). Native verses no typed verse reaches are attached to the
    typed verse that reaches the native verse just before them."""
    p_to_native = invert(native_to_p)
    out = {}
    reached = set()
    for t in typed_inventory:
        ps = typed_to_p.get(t, [t])
        nat = []
        for p in ps:
            for a in p_to_native.get(p, []):
                if a not in nat:
                    nat.append(a)
        nat.sort(key=addr_key)
        out[t] = nat
        reached.update(nat)
    # orphans
    owner = {}
    for t, nat in out.items():
        for a in nat:
            owner.setdefault(a, t)
    prev = None
    for a in native_inventory:
        if a in reached:
            prev = a
            continue
        if prev is not None and prev[0] == a[0] and prev in owner:
            t = owner[prev]
            out[t].append(a)
            owner[a] = t
            prev = a
        # an orphan at the start of a book stays unreachable except by its own number (identity)
    return out


def build_maps(typed_to_native, native_inventory_set):
    """{ book: { chapter: [[hs, len, vc, vs, book?], ...] } } for the typed chapters whose verses
    aren't found under their own numbers. Typed verse v of a listed chapter is found in every run
    with hs <= v < hs+len, at native verse vs + (v - hs) of chapter vc (of book, if given)."""
    by_chapter = {}
    for (b, c, v), nat in typed_to_native.items():
        by_chapter.setdefault((b, c), []).append((v, nat))
    maps = {}
    for (b, c), items in by_chapter.items():
        items.sort()
        if not any(nat for _, nat in items):
            continue  # nothing of this chapter is in the edition: say so at lookup time
        identity = all(nat == [(b, c, v)] for v, nat in items)
        # a chapter is identity only if no native verse of this chapter number was moved elsewhere
        if identity:
            native_vs = {a[2] for a in native_inventory_set.get((b, c), [])}
            typed_vs = {v for v, _ in items}
            if native_vs <= typed_vs:
                continue
        runs = []
        for v, nat in items:
            for (nb, nc, nv) in nat:
                r = runs[-1] if runs else None
                if r and len(nat) == 1 and r[5] == 1 and r[0] + r[1] == v and r[2] == nc and r[3] + r[1] == nv \
                        and r[4] == nb:
                    r[1] += 1
                else:
                    runs.append([v, 1, nc, nv, nb, len(nat)])
        out = []
        for hs, ln, vc, vs, nb, _ in runs:
            out.append([hs, ln, vc, vs] + ([nb] if nb != b else []))
        maps.setdefault(b, {})[str(c)] = out
    return maps
