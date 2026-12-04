"use strict";
/*
 * Bible Reference — quote Bible verses in Obsidian by typing a reference.
 * Hand-written plain JavaScript (no build step). Sections:
 *   1. Books of the Catholic canon and their abbreviations
 *   2. Translations
 *   3. Reference parser
 *   4. Looking up verses (bundled Bibles, Psalm and Jeremiah numbering)
 *   5. Formatting quotes
 *   6. Verse memory (quotes you pasted yourself)
 *   7. Obsidian plugin: Enter key, commands, settings
 */
const obsidian = require("obsidian");
const { Plugin, Modal, Notice, PluginSettingTab, Setting, MarkdownView, requestUrl, debounce } = obsidian;
const { keymap } = require("@codemirror/view");
const RELEASE_URL = "https://github.com/TheOnePolishProgrammer/bible-reference/releases/download";
const { Prec } = require("@codemirror/state");

/* ================================================================== */
/* 1. Books                                                            */
/* ================================================================== */

// [id, display name, chapters, abbreviations...]. Abbreviations are written without dots
// or spaces; the parser strips those from what you type. Older Douay-Rheims names are included.
const BOOK_TABLE = [
  ["Gen", "Genesis", 50, "gen", "ge", "gn"],
  ["Exod", "Exodus", 40, "exod", "exo", "ex"],
  ["Lev", "Leviticus", 27, "lev", "le", "lv"],
  ["Num", "Numbers", 36, "num", "nu", "nm", "nb"],
  ["Deut", "Deuteronomy", 34, "deut", "dt", "deu", "de"],
  ["Josh", "Joshua", 24, "josh", "jos", "jsh", "josue"],
  ["Judg", "Judges", 21, "judg", "jdg", "jg", "jgs"],
  ["Ruth", "Ruth", 4, "ru", "rth"],
  ["1Sam", "1 Samuel", 31, "1sam", "1sm", "1sa", "1kingdoms"],
  ["2Sam", "2 Samuel", 24, "2sam", "2sm", "2sa", "2kingdoms"],
  ["1Kgs", "1 Kings", 22, "1kgs", "1ki", "1kg", "1kin", "3kings", "3kgs", "3kg", "3ki"],
  ["2Kgs", "2 Kings", 25, "2kgs", "2ki", "2kg", "2kin", "4kings", "4kgs", "4kg", "4ki"],
  ["1Chr", "1 Chronicles", 29, "1chr", "1ch", "1chron", "1paralipomenon", "1par"],
  ["2Chr", "2 Chronicles", 36, "2chr", "2ch", "2chron", "2paralipomenon", "2par"],
  ["Ezra", "Ezra", 10, "ezr", "1esdras", "1esd"],
  ["Neh", "Nehemiah", 13, "neh", "ne", "2esdras", "2esd"],
  ["Tob", "Tobit", 14, "tob", "tb", "tobias"],
  ["Jdt", "Judith", 16, "jdt", "jdth"],
  ["Esth", "Esther", 16, "esth", "est", "es"],
  ["Job", "Job", 42, "jb"],
  ["Ps", "Psalms", 150, "ps", "psa", "psalm", "pss", "psm"],
  ["Prov", "Proverbs", 31, "prov", "prv", "pr", "pro"],
  ["Eccl", "Ecclesiastes", 12, "eccl", "eccles", "ecc", "ec", "qoh", "qoheleth"],
  ["Song", "Song of Songs", 8, "song", "sg", "sos", "songofsolomon", "canticles", "canticleofcanticles", "cant", "ct"],
  ["Wis", "Wisdom", 19, "wis", "ws", "wisdomofsolomon"],
  ["Sir", "Sirach", 51, "sir", "ecclus", "ecclesiasticus", "bensira"],
  ["Isa", "Isaiah", 66, "isa", "is", "isaias"],
  ["Jer", "Jeremiah", 52, "jer", "je", "jr", "jeremias"],
  ["Lam", "Lamentations", 5, "lam", "la"],
  ["Bar", "Baruch", 6, "bar", "ba"],
  ["Ezek", "Ezekiel", 48, "ezek", "eze", "ez", "ezk", "ezechiel"],
  ["Dan", "Daniel", 14, "dan", "da", "dn"],
  ["Hos", "Hosea", 14, "hos", "ho", "osee"],
  ["Joel", "Joel", 3, "jl"],
  ["Amos", "Amos", 9, "am"],
  ["Obad", "Obadiah", 1, "obad", "ob", "abdias"],
  ["Jonah", "Jonah", 4, "jon", "jnh", "jonas"],
  ["Mic", "Micah", 7, "mic", "mi", "micheas"],
  ["Nah", "Nahum", 3, "nah", "na"],
  ["Hab", "Habakkuk", 3, "hab", "hb", "habacuc"],
  ["Zeph", "Zephaniah", 3, "zeph", "zep", "zp", "sophonias"],
  ["Hag", "Haggai", 2, "hag", "hg", "aggeus", "aggaeus"],
  ["Zech", "Zechariah", 14, "zech", "zec", "zc", "zacharias"],
  ["Mal", "Malachi", 4, "mal", "ml", "malachias"],
  ["1Macc", "1 Maccabees", 16, "1macc", "1mac", "1mc", "1ma", "1machabees"],
  ["2Macc", "2 Maccabees", 15, "2macc", "2mac", "2mc", "2ma", "2machabees"],
  ["Matt", "Matthew", 28, "matt", "mt", "mat"],
  ["Mark", "Mark", 16, "mk", "mr", "mar", "mrk"],
  ["Luke", "Luke", 24, "lk", "lu", "luk"],
  ["John", "John", 21, "jn", "jhn", "joh"],
  ["Acts", "Acts", 28, "ac", "act", "actsoftheapostles"],
  ["Rom", "Romans", 16, "rom", "ro", "rm"],
  ["1Cor", "1 Corinthians", 16, "1cor", "1co"],
  ["2Cor", "2 Corinthians", 13, "2cor", "2co"],
  ["Gal", "Galatians", 6, "gal", "ga"],
  ["Eph", "Ephesians", 6, "eph", "ephes"],
  ["Phil", "Philippians", 4, "phil", "php", "pp"],
  ["Col", "Colossians", 4, "col"],
  ["1Thess", "1 Thessalonians", 5, "1thess", "1thes", "1th"],
  ["2Thess", "2 Thessalonians", 3, "2thess", "2thes", "2th"],
  ["1Tim", "1 Timothy", 6, "1tim", "1ti", "1tm"],
  ["2Tim", "2 Timothy", 4, "2tim", "2ti", "2tm"],
  ["Titus", "Titus", 3, "tit", "ti"],
  ["Phlm", "Philemon", 1, "phlm", "philem", "phm", "phile"],
  ["Heb", "Hebrews", 13, "heb"],
  ["Jas", "James", 5, "jas", "jm"],
  ["1Pet", "1 Peter", 5, "1pet", "1pt", "1pe"],
  ["2Pet", "2 Peter", 3, "2pet", "2pt", "2pe"],
  ["1John", "1 John", 5, "1jn", "1jo", "1jhn", "1joh"],
  ["2John", "2 John", 1, "2jn", "2jo", "2jhn", "2joh"],
  ["3John", "3 John", 1, "3jn", "3jo", "3jhn", "3joh"],
  ["Jude", "Jude", 1, "jd"],
  ["Rev", "Revelation", 22, "rev", "re", "rv", "revelations", "apocalypse", "apoc", "apo"],
];

const BOOKS = {};
const BOOK_ORDER = [];
for (const row of BOOK_TABLE) {
  BOOKS[row[0]] = { id: row[0], name: row[1], chapters: row[2], aliases: row.slice(3) };
  BOOK_ORDER.push(row[0]);
}

// The Greek parts of Daniel can be cited as books of their own. In Catholic Bibles they
// are Daniel 3:24-90, 13 and 14. [display name, Daniel chapter, verse offset, aliases...]
const PART_BOOKS = [
  ["Susanna", 13, 0, "sus", "susanna", "susannah"],
  ["Bel and the Dragon", 14, 0, "bel", "belandthedragon"],
  ["Prayer of Azariah", 3, 23, "praz", "prazar", "prazariah", "azariah", "prayerofazariah", "songofthethree", "songofthree",
    "songofthethreeyoungmen", "songofthreeyouths", "songofthethreeholychildren", "sgthree", "sgthr", "s3y"],
];

function normalizeBookName(s) {
  let t = String(s).toLowerCase().replace(/[.']/g, " ").replace(/\s+/g, " ").trim();
  t = t.replace(/^(\d) ?(st|nd|rd|th) /, "$1 ");
  t = t.replace(/^(first|1st|i) /, "1 ").replace(/^(second|2nd|ii) /, "2 ")
    .replace(/^(third|3rd|iii) /, "3 ").replace(/^(fourth|4th|iv) /, "4 ");
  t = t.replace(/^(the )?(book of (the )?|gospel (according )?(to|of) (saint |st )?|letter (of|to) (the )?|epistle (of|to) (the )?)/, "");
  t = t.replace(/^(the )/, "");
  return t.replace(/ /g, "");
}

const BOOK_ALIASES = new Map(); // normalized name -> { id, part? }
for (const id of BOOK_ORDER) {
  const b = BOOKS[id];
  BOOK_ALIASES.set(normalizeBookName(b.name), { id });
  BOOK_ALIASES.set(id.toLowerCase(), { id });
  for (const a of b.aliases) BOOK_ALIASES.set(a, { id });
}
for (const p of PART_BOOKS) {
  const part = { name: p[0], chapter: p[1], offset: p[2] };
  BOOK_ALIASES.set(normalizeBookName(p[0]), { id: "Dan", part });
  for (const a of p.slice(3)) BOOK_ALIASES.set(a, { id: "Dan", part });
}

/** Find a book from what the user typed ("1 Cor", "I Corinthians", "Sir", "Ecclesiasticus"). */
function findBook(text) {
  const key = normalizeBookName(text);
  if (!key) return null;
  const exact = BOOK_ALIASES.get(key);
  if (exact) return exact;
  // Fall back to an unambiguous beginning of a longer name: "Matth", "Philipp", "Lamen".
  if (key.replace(/^\d/, "").length < 3) return null;
  let found = null;
  for (const [alias, hit] of BOOK_ALIASES) {
    if (alias.length < 4 || !alias.startsWith(key)) continue;
    const sig = hit.id + (hit.part ? "/" + hit.part.name : "");
    if (found && found.sig !== sig) return null;
    found = { sig, hit };
  }
  return found ? found.hit : null;
}

/* ================================================================== */
/* 2. Translations                                                     */
/* ================================================================== */

function usccbLink(bookId, chapter) {
  const b = BOOKS[bookId];
  const slug = b.name.toLowerCase().replace(/ /g, "");
  return `https://bible.usccb.org/bible/${slug}/${chapter}`;
}
function gatewayLink(version) {
  return (bookId, chapter, refText) =>
    `https://www.biblegateway.com/passage/?search=${encodeURIComponent(refText)}&version=${version}`;
}

// bundled: the text ships with the plugin (file) and is quoted instantly. scheme says how its
// chapters are numbered: "vulgate" (Latin order) or "lxx" (Septuagint order, Old Testament only).
// Otherwise the plugin inserts an empty quote for you to paste the text into, and remembers it.
const TRANSLATIONS = {
  DRA: {
    code: "DRA", name: "Douay-Rheims (Challoner revision)", bundled: true, file: "dra.json", scheme: "vulgate",
    aliases: ["DRA", "DR", "DRB", "DRC", "DOUAY", "DOUAYRHEIMS", "RHEIMS"],
  },
  VULG: {
    code: "VULG", name: "Clementine Vulgate (Latin)", bundled: true, file: "vulg.json", scheme: "vulgate",
    aliases: ["VULG", "VULGATE", "VUL", "VG", "CLEM", "CLEMENTINE", "VULGATACLEMENTINA", "LATIN"],
  },
  LXX: {
    code: "LXX", name: "Septuagint (Greek, Brenton's edition)", bundled: true, file: "lxx.json", scheme: "lxx",
    aliases: ["LXX", "SEPTUAGINT", "LXXG", "LXXGREEK", "GRC", "GREEK"],
  },
  LXXE: {
    code: "LXXE", name: "Septuagint in English (Brenton, 1851)", bundled: true, file: "lxxe.json", scheme: "lxx",
    aliases: ["LXXE", "LXXEN", "LXXENG", "BRENTON", "LXXENGLISH"],
  },
  NABRE: {
    code: "NABRE", name: "New American Bible, Revised Edition", site: "USCCB",
    aliases: ["NABRE", "NAB", "NABR", "NABRE2011"], link: (id, ch) => usccbLink(id, ch),
  },
  "NRSV-CE": {
    code: "NRSV-CE", name: "New Revised Standard Version, Catholic Edition", site: "Bible Gateway",
    aliases: ["NRSVCE", "NRSV", "NRSVC", "NRSVCATHOLIC"], link: gatewayLink("NRSVCE"),
  },
  "ESV-CE": {
    code: "ESV-CE", name: "English Standard Version, Catholic Edition",
    aliases: ["ESVCE", "ESV", "ESVC", "ESVCATHOLIC"],
  },
};
const TRANSLATION_ALIASES = new Map();
for (const code of Object.keys(TRANSLATIONS)) {
  for (const a of TRANSLATIONS[code].aliases) TRANSLATION_ALIASES.set(a, code);
}

/** "nrsvce" -> the NRSV-CE entry. Unknown but plausible codes ("RSV2CE") become paste-only translations. */
function findTranslation(text, allowUnknown) {
  const key = String(text).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!key) return null;
  const code = TRANSLATION_ALIASES.get(key);
  if (code) return TRANSLATIONS[code];
  if (allowUnknown && /^[A-Za-z][A-Za-z0-9-]{1,11}$/.test(String(text).trim())) {
    const c = String(text).trim().toUpperCase();
    return { code: c, name: c, aliases: [] };
  }
  return null;
}

/* ================================================================== */
/* 3. Reference parser                                                 */
/* ================================================================== */

/*
 * parseReference("John 3:16-18, 20; 4:1") ->
 *   { parts: [{ book, part, display, segments: [{c1, v1, c2, v2}] }], display: "John 3:16–18, 20; 4:1" }
 * v1/v2 are null for whole chapters. Returns null if the text isn't a Bible reference.
 */
function parseReference(input) {
  let s = String(input).replace(/[‐-―−]/g, "-").replace(/\s+/g, " ").trim();
  if (!s || s.length > 120) return null;
  s = s.replace(/(\d)\s*\.\s*(\d)/g, "$1:$2"); // John 3.16
  s = s.replace(/(\d)[abc]\b/g, "$1"); // John 3:16a
  s = s.replace(/\s*:\s*/g, ":").replace(/\s*-\s*/g, "-").replace(/\s*,\s*/g, ",");
  const pieces = s.split(";").map((p) => p.trim()).filter(Boolean);
  if (!pieces.length) return null;
  const parts = [];
  let book = null;
  for (const piece of pieces) {
    let nums;
    if (/^[\d:,-]+$/.test(piece)) {
      if (!book) return null;
      nums = piece;
    } else {
      const m = piece.match(/^(\d?)\s*([^\d]+?)\s*(\d[\d:,-]*)?$/);
      if (!m) return null;
      const found = findBook((m[1] ? m[1] + " " : "") + m[2]);
      if (!found) return null;
      book = found;
      nums = m[3] || "";
    }
    const single = book.part || BOOKS[book.id].chapters === 1;
    const segments = parseNumbers(nums, single);
    if (!segments) return null;
    parts.push({ book: book.id, part: book.part || null, newBook: !/^[\d:,-]+$/.test(piece), nums, segments });
  }
  for (const p of parts) p.display = formatPartDisplay(p);
  const display = parts.map((p, i) => (i > 0 && !p.newBook && p.book === parts[i - 1].book && p.part === parts[i - 1].part
    ? prettyNumbers(p.nums) : p.display)).join("; ");
  return { parts, display };
}

function parseNumbers(nums, single) {
  if (!nums) return single ? [{ c1: 1, v1: null, c2: 1, v2: null }] : null;
  const items = nums.split(",").filter(Boolean);
  const segs = [];
  let chap = null;
  for (const item of items) {
    const r = item.match(/^(\d{1,3})(?::(\d{1,3}))?(?:-(\d{1,3})(?::(\d{1,3}))?)?$/);
    if (!r) return null;
    const a = +r[1];
    const b = r[2] !== undefined ? +r[2] : null;
    const c = r[3] !== undefined ? +r[3] : null;
    const d = r[4] !== undefined ? +r[4] : null;
    let seg;
    if (single) {
      // Jude 3, Jude 1:3, Jude 3-5, Susanna 1:5-9
      if (b !== null && a !== 1) return null;
      if (d !== null && c !== 1) return null;
      const v1 = b !== null ? b : a;
      const v2 = d !== null ? d : c !== null ? c : v1;
      seg = { c1: 1, v1, c2: 1, v2 };
    } else if (b !== null) {
      chap = a;
      if (d !== null) seg = { c1: a, v1: b, c2: c, v2: d };
      else seg = { c1: a, v1: b, c2: a, v2: c !== null ? c : b };
    } else if (chap !== null) {
      // a verse (or verses) in the chapter named earlier: John 3:16,18 / 3:16,18-20 / 3:36-4:2
      if (d !== null) { seg = { c1: chap, v1: a, c2: c, v2: d }; chap = c; }
      else seg = { c1: chap, v1: a, c2: chap, v2: c !== null ? c : a };
    } else if (d !== null) {
      seg = { c1: a, v1: 1, c2: c, v2: d };
      chap = c;
    } else {
      seg = { c1: a, v1: null, c2: c !== null ? c : a, v2: null };
    }
    if (seg.c1 < 1 || seg.c2 < seg.c1 || (seg.v1 !== null && seg.v1 < 1)) return null;
    if (seg.c1 === seg.c2 && seg.v1 !== null && seg.v2 < seg.v1) return null;
    segs.push(seg);
  }
  return segs.length ? segs : null;
}

function prettyNumbers(nums) {
  return nums.replace(/-/g, "–").replace(/,/g, ", ");
}

function formatPartDisplay(p) {
  let name = p.part ? p.part.name : BOOKS[p.book].name;
  if (p.book === "Ps" && !p.part) {
    const oneChapter = p.segments.every((s) => s.c1 === s.c2 && s.c1 === p.segments[0].c1);
    if (oneChapter) name = "Psalm";
  }
  if (!p.nums) return name;
  return name + " " + prettyNumbers(p.nums);
}

/** Split the text inside backticks into a reference and a translation: "John 3:16 (NABRE)". */
function parseRequest(text, defaultCode) {
  const t = String(text).trim();
  let refText = t;
  let tr = null;
  const paren = t.match(/^(.*?)\s*\(([^()]+)\)$/);
  if (paren) {
    tr = findTranslation(paren[2], true);
    if (!tr) return null;
    refText = paren[1];
  } else {
    const tail = t.match(/^(.*\d)\s+([A-Za-z][A-Za-z-]*)$/);
    if (tail && findTranslation(tail[2], false)) {
      tr = findTranslation(tail[2], false);
      refText = tail[1];
    }
  }
  const ref = parseReference(refText);
  if (!ref) return null;
  return { ref, translation: tr || TRANSLATIONS[defaultCode] || TRANSLATIONS.DRA };
}

/* ================================================================== */
/* 4. Looking up verses                                                */
/* ================================================================== */

class RefError extends Error {}

/*
 * A typed chapter is found in a Bible as one or more "pieces":
 * { vc: the Bible's chapter, hs: first typed verse, vs: the Bible's first verse, len: verses (null = rest) }.
 *
 * Psalms: modern Bibles (NABRE, NRSV-CE, ESV-CE) number them as in Hebrew; the Douay-Rheims,
 * Vulgate and Septuagint follow the Greek numbering, mostly one lower.
 */
function psalmPieces(h) {
  if (h <= 8 || h >= 148) return [{ vc: h, hs: 1, vs: 1, len: null }];
  if (h === 9) return [{ vc: 9, hs: 1, vs: 1, len: 21 }];
  if (h === 10) return [{ vc: 9, hs: 1, vs: 22, len: null }];
  if (h <= 113) return [{ vc: h - 1, hs: 1, vs: 1, len: null }];
  if (h === 114) return [{ vc: 113, hs: 1, vs: 1, len: 8 }];
  if (h === 115) return [{ vc: 113, hs: 1, vs: 9, len: null }];
  if (h === 116) return [{ vc: 114, hs: 1, vs: 1, len: 9 }, { vc: 115, hs: 10, vs: 1, len: null }];
  if (h <= 146) return [{ vc: h - 1, hs: 1, vs: 1, len: null }];
  return [{ vc: 146, hs: 1, vs: 1, len: 11 }, { vc: 147, hs: 12, vs: 1, len: null }]; // 147
}

/*
 * Jeremiah: from chapter 25 on, the Septuagint puts the chapters in another order (and its text
 * is shorter, so verse numbers inside a chapter can drift by a few).
 */
function jerPiecesLxx(h) {
  const whole = (vc) => [{ vc, hs: 1, vs: 1, len: null }];
  if (h <= 24 || h === 52) return whole(h);
  if (h === 25) return [{ vc: 25, hs: 1, vs: 1, len: 13 }, { vc: 32, hs: 15, vs: 15, len: null }];
  if (h <= 43) return whole(h + 7);
  if (h === 44) return [{ vc: 51, hs: 1, vs: 1, len: 30 }];
  if (h === 45) return [{ vc: 51, hs: 1, vs: 31, len: null }];
  if (h === 46) return whole(26);
  if (h === 47) return [{ vc: 29, hs: 1, vs: 1, len: 7 }];
  if (h === 48) return whole(31);
  if (h === 49) {
    return [
      { vc: 30, hs: 1, vs: 17, len: 6 }, // Ammon
      { vc: 30, hs: 7, vs: 1, len: 16 }, // Edom
      { vc: 30, hs: 23, vs: 29, len: 5 }, // Damascus
      { vc: 30, hs: 28, vs: 23, len: 6 }, // Kedar
      { vc: 25, hs: 34, vs: 15, len: 6 }, // Elam
    ];
  }
  if (h === 50) return whole(27);
  if (h === 51) return whole(28);
  return whole(h);
}

function chapterOf(data, bookId, c) {
  const book = data.books[bookId];
  return book && book[c - 1];
}

function chapterPieces(p, c, opts) {
  if (p.part) {
    // Prayer of Azariah = Daniel 3:24-90
    return [{ vc: p.part.chapter, hs: 1, vs: 1 + p.part.offset, len: p.part.offset ? 67 : null }];
  }
  if (p.book === "Ps" && opts.psalms === "hebrew") return psalmPieces(c);
  if (p.book === "Jer" && opts.scheme === "lxx") return jerPiecesLxx(c);
  return [{ vc: c, hs: 1, vs: 1, len: null }];
}

/**
 * Every verse of a reference, from a bundled Bible: [{ book, c, v, text, tc }] (tc = the chapter
 * as typed). opts: { psalms, scheme, name }. The array's .notes lists where the Bible's own
 * numbering differs from what was typed, e.g. ["Ps 22:1–6"].
 */
function lookupVerses(ref, data, opts) {
  const out = [];
  out.notes = [];
  const where = opts.name ? ` in the ${opts.name}` : "";
  for (const p of ref.parts) {
    const b = BOOKS[p.book];
    const label = p.part ? p.part.name : b.name;
    if (!data.books[p.book]) {
      if (opts.scheme === "lxx" && BOOK_ORDER.indexOf(p.book) >= BOOK_ORDER.indexOf("Matt")) {
        throw new RefError(`The Septuagint has only the Old Testament; ${label} isn't in it.`);
      }
      throw new RefError(`${label} isn't${where}.`);
    }
    const first = out.length;
    for (const seg of p.segments) {
      for (let c = seg.c1; c <= seg.c2; c++) {
        const name = p.part ? label : `${p.book === "Ps" ? "Psalm" : label} ${c}`;
        const pieces = chapterPieces(p, c, opts);
        let count = 0;
        for (const pc of pieces) {
          const ch = chapterOf(data, p.book, pc.vc);
          if (!ch || !ch.length) {
            if (c > b.chapters) throw new RefError(`${label} has only ${b.chapters} chapters.`);
            throw new RefError(`${name} isn't${where}.`);
          }
          pc.n = pc.len !== null ? pc.len : ch.length - pc.vs + 1;
          count = Math.max(count, pc.hs + pc.n - 1);
        }
        const start = c === seg.c1 && seg.v1 !== null ? seg.v1 : 1;
        const end = c === seg.c2 && seg.v2 !== null ? seg.v2 : count;
        if (start > count || end > count) throw new RefError(`${name} has only ${count} verses${where}.`);
        for (let hv = start; hv <= end; hv++) {
          const pc = pieces.find((x) => hv >= x.hs && hv < x.hs + x.n);
          const v = pc ? pc.vs + (hv - pc.hs) : 0;
          const text = pc ? chapterOf(data, p.book, pc.vc)[v - 1] : "";
          if (!text) {
            if (start === end) throw new RefError(`${name}:${hv} isn't${where}.`);
            continue; // a verse this edition doesn't have
          }
          out.push({ book: p.book, c: pc.vc, v, text, tc: c });
        }
      }
    }
    const mine = out.slice(first);
    if (!p.part && mine.some((x) => x.c !== x.tc)) out.notes.push(`${p.book} ${compactVerses(mine)}`);
  }
  if (!out.length) throw new RefError(`That passage isn't${where}.`);
  return out;
}

/** [{c, v}] -> "22:1–6" / "113:9–26; 114:1" (chapter:verse ranges). */
function compactVerses(verses) {
  const runs = [];
  for (const x of verses) {
    const r = runs[runs.length - 1];
    if (r && r.c === x.c && x.v === r.v2 + 1) r.v2 = x.v;
    else runs.push({ c: x.c, v1: x.v, v2: x.v });
  }
  const out = [];
  let lastC = null;
  for (const r of runs) {
    const vs = r.v1 === r.v2 ? `${r.v1}` : `${r.v1}–${r.v2}`;
    if (r.c === lastC) out[out.length - 1] += `, ${vs}`;
    else out.push(`${r.c}:${vs}`);
    lastC = r.c;
  }
  return out.join("; ");
}

/* ================================================================== */
/* 5. Formatting quotes                                                */
/* ================================================================== */

/*
 * verses: [{c, v, text}] (or null with lines: [...] for remembered/pasted text).
 * style: "callout" | "blockquote" | "inline". Returns { text, cursor } where cursor is an
 * offset into text, or -1 for "after the quote".
 */
function formatQuote(o) {
  const s = o.settings;
  const title = o.link ? `[${o.title}](${o.link})` : o.title;
  let lines;
  if (o.verses) lines = verseLines(o.verses, s, o.style === "inline");
  else lines = o.lines && o.lines.length ? o.lines.slice() : null;

  if (o.style === "inline") {
    const body = lines ? lines.join(" ") : "";
    const head = `“${body}`;
    const text = `${head}” (${o.inlineTitle})`;
    return { text, cursor: lines ? -1 : head.length };
  }
  if (o.style === "blockquote") {
    if (!lines) {
      return { text: `> \n> — ${title}`, cursor: 2 };
    }
    return { text: lines.map((l) => `> ${l}`).join("\n") + `\n> — ${title}`, cursor: -1 };
  }
  const fold = s.calloutFold === "open" ? "+" : s.calloutFold === "closed" ? "-" : "";
  const head = `> [!${s.calloutType || "quote"}]${fold} ${title}\n`;
  if (!lines) return { text: head + "> ", cursor: head.length + 2 };
  return { text: head + lines.map((l) => `> ${l}`).join("\n"), cursor: -1 };
}

function verseLines(verses, s, inline) {
  const showNums = !inline && s.verseNumbers !== "none" && (verses.length > 1 || s.numberSingleVerse);
  const multiChapter = verses.some((x) => x.c !== verses[0].c);
  const pieces = [];
  let prev = null;
  for (const x of verses) {
    let label = multiChapter && (!prev || prev.c !== x.c) ? `${x.c}:${x.v}` : `${x.v}`;
    let gap = prev && !(prev.c === x.c && prev.v + 1 === x.v) && !(prev.c + 1 === x.c && x.v === 1);
    let t = x.text;
    if (showNums) {
      if (s.verseNumbers === "bold") t = `**${label}** ${t}`;
      else t = `<sup>${label}</sup>${t}`;
    } else if (gap) {
      t = "… " + t;
    }
    pieces.push(t);
    prev = x;
  }
  if (s.versePerLine && !inline) return pieces;
  return [pieces.join(" ")];
}

/* ================================================================== */
/* 6. Verse memory                                                     */
/* ================================================================== */

function stripLinks(s) {
  return s.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}

/** Key for a remembered quote: "NABRE|John 3:16". */
function memoryKey(code, refDisplay) {
  return `${code}|${refDisplay}`;
}

function keyFromTitle(refText, codeText) {
  const tr = findTranslation(codeText, true);
  if (!tr || tr.bundled) return null;
  const ref = parseReference(refText);
  if (!ref) return null;
  return memoryKey(tr.code, ref.display);
}

/**
 * Finds quotes in a note that carry a non-bundled translation and returns
 * [{ key, text }] for each one that has text. Recognizes the three formats this plugin writes.
 */
function scanQuotes(doc) {
  const lines = String(doc).split("\n");
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i].match(/^>\s*\[![^\]]+\][+-]?\s*(.*)$/);
    if (head) {
      const t = stripLinks(head[1]).match(/^(.*\S)\s*\(([^()]+)\)\s*$/);
      const body = [];
      let j = i + 1;
      while (j < lines.length && /^>/.test(lines[j])) { body.push(lines[j].replace(/^>\s?/, "")); j++; }
      if (t) {
        const key = keyFromTitle(t[1], t[2]);
        const text = body.join("\n").trim();
        if (key && text) found.push({ key, text });
      }
      i = j - 1;
      continue;
    }
    if (/^>/.test(lines[i])) {
      const body = [];
      let j = i;
      while (j < lines.length && /^>/.test(lines[j])) { body.push(lines[j].replace(/^>\s?/, "")); j++; }
      const last = stripLinks(body[body.length - 1] || "").match(/^\s*(?:—|–|--|-)\s*(.*\S)\s*\(([^()]+)\)\s*$/);
      if (last && body.length > 1) {
        const key = keyFromTitle(last[1], last[2]);
        const text = body.slice(0, -1).join("\n").trim();
        if (key && text) found.push({ key, text });
      }
      i = j - 1;
      continue;
    }
    const re = /“([^”]+)”\s*\(([^()]*\d[^(),]*),\s*([A-Za-z][A-Za-z0-9-]*)\)/g;
    let m;
    while ((m = re.exec(lines[i])) !== null) {
      const key = keyFromTitle(stripLinks(m[2]), m[3]);
      if (key && m[1].trim()) found.push({ key, text: m[1].trim() });
    }
  }
  return found;
}

/* ================================================================== */
/* 7. Obsidian plugin                                                  */
/* ================================================================== */

const DEFAULT_SETTINGS = {
  defaultTranslation: "DRA",
  style: "callout",
  calloutType: "quote",
  calloutFold: "none",
  verseNumbers: "superscript",
  numberSingleVerse: false,
  versePerLine: false,
  psalms: "hebrew",
  links: true,
  remember: true,
};

class QuoteModal extends Modal {
  constructor(app, plugin, onSubmit) {
    super(app);
    this.plugin = plugin;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    const { contentEl } = this;
    this.titleEl.setText("Insert Bible quote");
    const input = contentEl.createEl("input", { type: "text", cls: "bible-ref-modal-input" });
    input.placeholder = "e.g. John 3:16-18 (NABRE)";
    const hint = contentEl.createDiv({ cls: "bible-ref-modal-hint" });
    const update = () => {
      const req = parseRequest(input.value, this.plugin.settings.defaultTranslation);
      hint.setText(req ? `${req.ref.display} — ${req.translation.name}` : input.value.trim() ? "Not a reference yet" : "Type a reference, then press Enter.");
    };
    input.addEventListener("input", update);
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const req = parseRequest(input.value, this.plugin.settings.defaultTranslation);
      if (!req) { new Notice("That isn't a Bible reference I recognize."); return; }
      this.close();
      this.onSubmit(req);
    });
    update();
    setTimeout(() => input.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
}

class BibleSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const c = this.containerEl;
    const s = this.plugin.settings;
    const save = () => this.plugin.saveAll();
    c.empty();
    new Setting(c)
      .setName("Default translation")
      .setDesc("Used when you don't add one in brackets, as in `John 3:16`. The Douay-Rheims, Vulgate and Septuagint (Greek and English) are quoted automatically; for NABRE, NRSV-CE and ESV-CE the plugin makes an empty quote for you to paste the text into (see the README).")
      .addDropdown((d) => {
        for (const code of Object.keys(TRANSLATIONS)) d.addOption(code, `${code} — ${TRANSLATIONS[code].name}`);
        d.setValue(s.defaultTranslation).onChange((v) => { s.defaultTranslation = v; save(); });
      });
    new Setting(c)
      .setName("Quote style")
      .setDesc("How a reference on a line of its own is quoted. A reference in the middle of a sentence always becomes an inline quotation: “…” (John 3:16, DRA).")
      .addDropdown((d) => d.addOptions({ callout: "Callout (box titled with the reference)", blockquote: "Blockquote with — reference underneath" })
        .setValue(s.style).onChange((v) => { s.style = v; save(); }));
    new Setting(c)
      .setName("Callout type")
      .setDesc("The word in > [!quote]. \"quote\" works in every theme; you can use \"cite\", \"bible\" or any other.")
      .addText((t) => t.setPlaceholder("quote").setValue(s.calloutType).onChange((v) => {
        s.calloutType = v.trim().replace(/[\[\]!\s]/g, "") || "quote"; save();
      }));
    new Setting(c)
      .setName("Fold callouts")
      .addDropdown((d) => d.addOptions({ none: "No (always open)", open: "Foldable, open", closed: "Foldable, closed" })
        .setValue(s.calloutFold).onChange((v) => { s.calloutFold = v; save(); }));
    new Setting(c)
      .setName("Verse numbers")
      .addDropdown((d) => d.addOptions({ superscript: "Small raised numbers", bold: "Bold numbers", none: "None" })
        .setValue(s.verseNumbers).onChange((v) => { s.verseNumbers = v; save(); }));
    new Setting(c)
      .setName("Number a single verse")
      .setDesc("Show the verse number even when you quote only one verse.")
      .addToggle((t) => t.setValue(s.numberSingleVerse).onChange((v) => { s.numberSingleVerse = v; save(); }));
    new Setting(c)
      .setName("Each verse on its own line")
      .addToggle((t) => t.setValue(s.versePerLine).onChange((v) => { s.versePerLine = v; save(); }));
    new Setting(c)
      .setName("Psalm numbers")
      .setDesc("Modern Catholic Bibles (NABRE, NRSV-CE, ESV-CE) number most psalms one higher than the Douay-Rheims, Vulgate and Septuagint. With \"Modern\", Psalm 23 gives their Psalm 22 (\"The Lord ruleth me\"), and the quote notes that number.")
      .addDropdown((d) => d.addOptions({ hebrew: "Modern (Psalm 23 = The Lord is my shepherd)", vulgate: "As printed in the Douay-Rheims, Vulgate and Septuagint" })
        .setValue(s.psalms).onChange((v) => { s.psalms = v; save(); }));
    new Setting(c).setName("Translations you paste yourself").setHeading();
    new Setting(c)
      .setName("Link to the official text")
      .setDesc("For NABRE and NRSV-CE, make the reference a link to the chapter on the publisher's or Bible Gateway's site, so you can copy the verse from there.")
      .addToggle((t) => t.setValue(s.links).onChange((v) => { s.links = v; save(); }));
    new Setting(c)
      .setName("Remember pasted verses")
      .setDesc("When you paste a verse into one of these quotes, keep a copy on this computer so the same reference is filled in instantly next time. Nothing is sent anywhere.")
      .addToggle((t) => t.setValue(s.remember).onChange((v) => { s.remember = v; save(); }));
    const n = Object.keys(this.plugin.memory).length;
    new Setting(c)
      .setName("Remembered verses")
      .setDesc(n === 1 ? "1 quote remembered." : `${n} quotes remembered.`)
      .addButton((b) => b.setButtonText("Forget all").setDisabled(n === 0).onClick(() => {
        this.plugin.memory = {};
        save();
        this.display();
      }));
  }
}

class BibleReferencePlugin extends Plugin {
  async onload() {
    const data = (await this.loadData()) || {};
    this.settings = Object.assign({}, DEFAULT_SETTINGS, data.settings || {});
    this.memory = data.memory && typeof data.memory === "object" ? data.memory : {};
    this.saveAll = debounce(() => this.saveData({ settings: this.settings, memory: this.memory }), 500, true);
    this.texts = {}; // code -> loaded Bible
    this.loading = {}; // code -> Promise

    this.addSettingTab(new BibleSettingTab(this.app, this));
    this.registerEditorExtension(Prec.highest(keymap.of([{ key: "Enter", run: (view) => this.onEnter(view) }])));

    this.addCommand({
      id: "insert-quote",
      name: "Insert Bible quote",
      editorCallback: (editor) => {
        const sel = editor.getSelection();
        const req = sel && parseRequest(sel.replace(/^`|`$/g, ""), this.settings.defaultTranslation);
        const cm = editor.cm;
        if (!cm) { new Notice("Bible Reference needs the live editor."); return; }
        const go = (r) => {
          const range = cm.state.selection.main;
          const line = cm.state.doc.lineAt(range.from);
          const alone = !line.text.slice(0, range.from - line.from).trim() && !line.text.slice(range.to - line.from).trim();
          this.insertQuote(cm, r, alone ? line.from : range.from, alone ? line.to : range.to, alone,
            cm.state.sliceDoc(alone ? line.from : range.from, alone ? line.to : range.to));
        };
        if (req) go(req);
        else new QuoteModal(this.app, this, go).open();
      },
    });

    this.rememberSoon = debounce(() => this.rememberFromActiveNote(), 1500, true);
    this.registerEvent(this.app.workspace.on("editor-change", () => {
      if (this.settings.remember) this.rememberSoon();
    }));
    // Load the default Bible in the background once Obsidian has started; others load when first used.
    this.app.workspace.onLayoutReady(() => {
      const tr = TRANSLATIONS[this.settings.defaultTranslation];
      if (tr && tr.bundled) this.loadText(tr).catch(() => {});
    });
  }

  /** Enter after `John 3:16` (inline code) quotes the verse. Returns false to let Enter work normally. */
  onEnter(view) {
    const sel = view.state.selection.main;
    if (!sel.empty) return false;
    const line = view.state.doc.lineAt(sel.head);
    const before = line.text.slice(0, sel.head - line.from);
    const m = before.match(/`([^`\n]+)`\s*$/);
    if (!m) return false;
    if (m.index > 0 && before[m.index - 1] === "`") return false;
    const req = parseRequest(m[1], this.settings.defaultTranslation);
    if (!req) return false;
    const loaded = req.translation.bundled && this.texts[req.translation.code];
    if (loaded) {
      // A reference that isn't in the Bible (John 3:99): say so, and let Enter start a new line.
      try {
        lookupVerses(req.ref, loaded, this.lookupOptions(req.translation));
      } catch (e) {
        if (e instanceof RefError) { new Notice(e.message); return false; }
        throw e;
      }
    }
    const prefix = before.slice(0, m.index);
    const after = line.text.slice(sel.head - line.from);
    const alone = !prefix.trim() && !after.trim();
    const from = alone ? line.from : line.from + m.index;
    const to = alone ? line.to : line.from + m.index + m[0].replace(/\s+$/, "").length;
    this.insertQuote(view, req, from, to, alone, view.state.sliceDoc(from, to));
    return true;
  }

  async insertQuote(view, req, from, to, alone, original) {
    const s = this.settings;
    const tr = req.translation;
    const style = alone ? s.style : "inline";
    const title = `${req.ref.display} (${tr.code})`;
    const inlineTitle = `${req.ref.display}, ${tr.code}`;
    let result;
    try {
      if (tr.bundled) {
        const data = this.texts[tr.code] || (await this.loadText(tr));
        const verses = lookupVerses(req.ref, data, this.lookupOptions(tr));
        // When this Bible numbers the passage differently (Psalm 23 = Douay/Septuagint Psalm 22), say so.
        const note = verses.notes.length ? ` ${verses.notes.join("; ")}` : "";
        const t = `${req.ref.display} (${tr.code}${note})`;
        const it = `${req.ref.display}, ${tr.code}${note}`;
        result = formatQuote({ style, settings: s, verses, title: t, inlineTitle: it });
      } else {
        const remembered = this.memory[memoryKey(tr.code, req.ref.display)];
        const first = req.ref.parts[0];
        const ch = first.part ? first.part.chapter : first.segments[0].c1;
        const link = s.links && tr.link ? tr.link(first.book, ch, req.ref.display) : null;
        const lines = remembered ? remembered.text.split("\n") : null;
        result = formatQuote({ style, settings: s, lines, title, inlineTitle, link });
        if (!remembered) new Notice(`Paste the ${tr.code} text of ${req.ref.display}` + (link ? ` (the reference links to it on ${tr.site}).` : "."));
      }
    } catch (e) {
      if (e instanceof RefError) { new Notice(e.message); return; }
      console.error("Bible Reference:", e);
      new Notice(`Bible Reference: couldn't load the ${tr.name}. ` + (e && e.message ? e.message : ""));
      return;
    }
    // The text may have changed while the Bible was loading.
    if (view.state.doc.length < to || view.state.sliceDoc(from, to) !== original) return;
    let insert = result.text;
    let cursor;
    if (alone) {
      const tail = "\n\n";
      cursor = result.cursor >= 0 ? from + result.cursor : from + insert.length + tail.length;
      insert += tail;
    } else {
      cursor = result.cursor >= 0 ? from + result.cursor : from + insert.length;
    }
    view.dispatch({ changes: { from, to, insert }, selection: { anchor: cursor }, scrollIntoView: true, userEvent: "input" });
    view.focus();
  }

  lookupOptions(tr) {
    return { psalms: this.settings.psalms, scheme: tr.scheme, name: tr.name };
  }

  /**
   * Loads a bundled Bible from the plugin folder. If its file is missing (the community plugin
   * list installs only main.js, manifest.json and styles.css), downloads it once from this
   * version's GitHub release and saves it next to the plugin.
   */
  loadText(tr) {
    if (this.texts[tr.code]) return Promise.resolve(this.texts[tr.code]);
    if (this.loading[tr.code]) return this.loading[tr.code];
    const adapter = this.app.vault.adapter;
    const path = `${this.manifest.dir}/${tr.file}`;
    const p = (async () => {
      let text;
      if (await adapter.exists(path)) {
        text = await adapter.read(path);
      } else {
        const note = new Notice(`Bible Reference: downloading the ${tr.name} (one time, a few MB)…`, 0);
        try {
          const url = `${RELEASE_URL}/${this.manifest.version}/${tr.file}`;
          text = (await requestUrl({ url })).text;
          JSON.parse(text);
          await adapter.write(path, text);
        } finally {
          note.hide();
        }
      }
      const data = JSON.parse(text);
      if (!data || !data.books) throw new Error(`${tr.file} isn't a Bible file.`);
      this.texts[tr.code] = data;
      return data;
    })();
    this.loading[tr.code] = p;
    p.catch(() => { delete this.loading[tr.code]; });
    return p;
  }

  rememberFromActiveNote() {
    const view = this.app.workspace.getActiveViewOfType(MarkdownView);
    if (!view || !view.editor) return;
    let changed = false;
    for (const q of scanQuotes(view.editor.getValue())) {
      const old = this.memory[q.key];
      if (old && old.text === q.text) continue;
      this.memory[q.key] = { text: q.text, saved: Date.now() };
      changed = true;
    }
    if (changed) this.saveAll();
  }
}

// Pure functions, for testing outside Obsidian.
BibleReferencePlugin.lib = {
  BOOKS, BOOK_ORDER, TRANSLATIONS, findBook, findTranslation, parseReference, parseRequest,
  lookupVerses, psalmPieces, compactVerses, formatQuote, scanQuotes, memoryKey, jerPiecesLxx,
  RefError, DEFAULT_SETTINGS,
};

module.exports = BibleReferencePlugin;
