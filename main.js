"use strict";
/*
 * Bible Reference — quote Bible verses in Obsidian by typing a reference.
 * Hand-written plain JavaScript (no build step). Sections:
 *   1. Books and their abbreviations
 *   2. Bibles: the catalog, translations you paste yourself, links
 *   3. Reference parser
 *   4. Looking up verses (verse numbering maps; old 0.1.0 files)
 *   5. Formatting quotes (single, side by side)
 *   6. Comparing Greek editions
 *   7. Word study: interlinear, Strong's numbers, morphology
 *   8. Verse memory (quotes you pasted yourself) and finding quotes in a note
 *   9. Obsidian plugin: Enter key, commands, downloads, settings, first-run picker
 */
const obsidian = require("obsidian");
const { Plugin, Modal, Notice, PluginSettingTab, Setting, MarkdownView, requestUrl, debounce } = obsidian;
const { keymap } = require("@codemirror/view");
const { Prec } = require("@codemirror/state");
const RELEASE_URL = "https://github.com/TheOnePolishProgrammer/bible-reference/releases/download";

/* ================================================================== */
/* 1. Books                                                            */
/* ================================================================== */

// [id, display name, chapters, abbreviations...]. Ids are OSIS book names. Abbreviations are
// written without dots or spaces; the parser strips those from what you type.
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
  ["1Kgs", "1 Kings", 22, "1kgs", "1ki", "1kg", "1kin", "3kings", "3kgs", "3kg", "3ki", "3kingdoms"],
  ["2Kgs", "2 Kings", 25, "2kgs", "2ki", "2kg", "2kin", "4kings", "4kgs", "4kg", "4ki", "4kingdoms"],
  ["1Chr", "1 Chronicles", 29, "1chr", "1ch", "1chron", "1paralipomenon", "1par"],
  ["2Chr", "2 Chronicles", 36, "2chr", "2ch", "2chron", "2paralipomenon", "2par"],
  ["Ezra", "Ezra", 10, "ezr"],
  ["Neh", "Nehemiah", 13, "neh", "ne"],
  ["Tob", "Tobit", 14, "tob", "tb", "tobias"],
  ["Jdt", "Judith", 16, "jdt", "jdth"],
  ["Esth", "Esther", 16, "esth", "est", "es"],
  ["1Macc", "1 Maccabees", 16, "1macc", "1mac", "1mc", "1ma", "1machabees"],
  ["2Macc", "2 Maccabees", 15, "2macc", "2mac", "2mc", "2ma", "2machabees"],
  ["Job", "Job", 42, "jb"],
  ["Ps", "Psalms", 151, "ps", "psa", "psalm", "pss", "psm"],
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
  ["Joel", "Joel", 4, "jl"],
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
  ["1Esd", "1 Esdras", 9, "3esdras", "3esd", "3ezra"],
  ["2Esd", "2 Esdras", 16, "4esdras", "4esd", "4ezra"],
  ["PrMan", "Prayer of Manasseh", 1, "prman", "man", "manasseh", "manasses", "prayerofmanasses", "orationofmanasses"],
  ["3Macc", "3 Maccabees", 7, "3macc", "3mac", "3mc", "3ma"],
  ["4Macc", "4 Maccabees", 18, "4macc", "4mac", "4mc", "4ma"],
  ["PrAz", "Prayer of Azariah", 1, "praz", "prazar", "prazariah", "azariah", "songofthethree", "songofthree",
    "songofthethreeyoungmen", "songofthreeyouths", "songofthethreeholychildren", "sgthree", "sgthr", "s3y"],
  ["Sus", "Susanna", 1, "sus", "susannah"],
  ["Bel", "Bel and the Dragon", 1, "bel", "belandthedragon"],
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
const NT_START = BOOK_ORDER.indexOf("Matt");
const isNT = (id) => BOOK_ORDER.indexOf(id) >= NT_START;
// The 39 books of the Hebrew Bible
const HEBREW_BIBLE = new Set(("Gen Exod Lev Num Deut Josh Judg Ruth 1Sam 2Sam 1Kgs 2Kgs 1Chr 2Chr Ezra Neh Esth Job Ps " +
  "Prov Eccl Song Isa Jer Lam Ezek Dan Hos Joel Amos Obad Jonah Mic Nah Hab Zeph Hag Zech Mal").split(" "));

// Names that stand for a chapter of another book: the Letter of Jeremiah is Baruch 6.
const PART_BOOKS = [
  ["Letter of Jeremiah", "Bar", 6, "epjer", "letterofjeremiah", "epistleofjeremiah", "epistleofjeremy", "lje", "epj", "letjer"],
];

// "1 Esdras" means Ezra in the Douay-Rheims and Vulgate, but the Greek 1 Esdras in the KJV and
// the Septuagint (and "2 Esdras" Nehemiah, or 4 Ezra). Settled once the Bible is known.
const ESDRAS = [
  ["1esdras", "Ezra", "1Esd"], ["1esd", "Ezra", "1Esd"], ["2esdras", "Neh", "2Esd"], ["2esd", "Neh", "2Esd"],
];

function stripAccents(s) {
  return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function normalizeBookName(s) {
  let t = stripAccents(s).toLowerCase().replace(/[.']/g, " ").replace(/\s+/g, " ").trim();
  t = t.replace(/^(\d) ?(st|nd|rd|th) /, "$1 ");
  t = t.replace(/^(first|1st|i) /, "1 ").replace(/^(second|2nd|ii) /, "2 ")
    .replace(/^(third|3rd|iii) /, "3 ").replace(/^(fourth|4th|iv) /, "4 ");
  t = t.replace(/^(the )?(book of (the )?|gospel (according )?(to|of) (saint |st )?|letter (of|to) (the )?(?!jeremiah|jeremy)|epistle (of|to) (the )?(?!jeremiah|jeremy))/, "");
  t = t.replace(/^(the )/, "");
  return t.replace(/ /g, "");
}

const BOOK_ALIASES = new Map(); // normalized name -> { id, part?, alt? }
for (const id of BOOK_ORDER) {
  const b = BOOKS[id];
  BOOK_ALIASES.set(normalizeBookName(b.name), { id });
  BOOK_ALIASES.set(id.toLowerCase(), { id });
  for (const a of b.aliases) BOOK_ALIASES.set(a, { id });
}
for (const p of PART_BOOKS) {
  const part = { name: p[0], chapter: p[2] };
  BOOK_ALIASES.set(normalizeBookName(p[0]), { id: p[1], part });
  for (const a of p.slice(3)) BOOK_ALIASES.set(a, { id: p[1], part });
}
for (const [a, id, alt] of ESDRAS) BOOK_ALIASES.set(a, { id, alt });

/** Find a book from what the user typed ("1 Cor", "I Corinthians", "Sir", "Ecclesiasticus", "Génesis"). */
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
    const sig = hit.id + (hit.part ? "/" + hit.part.name : "") + (hit.alt ? "/" + hit.alt : "");
    if (found && found.sig !== sig) return null;
    found = { sig, hit };
  }
  return found ? found.hit : null;
}

/* ================================================================== */
/* 2. Bibles                                                           */
/* ================================================================== */

/*
 * Bibles the plugin quotes itself. Each is a file downloaded the first time it's used (see
 * DATA_FILES, written by tools/build_data.py) and kept in the plugin's "bibles" folder.
 * numbering: how the Bible numbers its verses (its file carries maps from the numbering you type).
 * legacy: the 0.1.0 file name in the plugin folder, still read if present.
 */
const TEXTS = [
  { code: "DRA", name: "Douay-Rheims (Challoner revision)", group: "Catholic", lang: "en", canon: "Catholic canon",
    aliases: ["DRA", "DR", "DRB", "DRC", "DOUAY", "DOUAYRHEIMS", "RHEIMS"], legacy: "dra.json", legacyScheme: "vulgate",
    bg: "DRA", step: "DRC" },
  { code: "WEBC", name: "World English Bible, Catholic Edition", group: "Catholic", lang: "en", canon: "Catholic canon",
    aliases: ["WEBC", "WEBCATHOLIC", "WEBCE"], bg: "WEB" },
  { code: "VULG", name: "Clementine Vulgate", group: "Catholic", lang: "la", script: "la", canon: "Catholic canon",
    aliases: ["VULG", "VULGATE", "VUL", "VG", "CLEM", "CLEMENTINE", "VULGATACLEMENTINA"], legacy: "vulg.json",
    legacyScheme: "vulgate", bg: "VULGATE", step: "VulgClementine" },
  { code: "KJV", name: "King James Version (1769), with Apocrypha", group: "Protestant", lang: "en",
    canon: "Protestant canon + Apocrypha", aliases: ["KJV", "AV", "KJVA", "AUTHORIZED", "AUTHORIZEDVERSION", "KINGJAMES"],
    bg: "KJV", step: "KJVA", blb: "kjv" },
  { code: "BSB", name: "Berean Standard Bible", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["BSB", "BEREAN"], step: "BSB" },
  { code: "WEB", name: "World English Bible", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["WEB", "WORLDENGLISH"], bg: "WEB", step: "WEB", blb: "web" },
  { code: "ASV", name: "American Standard Version (1901)", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["ASV"], bg: "ASV", step: "ASV", blb: "asv" },
  { code: "LSV", name: "Literal Standard Version", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["LSV"], license: "CC BY-SA 4.0" },
  { code: "YLT", name: "Young's Literal Translation (1898)", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["YLT", "YOUNG", "YOUNGS"], bg: "YLT", step: "YLT", blb: "ylt" },
  { code: "DBY", name: "Darby Translation (1890)", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["DBY", "DARBY"], bg: "DARBY", step: "Darby", blb: "dby" },
  { code: "WBS", name: "Noah Webster's Bible (1833)", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["WBS", "WEBSTER"], step: "Webster", blb: "wbt" },
  { code: "RV", name: "Revised Version (1895), with Apocrypha", group: "Protestant", lang: "en",
    canon: "Protestant canon + Apocrypha", aliases: ["RV", "ERV", "REVISEDVERSION"] },
  { code: "GNV", name: "Geneva Bible (1599)", group: "Protestant", lang: "en", canon: "Protestant canon",
    aliases: ["GNV", "GENEVA", "GB1599"], bg: "GNV" },
  { code: "TNT", name: "Tyndale New Testament (1534)", group: "Protestant", lang: "en", canon: "New Testament",
    aliases: ["TNT", "TYNDALE"] },
  { code: "JPS", name: "JPS Tanakh (1917)", group: "Jewish", lang: "en", canon: "Hebrew Bible",
    aliases: ["JPS", "JPS1917", "OJPS", "TANAKH"], step: "JPS" },
  { code: "LXXE", name: "Septuagint in English (Brenton, 1851)", group: "Orthodox / Septuagint", lang: "en",
    canon: "Old Testament (Septuagint)", aliases: ["LXXE", "LXXEN", "LXXENG", "BRENTON", "LXXENGLISH"],
    legacy: "lxxe.json", legacyScheme: "lxx", step: "Brenton" },
  { code: "LXX2012", name: "Septuagint in English, updated Brenton (2012)", group: "Orthodox / Septuagint", lang: "en",
    canon: "Old Testament (Septuagint) + 1 Esdras, Prayer of Manasseh, 3-4 Maccabees",
    aliases: ["LXX2012", "LXXUP", "UPDATEDBRENTON"] },
  { code: "LXX", name: "Septuagint (Greek), Brenton's edition", group: "Orthodox / Septuagint", lang: "grc", script: "grc",
    canon: "Old Testament (Septuagint)", aliases: ["LXX", "SEPTUAGINT", "LXXG", "LXXGREEK"], legacy: "lxx.json",
    legacyScheme: "lxx", step: "LXX" },
  { code: "WLC", name: "Hebrew Bible (Westminster Leningrad Codex)", group: "Original languages", lang: "he", script: "he",
    dir: "rtl", canon: "Hebrew Bible", aliases: ["WLC", "MT", "BHS", "MASORETIC", "OSHB"], words: "WORDS-WLC",
    step: "OHB", license: "Public domain; OSHB data CC BY 4.0" },
  { code: "SBLGNT", name: "SBL Greek New Testament (2010)", group: "Original languages", lang: "grc", script: "grc",
    canon: "New Testament", aliases: ["SBLGNT", "SBL"], step: "SBLG", license: "CC BY 4.0" },
  { code: "BYZ", name: "Byzantine Text (Robinson-Pierpont 2018)", group: "Original languages", lang: "grc", script: "grc",
    canon: "New Testament", aliases: ["BYZ", "RP", "RP2018", "MAJORITY", "MAJORITYTEXT", "BYZANTINE"], words: "WORDS-BYZ",
    step: "Byz" },
  { code: "TR", name: "Textus Receptus", group: "Original languages", lang: "grc", script: "grc", canon: "New Testament",
    aliases: ["TR", "TEXTUSRECEPTUS", "SCRIVENER"], step: "TR" },
  { code: "NA1904", name: "Nestle 1904", group: "Original languages", lang: "grc", script: "grc", canon: "New Testament",
    aliases: ["NA1904", "NESTLE", "NESTLE1904"], words: "WORDS-NA1904" },
  { code: "WH", name: "Westcott-Hort (1881), unaccented", group: "Original languages", lang: "grc", script: "grc",
    canon: "New Testament", aliases: ["WH", "WESTCOTTHORT", "WESTCOTT"] },
  { code: "TISCH", name: "Tischendorf, 8th edition", group: "Original languages", lang: "grc", script: "grc",
    canon: "New Testament", aliases: ["TISCH", "TISCHENDORF"], step: "Tisch" },
];
for (const t of TEXTS) t.kind = "text";
const GREEK_NT = ["SBLGNT", "BYZ", "TR", "NA1904", "WH", "TISCH"];
const GROUPS = ["Catholic", "Protestant", "Jewish", "Orthodox / Septuagint", "Original languages"];

/* BEGIN GENERATED CATALOG */
const DATA_TAG = "bibles-1";
const DATA_FILES = {
  "ASV": { file: "asv.json", rev: 1, gz: 1220472, raw: 4230557, sha: "7e904dd6fd5303668fa263cfbedcfac0ff2e49cab9fa305dbbf57c875c48e4e0", shaRaw: "59dea751d522e3818009a389448f2503939cc770b8abe843bec48d738c5fe3c3" },
  "BSB": { file: "bsb.json", rev: 1, gz: 1223292, raw: 3963333, sha: "f06e19e3a8c0bb35842e6de9d5f46f92ad226d3a7c315c0ee7f03b3529a6f424", shaRaw: "4b70e35c776f2bbddd95a2257c343cde6fe7bf175531ece4391540936e562991" },
  "BYZ": { file: "byz.json", rev: 1, gz: 404923, raw: 1704259, sha: "5ad685d5f822ea84b92267a679bef076b19a27523d2bce838aa8f2e925e20e12", shaRaw: "bf32aab9b65d6093757ba18564dfc099225597a24d37ec4d14e884d77e2498c5" },
  "DBY": { file: "dby.json", rev: 1, gz: 1214172, raw: 4171930, sha: "ea3f0cfee6fa1147aab96babf75e24374db903bfe60bf50bf756cdf326abff44", shaRaw: "3ec042133c427e0449c01eb480c38f21cad4539350cd428f29335160c56151c8" },
  "DRA": { file: "dra.json", rev: 1, gz: 1414919, raw: 4766589, sha: "fddb6ab3ec4d6a993ab15602e488c14fd9d2d7f1cd664295e568b859828f38b2", shaRaw: "001198843e6aaf490857513ab24ef51207cca51affed68722a2941e03575f444" },
  "GNV": { file: "gnv.json", rev: 1, gz: 1248426, raw: 4264543, sha: "78efd8ea8374558de81c648ffa9acdacf593e6d987d3d835cc5376e2e7f99a02", shaRaw: "b9f5df6de6b522f7ae0efb73ae1b026630026b0698fe5cdb8eb8665c644a5b85" },
  "JPS": { file: "jps.json", rev: 1, gz: 929480, raw: 3272517, sha: "6484ec8b8b3d82ca19ce20f59622be3b039b182a610523f192d627b31c0d8df4", shaRaw: "17562b38007f6c9d53d59b66f50d30e92fcd42dd88445c4944581fcab847ce37" },
  "KJV": { file: "kjv.json", rev: 1, gz: 1470535, raw: 5002655, sha: "8081862ff96d0f08f8f65f014e4a589bd6f9700a7f5cd6a13f26ce8ff5a86660", shaRaw: "afee461b4bab943c00ec0d74e9c0877f29afeb65ee999725126502a93c0b4bc5" },
  "LEXICON": { file: "lexicon.json", rev: 1, gz: 1080599, raw: 3237229, sha: "7abe1506cad41bf033c465b120c2d3a4d4898964612ee45567872f53a12f6834", shaRaw: "f427c97ef652d368ea4febce2b28560a4e80387525025fb721cdaf5d2b1c6e88" },
  "LSV": { file: "lsv.json", rev: 1, gz: 1193190, raw: 4165297, sha: "14de66576a03890faeda2785bd1d3f7551106ead96aae285e20aea2f937ff75c", shaRaw: "929088d9efec4ef11815223c3c316a7244488641bea31a340adf1baeb2a24f55" },
  "LXX": { file: "lxx.json", rev: 1, gz: 1471560, raw: 6760139, sha: "8fde29567f3f7d91618f8cc8ab8a1db88705a1cc7dd69cbb015484f16cdff98a", shaRaw: "f775b02a0b5534b043c14ddae3616ba99782f2a052a765a2bd10cb9e5fc0d8ed" },
  "LXX2012": { file: "lxx2012.json", rev: 1, gz: 1170574, raw: 4025900, sha: "91de9c656675adecffc16a259017faad111c2eb201dcf6cf26b1bddbc8157602", shaRaw: "e011016a8603f6081e72d639415bb50b6ed74f001f0c24a5fcda6e9f4b22cbb7" },
  "LXXE": { file: "lxxe.json", rev: 1, gz: 1113503, raw: 3857571, sha: "4b8a2bae11f92228d630bfd43c3ceecf9940b79c0da414108a9ec3ef60855689", shaRaw: "bf26ed6ffd0e012285261937d560d3f2167259b6b31f5ba15fd701fba026df34" },
  "NA1904": { file: "na1904.json", rev: 1, gz: 400831, raw: 1716173, sha: "97038506aaa09f611e0aa62552c227084712f2433f56f7583bb108407ff5f583", shaRaw: "4024c2732b9f5647dc945f81f1ed2b64caf970193ad767fabf5d041abc06b533" },
  "RV": { file: "rv.json", rev: 1, gz: 1472844, raw: 5035430, sha: "c5cf115376f3b0be733c2e139c5457f89b6b3dafb9a4c39e210841847e43f2f6", shaRaw: "822ef3f6d171c55e77da505266dc55762744f8dd4f4bef42ebbdb04bc31c98a8" },
  "SBLGNT": { file: "sblgnt.json", rev: 1, gz: 399081, raw: 1672775, sha: "b9474c9cc7a30448e5a4dc340c8faa9adbcee79b3eabe56a4bd0b270ef90c4e3", shaRaw: "350a332498ba4551bfbeda1f7dbe1562d422ba9a95ca45a3d2af813a79bf11a2" },
  "TISCH": { file: "tisch.json", rev: 1, gz: 396163, raw: 1674460, sha: "59473ec8675d1e45f7b061f212dc6b738d5304cabf65e65622f5367b8329bf7d", shaRaw: "5c9f190a3d83cfed42d7ed315d9894274cd97f764b3aa0f3dbd04aeab8950bd3" },
  "TNT": { file: "tnt.json", rev: 1, gz: 306040, raw: 970885, sha: "f406d8e61eb84f31fd944980f4632b16776bb6230e5731e7eb2ee46cb906d5e3", shaRaw: "178baab5acf6bdeff806cf64b328330a73d0cdd481198436cf05314a7ad2175e" },
  "TR": { file: "tr.json", rev: 1, gz: 406316, raw: 1706381, sha: "74b9481df43ec01fa9e980c355ea4379bdc206b25154feba5c5ae3bf5edd33c8", shaRaw: "e431b7e21fa93979a98f9f71314a579491a27e77a501e17ecc6c9de099dc95b0" },
  "VULG": { file: "vulg.json", rev: 1, gz: 1392552, raw: 4159661, sha: "b4f3c8756acfb7c94bf0f505090ef13f33e530351a699a2551a2b67b439c5cf9", shaRaw: "7e6cbe02e508e5c747bf0d358e326fe705dab2608c6aa575e4f69c9edc376b7f" },
  "WBS": { file: "wbs.json", rev: 1, gz: 1216276, raw: 4189956, sha: "775300136ab00a6c1e1534c95728ccac35bc9faf3a21e656507d4079b9a5ad1c", shaRaw: "ab8c91e5a77a8d8675d938ad4824462b0cff5f03af040aae99651391a70300d5" },
  "WEB": { file: "web.json", rev: 1, gz: 1209387, raw: 4115790, sha: "efa6d3c9625cfeb80eb0ec3db1a036dd1d5f8e2e8e01821c4edcaa588fd77668", shaRaw: "f4d28aee5b62e806268fa03b91caae13c8f7dbd48a79f8bc2edcdbe00c3e1c97" },
  "WEBC": { file: "webc.json", rev: 1, gz: 1398627, raw: 4698088, sha: "a64edb1060e4021450921b11168dd938db58a79a0f7a9618034465115dca39e8", shaRaw: "11a7a5fe51a58874798a36bae75e218d1255ba11029842b7e2f055d3511ae27d" },
  "WH": { file: "wh.json", rev: 1, gz: 327878, raw: 1512341, sha: "81804c09970c709e1a6322be104ac43e72c373c99836b1fe5f0fe1a2d2875574", shaRaw: "ce73ce05c8d59b95f4f6b8c134cd82759d47f4afc02d424e295086085658f4eb" },
  "WLC": { file: "wlc.json", rev: 1, gz: 1321640, raw: 5426058, sha: "bd317d3a85d0bd359590989e0d69f1f5690965138326d88a506cabdac3bc1ab2", shaRaw: "a9e4bd73d165a38ddc496d3117e972418c246c44dce1a1745455e225ae4f2893" },
  "WORDS-BYZ": { file: "words-byz.json", rev: 1, gz: 748532, raw: 4368779, sha: "16b6bceeeb71eea52f32b526222b4308307b3abc750a759511a1ecf7d24b1efa", shaRaw: "ad1273db999b9dc14c2643adc22a5a79dffea614bf92747c37a458c1b279df51" },
  "WORDS-NA1904": { file: "words-na1904.json", rev: 1, gz: 1127550, raw: 5591498, sha: "801df7b355990d7ef0a8de85076baecfbc53d1629080d12e473e78a760bf52ab", shaRaw: "96b39749d7a3f479c9f99907dab1b2bf07014a2ecde5414d4c5ccd255c9dfce7" },
  "WORDS-WLC": { file: "words-wlc.json", rev: 1, gz: 2474153, raw: 11955319, sha: "aca8b655edd3795445551f5941a9db71845f9b1ef00fb6bd914ab9ee4184dd61", shaRaw: "ee8c60c0b95541eb286d0a92293e1109fa451606ddf4530c26342015582a422a" },
  "YLT": { file: "ylt.json", rev: 1, gz: 1215462, raw: 4230765, sha: "3e6fa03f3c331cd4914e9396496687e5c1dd5a567101d6e0215ebbc4d05d1ba0", shaRaw: "b2611cc4b62cae2a82864b7eb5d7105785dc5f4fc74aec0c0eb7ee5ee08b6c0a" },
};
/* END GENERATED CATALOG */

function usccbLink(bookId, chapter) {
  const b = BOOKS[bookId];
  const slug = b.name.toLowerCase().replace(/ /g, "");
  return `https://bible.usccb.org/bible/${slug}/${chapter}`;
}

// Translations under copyright that no service lets an app fetch: the plugin makes an empty quote
// for you to paste the verse into, links to a site that has it, and remembers what you paste.
const PASTE = [
  { code: "NABRE", name: "New American Bible, Revised Edition", site: "USCCB", aliases: ["NABRE", "NAB", "NABR", "NABRE2011"],
    link: (ref) => usccbLink(ref.book, ref.chapter) },
  { code: "NRSV-CE", name: "New Revised Standard Version, Catholic Edition", site: "Bible Gateway", bg: "NRSVCE",
    aliases: ["NRSVCE", "NRSVC", "NRSVCATHOLIC"] },
  { code: "ESV-CE", name: "English Standard Version, Catholic Edition", aliases: ["ESVCE", "ESVC", "ESVCATHOLIC"] },
  { code: "RSV2CE", name: "Revised Standard Version, Second Catholic Edition", aliases: ["RSV2CE", "RSVCE2", "IGNATIUS"] },
  { code: "NJB", name: "New Jerusalem Bible", aliases: ["NJB"] },
  { code: "ESV", name: "English Standard Version", site: "Bible Gateway", bg: "ESV", aliases: ["ESV"] },
  { code: "NIV", name: "New International Version", site: "Bible Gateway", bg: "NIV", aliases: ["NIV", "NIV2011"] },
  { code: "NASB", name: "New American Standard Bible", site: "Bible Gateway", bg: "NASB", aliases: ["NASB", "NASB2020", "NASB1995"] },
  { code: "NKJV", name: "New King James Version", site: "Bible Gateway", bg: "NKJV", aliases: ["NKJV"] },
  { code: "CSB", name: "Christian Standard Bible", site: "Bible Gateway", bg: "CSB", aliases: ["CSB", "HCSB"] },
  { code: "NRSV", name: "New Revised Standard Version (Updated Edition)", site: "Bible Gateway", bg: "NRSVUE",
    aliases: ["NRSV", "NRSVUE"] },
  { code: "NLT", name: "New Living Translation", site: "Bible Gateway", bg: "NLT", aliases: ["NLT"] },
];
for (const t of PASTE) {
  t.kind = "paste";
  if (!t.link && t.bg) t.link = (ref) => `https://www.biblegateway.com/passage/?search=${encodeURIComponent(ref.display)}&version=${t.bg}`;
}

const TRANSLATIONS = {};
const TRANSLATION_ALIASES = new Map();
for (const t of [...TEXTS, ...PASTE]) {
  TRANSLATIONS[t.code] = t;
  for (const a of t.aliases) TRANSLATION_ALIASES.set(a, t.code);
}
// Names for a language: the Bible depends on the testament.
const LANGUAGE_ALIASES = {
  GREEK: { ot: "LXX", nt: "SBLGNT" }, GRC: { ot: "LXX", nt: "SBLGNT" }, HEBREW: { ot: "WLC", nt: null },
  LATIN: { ot: "VULG", nt: "VULG" },
};

/**
 * "nrsvce" -> the NRSV-CE entry. bookId settles "Greek" (Septuagint or Greek New Testament).
 * Unknown but plausible codes ("RSV2CE") become paste-only translations when allowUnknown.
 */
function findTranslation(text, allowUnknown, bookId) {
  const key = String(text).toUpperCase().replace(/[^A-Z0-9]/g, "");
  if (!key) return null;
  const code = TRANSLATION_ALIASES.get(key);
  if (code) return TRANSLATIONS[code];
  const lang = LANGUAGE_ALIASES[key];
  if (lang) {
    const c = bookId && isNT(bookId) ? lang.nt : lang.ot;
    return c ? TRANSLATIONS[c] : null;
  }
  if (allowUnknown && /^[A-Za-z][A-Za-z0-9-]{1,11}$/.test(String(text).trim())) {
    const c = String(text).trim().toUpperCase();
    return { code: c, name: c, aliases: [], kind: "paste" };
  }
  return null;
}

// Links for the reference in a quote's title
const BLB_BOOKS = { Gen: "gen", Exod: "exo", Lev: "lev", Num: "num", Deut: "deu", Josh: "jos", Judg: "jdg", Ruth: "rth",
  "1Sam": "1sa", "2Sam": "2sa", "1Kgs": "1ki", "2Kgs": "2ki", "1Chr": "1ch", "2Chr": "2ch", Ezra: "ezr", Neh: "neh",
  Esth: "est", Job: "job", Ps: "psa", Prov: "pro", Eccl: "ecc", Song: "sng", Isa: "isa", Jer: "jer", Lam: "lam",
  Ezek: "eze", Dan: "dan", Hos: "hos", Joel: "joe", Amos: "amo", Obad: "oba", Jonah: "jon", Mic: "mic", Nah: "nah",
  Hab: "hab", Zeph: "zep", Hag: "hag", Zech: "zec", Mal: "mal", Matt: "mat", Mark: "mar", Luke: "luk", John: "jhn",
  Acts: "act", Rom: "rom", "1Cor": "1co", "2Cor": "2co", Gal: "gal", Eph: "eph", Phil: "phl", Col: "col",
  "1Thess": "1th", "2Thess": "2th", "1Tim": "1ti", "2Tim": "2ti", Titus: "tit", Phlm: "phm", Heb: "heb", Jas: "jas",
  "1Pet": "1pe", "2Pet": "2pe", "1John": "1jo", "2John": "2jo", "3John": "3jo", Jude: "jde", Rev: "rev" };
const LINK_TARGETS = {
  none: "No link",
  biblegateway: "Bible Gateway",
  stepbible: "STEPBible",
  biblehub: "Bible Hub",
  blb: "Blue Letter Bible",
  usccb: "USCCB (Catholic books, by chapter)",
  wikilink: "A note for the chapter, as [[John 3]]",
};

/** first = { book, chapter, verse, display } of the reference's first passage. Returns a URL, a [[wikilink]] or null. */
function linkFor(target, first, tr) {
  const b = BOOKS[first.book];
  const c = first.chapter;
  const v = first.verse;
  switch (target) {
    case "biblegateway":
      return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(first.display)}` + (tr && tr.bg ? `&version=${tr.bg}` : "");
    case "stepbible": {
      const q = [tr && tr.step ? `version=${tr.step}` : "", `reference=${first.book}.${c}${v ? "." + v : ""}`].filter(Boolean).join("|");
      return `https://www.stepbible.org/?q=${encodeURIComponent(q)}`;
    }
    case "biblehub": {
      if (!BLB_BOOKS[first.book]) return null;
      const slug = b.name.toLowerCase().replace(/ /g, "_").replace("song_of_songs", "songs");
      return v ? `https://biblehub.com/${slug}/${c}-${v}.htm` : `https://biblehub.com/kjv/${slug}/${c}.htm`;
    }
    case "blb":
      if (!BLB_BOOKS[first.book]) return null;
      return `https://www.blueletterbible.org/${(tr && tr.blb) || "kjv"}/${BLB_BOOKS[first.book]}/${c}/${v || 1}/`;
    case "usccb":
      if (HEBREW_BIBLE.has(first.book) || isNT(first.book) || ["Tob", "Jdt", "Wis", "Sir", "Bar", "1Macc", "2Macc"].includes(first.book)) {
        return usccbLink(first.book, c);
      }
      return null;
    case "wikilink":
      return `[[${b.name === "Psalms" ? "Psalm" : b.name} ${c}|${first.display}]]`;
    default:
      return null;
  }
}

/* ================================================================== */
/* 3. Reference parser                                                 */
/* ================================================================== */

/*
 * parseReference("John 3:16-18, 20; 4:1") ->
 *   { parts: [{ book, part, alt, display, nums, segments: [{c1, v1, c2, v2}] }], display: "John 3:16–18, 20; 4:1" }
 * v1/v2 are null for whole chapters; v2 is -1 for "to the end of the chapter" (16ff).
 * Returns null if the text isn't a Bible reference.
 */
function parseReference(input) {
  let s = String(input).replace(/[‐-―−]/g, "-").replace(/\s+/g, " ").trim();
  if (!s || s.length > 120) return null;
  s = s.replace(/(\d)\s*\.\s*(\d)/g, "$1:$2"); // John 3.16
  s = s.replace(/(\d)[abc]\b/g, "$1"); // John 3:16a
  s = s.replace(/(\d)\s*(ff?)\b\.?/g, "$1$2"); // John 3:16 ff.
  s = s.replace(/\s*:\s*/g, ":").replace(/\s*-\s*/g, "-").replace(/\s*,\s*/g, ",");
  const pieces = s.split(";").map((p) => p.trim()).filter(Boolean);
  if (!pieces.length) return null;
  const parts = [];
  let book = null;
  for (const piece of pieces) {
    let nums;
    const numeric = /^\d[\d:,\-f]*$/.test(piece);
    if (numeric) {
      if (!book) return null;
      nums = piece;
    } else {
      const m = piece.match(/^(\d?)\s*([^\d]+?)\s*(\d[\d:,\-f]*)?$/);
      if (!m) return null;
      const found = findBook((m[1] ? m[1] + " " : "") + m[2]);
      if (!found) return null;
      book = found;
      nums = m[3] || "";
    }
    const single = !!book.part || BOOKS[book.id].chapters === 1;
    const segments = parseNumbers(nums, single);
    if (!segments) return null;
    if (book.part) for (const sg of segments) { sg.c1 = book.part.chapter; sg.c2 = book.part.chapter; }
    parts.push({ book: book.id, part: book.part || null, alt: book.alt || null, newBook: !numeric, nums, segments });
  }
  return finishReference(parts);
}

function finishReference(parts) {
  for (const p of parts) p.display = formatPartDisplay(p);
  const display = parts.map((p, i) => (i > 0 && !p.newBook && p.book === parts[i - 1].book && p.part === parts[i - 1].part
    ? prettyNumbers(p.nums) : p.display)).join("; ");
  return { parts, display };
}

/** "1 Esdras" -> Ezra (Douay-Rheims, Vulgate) or 1 Esdras (KJV, Septuagint). esdras: "auto" | "hebrew" | "greek". */
function settleEsdras(ref, tr, esdras) {
  if (!ref.parts.some((p) => p.alt)) return ref;
  const vulgate = tr && (tr.code === "DRA" || tr.code === "VULG");
  const greek = esdras === "greek" || (esdras !== "hebrew" && !vulgate);
  const parts = ref.parts.map((p) => (p.alt ? Object.assign({}, p, { book: greek ? p.alt : p.book, alt: null }) : p));
  return finishReference(parts);
}

function parseNumbers(nums, single) {
  if (!nums) return single ? [{ c1: 1, v1: null, c2: 1, v2: null }] : null;
  const items = nums.split(",").filter(Boolean);
  const segs = [];
  let chap = null;
  for (const item of items) {
    const r = item.match(/^(\d{1,3})(?::(\d{1,3}))?(?:(ff?)|-(\d{1,3})(?::(\d{1,3}))?)?$/);
    if (!r) return null;
    const a = +r[1];
    const b = r[2] !== undefined ? +r[2] : null;
    const f = r[3] || null;
    const c = r[4] !== undefined ? +r[4] : null;
    const d = r[5] !== undefined ? +r[5] : null;
    let seg;
    if (single) {
      // Jude 3, Jude 1:3, Jude 3-5, Susanna 1:5-9, Jude 3ff
      if (b !== null && a !== 1) return null;
      if (d !== null && c !== 1) return null;
      const v1 = b !== null ? b : a;
      const v2 = f === "ff" ? -1 : f === "f" ? v1 + 1 : d !== null ? d : c !== null ? c : v1;
      seg = { c1: 1, v1, c2: 1, v2 };
    } else if (b !== null) {
      chap = a;
      if (f) seg = { c1: a, v1: b, c2: a, v2: f === "ff" ? -1 : b + 1 };
      else if (d !== null) seg = { c1: a, v1: b, c2: c, v2: d };
      else seg = { c1: a, v1: b, c2: a, v2: c !== null ? c : b };
    } else if (chap !== null) {
      // a verse (or verses) in the chapter named earlier: John 3:16,18 / 3:16,18-20 / 3:36-4:2
      if (f) seg = { c1: chap, v1: a, c2: chap, v2: f === "ff" ? -1 : a + 1 };
      else if (d !== null) { seg = { c1: chap, v1: a, c2: c, v2: d }; chap = c; }
      else seg = { c1: chap, v1: a, c2: chap, v2: c !== null ? c : a };
    } else if (f) {
      return null; // "John 3ff"
    } else if (d !== null) {
      seg = { c1: a, v1: 1, c2: c, v2: d };
      chap = c;
    } else {
      seg = { c1: a, v1: null, c2: c !== null ? c : a, v2: null };
    }
    if (seg.c1 < 1 || seg.c2 < seg.c1 || (seg.v1 !== null && seg.v1 < 1)) return null;
    if (seg.c1 === seg.c2 && seg.v1 !== null && seg.v2 !== -1 && seg.v2 < seg.v1) return null;
    if (seg.c2 - seg.c1 > 150) return null;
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

/** The first passage of a reference, for links: { book, chapter, verse, display }. */
function firstPassage(ref) {
  const p = ref.parts[0];
  const s = p.segments[0];
  return { book: p.book, chapter: s.c1, verse: s.v1, display: ref.display };
}

/*
 * Split the text inside backticks into a reference and what to quote it from:
 *   John 3:16             default Bible            mode "single"
 *   John 3:16 (KJV)       one Bible                mode "single"
 *   John 1:1 (SBLGNT, KJV) side by side            mode "parallel"  (also + | /)
 *   John 1:18 (compare)   Greek editions compared  mode "compare"   (compare: BYZ, TR / SBLGNT vs TR vs WH)
 *   John 1:1 (interlinear) word by word            mode "interlinear" (NA1904 interlinear / WLC words)
 * Returns { ref, mode, translations: [...] } or null. translations is empty for "compare" with
 * the default set and for "interlinear" with the default text; the plugin fills those in.
 */
function parseRequest(text, settings) {
  const s = settings || {};
  const t = String(text).trim();
  let refText = t;
  let inner = null;
  const paren = t.match(/^(.*?)\s*\(([^()]+)\)$/);
  if (paren) {
    refText = paren[1];
    inner = paren[2].trim();
  } else {
    const tail = t.match(/^(.*\d(?:ff?)?)\s+([A-Za-z][A-Za-z0-9-]*)$/);
    if (tail && findTranslation(tail[2], false)) {
      refText = tail[1];
      inner = tail[2];
    }
  }
  let ref = parseReference(refText);
  if (!ref) return null;
  const firstBook = ref.parts[0].book;
  const find = (code, allowUnknown) => findTranslation(code, allowUnknown, firstBook);
  let mode = "single";
  let translations = [];
  if (inner) {
    let m;
    if ((m = inner.match(/^compare(?:\s*:\s*(.+))?$/i))) {
      mode = "compare";
      if (m[1]) translations = m[1].split(/\s*[,+|/]\s*/).map((c) => find(c, false));
    } else if (/\bvs\.?\s/i.test(inner)) {
      mode = "compare";
      translations = inner.split(/\s+vs\.?\s+|\s*[,+|/]\s*/i).map((c) => find(c, false));
    } else if ((m = inner.match(/^(?:(\S+)\s+)?(interlinear|words|word study)$/i))) {
      mode = "interlinear";
      if (m[1]) translations = [find(m[1], false)];
    } else {
      const codes = inner.split(/\s*[,+|/]\s*/).filter(Boolean);
      if (codes.length > 1) {
        mode = "parallel";
        translations = codes.map((c) => find(c, false));
      } else {
        translations = [find(codes[0], true)];
      }
    }
    if (translations.some((x) => !x)) return null;
  } else {
    const d = find(s.defaultTranslation || "DRA", false);
    translations = [d || TRANSLATIONS.DRA];
  }
  ref = settleEsdras(ref, translations[0], s.esdras);
  return { ref, mode, translations };
}

/* ================================================================== */
/* 4. Looking up verses                                                */
/* ================================================================== */

class RefError extends Error {}

const MAX_VERSES = 500;

/*
 * A Bible file (format 2) carries maps from each numbering you can type ("eng" = KJV/English,
 * "heb" = Hebrew/NABRE, "vul" = Douay-Rheims/Vulgate) to its own numbering:
 *   maps[n][book][chapter] = [[hs, len, vc, vs, book?], ...]
 * Typed verse v of a listed chapter is in every run with hs <= v < hs+len, at the Bible's verse
 * vs+(v-hs) of chapter vc (of another book, if given). Chapters not listed are numbered alike.
 */
function typedChapter(data, numbering, book, c) {
  const runs = data.maps && data.maps[numbering] && data.maps[numbering][book] && data.maps[numbering][book][c];
  if (runs) {
    let count = 0;
    for (const r of runs) count = Math.max(count, r[0] + r[1] - 1);
    return {
      count,
      at: (v) => {
        const out = [];
        for (const r of runs) if (v >= r[0] && v < r[0] + r[1]) out.push({ book: r[4] || book, c: r[2], v: r[3] + v - r[0] });
        return out;
      },
    };
  }
  const ch = data.books[book] && data.books[book][c - 1];
  if (!ch || !ch.length) return null;
  return { count: ch.length, at: (v) => (v <= ch.length ? [{ book, c, v }] : []) };
}

function verseText(data, a) {
  const b = data.books[a.book];
  const ch = b && b[a.c - 1];
  return (ch && ch[a.v - 1]) || "";
}

function missingBookError(data, label, where, name) {
  const books = Object.keys(data.books);
  const hasNT = books.some(isNT);
  const hasOT = books.some((b) => !isNT(b));
  if (isNT(label.id) && !hasNT) return new RefError(`The ${name} has only the Old Testament; ${label.name} isn't in it.`);
  if (!isNT(label.id) && !hasOT) return new RefError(`The ${name} has only the New Testament; ${label.name} isn't in it.`);
  return new RefError(`${label.name} isn't${where}.`);
}

/**
 * Every verse of a reference: [{ book, c, v, text, tb, tc, tv }] (book/c/v in the Bible's own
 * numbering; tb/tc/tv as typed). opts: { numbering: "eng"|"heb"|"vul", name, legacyScheme }.
 * The array's .notes lists where the Bible's numbering differs from what was typed, e.g. ["Ps 22:1–6"].
 */
function lookupVerses(ref, data, opts) {
  if (data.format !== 2) return lookupLegacy(ref, data, opts);
  const out = [];
  out.notes = [];
  const seen = new Set();
  const name = opts.name || "";
  const where = name ? ` in the ${name}` : "";
  for (const p of ref.parts) {
    const b = BOOKS[p.book];
    const label = p.part ? p.part.name : b.name;
    const first = out.length;
    for (const seg of p.segments) {
      for (let c = seg.c1; c <= seg.c2; c++) {
        const chName = p.part || b.chapters === 1 ? label : `${p.book === "Ps" ? "Psalm" : label} ${c}`;
        const tc = typedChapter(data, opts.numbering, p.book, c);
        if (!tc) {
          if (!data.books[p.book] && !(data.maps && Object.values(data.maps).some((m) => m[p.book]))) {
            throw missingBookError(data, { id: p.book, name: label }, where, name);
          }
          const n = data.books[p.book] ? data.books[p.book].length : 0;
          if (c > n && n) throw new RefError(`${label} has only ${n} chapters${where}.`);
          throw new RefError(`${chName} isn't${where}.`);
        }
        const start = c === seg.c1 && seg.v1 !== null ? seg.v1 : 1;
        let end = c === seg.c2 && seg.v2 !== null ? seg.v2 : tc.count;
        if (end === -1) end = tc.count;
        if (start > tc.count || end > tc.count) throw new RefError(`${chName} has only ${tc.count} verses${where}.`);
        if (out.length + (end - start + 1) > MAX_VERSES) {
          throw new RefError(`That's more than ${MAX_VERSES} verses; quote at most ${MAX_VERSES} at once.`);
        }
        for (let hv = start; hv <= end; hv++) {
          let any = false;
          for (const a of tc.at(hv)) {
            const text = verseText(data, a);
            if (!text) continue;
            any = true;
            const key = `${a.book} ${a.c}:${a.v}`;
            if (seen.has(key)) continue;
            seen.add(key);
            out.push({ book: a.book, c: a.c, v: a.v, text, tb: p.book, tc: c, tv: hv });
          }
          if (!any && start === end) {
            // Nothing matches this verse in the Bible's numbering (Tobit 1:1 in the Vulgate-based
            // Douay-Rheims, whose Tobit is a different text): quote its own verse of that number.
            // Only in the deuterocanonical books, where the texts themselves differ.
            const own = { book: p.book, c, v: hv };
            const text = HEBREW_BIBLE.has(p.book) || isNT(p.book) ? "" : verseText(data, own);
            if (!text) throw new RefError(`${chName}:${hv} isn't${where}.`);
            seen.add(`${p.book} ${c}:${hv}`);
            out.push(Object.assign(own, { text, tb: p.book, tc: c, tv: hv }));
          }
        }
      }
    }
    const mine = out.slice(first);
    if (mine.some((x) => x.book !== x.tb || x.c !== x.tc || x.v !== x.tv)) out.notes.push(compactVerses(mine, true));
  }
  if (!out.length) throw new RefError(`That passage isn't${where}.`);
  return out;
}

/** [{book, c, v}] -> "22:1–6" / "Ps 113:9–26; 114:1" / "Dan 13:5" (with book ids when withBook). */
function compactVerses(verses, withBook) {
  const runs = [];
  for (const x of verses) {
    const r = runs[runs.length - 1];
    if (r && r.book === x.book && r.c === x.c && x.v === r.v2 + 1) r.v2 = x.v;
    else runs.push({ book: x.book, c: x.c, v1: x.v, v2: x.v });
  }
  const out = [];
  let lastC = null;
  let lastB = null;
  for (const r of runs) {
    const vs = r.v1 === r.v2 ? `${r.v1}` : `${r.v1}–${r.v2}`;
    if (r.c === lastC && r.book === lastB) out[out.length - 1] += `, ${vs}`;
    else out.push((withBook && r.book !== lastB ? `${r.book.replace(/^(\d)/, "$1 ")} ` : "") + `${r.c}:${vs}`);
    lastC = r.c;
    lastB = r.book;
  }
  return out.join("; ");
}

/* --- 0.1.0 files (no verse maps): Psalm and Jeremiah numbering by rule ------------------------ */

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
      { vc: 30, hs: 1, vs: 17, len: 6 }, { vc: 30, hs: 7, vs: 1, len: 16 }, { vc: 30, hs: 23, vs: 29, len: 5 },
      { vc: 30, hs: 28, vs: 23, len: 6 }, { vc: 25, hs: 34, vs: 15, len: 6 },
    ];
  }
  if (h === 50) return whole(27);
  if (h === 51) return whole(28);
  return whole(h);
}

const LEGACY_PARTS = { PrAz: { book: "Dan", chapter: 3, offset: 23, len: 67 }, Sus: { book: "Dan", chapter: 13, offset: 0 },
  Bel: { book: "Dan", chapter: 14, offset: 0 } };

function lookupLegacy(ref, data, opts) {
  const out = [];
  out.notes = [];
  const name = opts.name || "";
  const where = name ? ` in the ${name}` : "";
  const scheme = opts.legacyScheme;
  for (const p of ref.parts) {
    const lp = LEGACY_PARTS[p.book];
    const bookId = lp ? lp.book : p.book;
    const b = BOOKS[p.book];
    const label = p.part ? p.part.name : b.name;
    if (!data.books[bookId]) throw missingBookError(data, { id: p.book, name: label }, where, name);
    const first = out.length;
    for (const seg of p.segments) {
      for (let c = seg.c1; c <= seg.c2; c++) {
        const chName = lp || p.part ? label : `${p.book === "Ps" ? "Psalm" : label} ${c}`;
        let pieces;
        if (lp) pieces = [{ vc: lp.chapter, hs: 1, vs: 1 + lp.offset, len: lp.len || null }];
        else if (p.book === "Ps" && opts.numbering !== "vul") pieces = psalmPieces(c);
        else if (p.book === "Jer" && scheme === "lxx") pieces = jerPiecesLxx(c);
        else pieces = [{ vc: c, hs: 1, vs: 1, len: null }];
        let count = 0;
        for (const pc of pieces) {
          const ch = data.books[bookId][pc.vc - 1];
          if (!ch || !ch.length) {
            const n = data.books[bookId].length;
            if (c > n) throw new RefError(`${label} has only ${n} chapters${where}.`);
            throw new RefError(`${chName} isn't${where}.`);
          }
          pc.n = pc.len !== null ? pc.len : ch.length - pc.vs + 1;
          count = Math.max(count, pc.hs + pc.n - 1);
        }
        const start = c === seg.c1 && seg.v1 !== null ? seg.v1 : 1;
        let end = c === seg.c2 && seg.v2 !== null ? seg.v2 : count;
        if (end === -1) end = count;
        if (start > count || end > count) throw new RefError(`${chName} has only ${count} verses${where}.`);
        if (out.length + (end - start + 1) > MAX_VERSES) throw new RefError(`That's more than ${MAX_VERSES} verses; quote at most ${MAX_VERSES} at once.`);
        for (let hv = start; hv <= end; hv++) {
          const pc = pieces.find((x) => hv >= x.hs && hv < x.hs + x.n);
          const v = pc ? pc.vs + (hv - pc.hs) : 0;
          const text = pc ? data.books[bookId][pc.vc - 1][v - 1] : "";
          if (!text) {
            if (start === end) throw new RefError(`${chName}:${hv} isn't${where}.`);
            continue;
          }
          out.push({ book: bookId, c: pc.vc, v, text, tb: p.book, tc: c, tv: hv });
        }
      }
    }
    const mine = out.slice(first);
    if (mine.some((x) => x.book !== x.tb || x.c !== x.tc)) out.notes.push(compactVerses(mine, true));
  }
  if (!out.length) throw new RefError(`That passage isn't${where}.`);
  return out;
}

/* ================================================================== */
/* 5. Formatting quotes                                                */
/* ================================================================== */

const SUPERSCRIPT = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹", ":": "·" };
function toSuperscript(label) {
  return String(label).replace(/[0-9:]/g, (ch) => SUPERSCRIPT[ch]);
}

// Hebrew: cantillation marks (accents), and vowel points
const HEB_ACCENTS = /[֑-ֽֿ֯]/g;
const HEB_VOWELS = /[ְ-ׇּׁׂׅׄ]/g;
function hebrewMarks(text, keep) {
  if (keep === "vowels") return text.replace(HEB_ACCENTS, "");
  if (keep === "consonants") return text.replace(HEB_ACCENTS, "").replace(HEB_VOWELS, "");
  return text;
}
const RLI = "⁧";
const PDI = "⁩";

/** Each verse's text, prepared for the note: Hebrew marks as set. */
function prepareText(text, tr, s) {
  if (tr && tr.lang === "he") return hebrewMarks(text, s.hebrewMarks);
  return text;
}

function verseLabel(x, prev, multiChapter) {
  return multiChapter && (!prev || prev.c !== x.c) ? `${x.c}:${x.v}` : `${x.v}`;
}

function verseLines(verses, s, inline, tr) {
  const showNums = !inline && s.verseNumbers !== "none" && (verses.length > 1 || s.numberSingleVerse);
  const multiChapter = verses.some((x) => x.c !== verses[0].c || x.book !== verses[0].book);
  const pieces = [];
  let prev = null;
  for (const x of verses) {
    const label = verseLabel(x, prev, multiChapter);
    const gap = prev && !(prev.book === x.book && ((prev.c === x.c && prev.v + 1 === x.v) || (prev.c + 1 === x.c && x.v === 1)));
    let t = prepareText(x.text, tr, s);
    if (showNums) {
      if (s.verseNumbers === "bold") t = `**${label}** ${t}`;
      else if (s.verseNumbers === "unicode") t = `${toSuperscript(label)}${t}`;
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

function calloutHead(s, script, title, nested) {
  const fold = s.calloutFold === "open" ? "+" : s.calloutFold === "closed" ? "-" : "";
  const type = (s.calloutType || "quote") + (script ? `|${script}` : "");
  return `[!${nested ? "quote" : type}${nested && script ? "|" + script : ""}]${nested ? "" : fold} ${title}`;
}

/*
 * One Bible. o: { style, settings, verses | lines, title, inlineTitle, footTitle, script, rtl }.
 * style: "callout" | "blockquote" | "minimal" | "footnote" | "inline".
 * Returns { text, cursor } where cursor is an offset into text, or -1 for "after the quote".
 */
function formatQuote(o) {
  const s = o.settings;
  let lines;
  if (o.verses) lines = verseLines(o.verses, s, o.style === "inline" || o.style === "footnote", o.tr);
  else lines = o.lines && o.lines.length ? o.lines.slice() : null;
  const iso = (t) => (o.rtl ? RLI + t + PDI : t);

  if (o.style === "inline" || o.style === "footnote") {
    const body = lines ? iso(lines.join(" ")) : "";
    const head = `“${body}`;
    const text = o.style === "footnote" ? `${head}”^[${o.footTitle || o.title}]` : `${head}” (${o.inlineTitle})`;
    return { text, cursor: lines ? -1 : head.length };
  }
  if (o.style === "minimal") {
    if (!lines) return { text: "", cursor: 0 };
    return { text: lines.join("\n"), cursor: -1 };
  }
  if (o.style === "blockquote") {
    if (!lines) return { text: `> \n> — ${o.title}`, cursor: 2 };
    return { text: lines.map((l) => `> ${l}`).join("\n") + `\n> — ${o.title}`, cursor: -1 };
  }
  const head = `> ${calloutHead(s, o.script, o.title)}\n`;
  if (!lines) return { text: head + "> ", cursor: head.length + 2 };
  return { text: head + lines.map((l) => `> ${l}`).join("\n"), cursor: -1 };
}

/*
 * Side by side. items: [{ tr, title (code + note), verses | lines }]. layout: "stacked" | "table".
 * inline (mid-sentence): “…” / “…” (John 1:1, SBLGNT / KJV)
 */
function formatParallel(items, o) {
  const s = o.settings;
  if (o.style === "inline" || o.style === "footnote") {
    const bodies = items.map((it) => {
      const lines = it.verses ? verseLines(it.verses, s, true, it.tr) : it.lines;
      const t = lines && lines.length ? lines.join(" ") : "…";
      return `“${it.tr && it.tr.dir === "rtl" ? RLI + t + PDI : t}”`;
    });
    return { text: o.style === "footnote" ? `${bodies.join(" / ")}^[${o.title}]` : `${bodies.join(" / ")} (${o.inlineTitle})`, cursor: -1 };
  }
  if (o.layout === "table") {
    const rows = new Map(); // typed verse -> { label, cells }
    const order = [];
    items.forEach((it, i) => {
      const vs = it.verses || [];
      for (const x of vs) {
        const key = `${x.tb} ${x.tc}:${x.tv}`;
        if (!rows.has(key)) {
          rows.set(key, { label: x.tc + ":" + x.tv, cells: items.map(() => []) });
          order.push(key);
        }
        rows.get(key).cells[i].push(prepareText(x.text, it.tr, s));
      }
      if (!it.verses && it.lines) {
        const key = order[0] || "all";
        if (!rows.has(key)) { rows.set(key, { label: "", cells: items.map(() => []) }); order.push(key); }
        rows.get(key).cells[i].push(it.lines.join(" "));
      }
    });
    const esc = (t) => t.replace(/\|/g, "\\|").replace(/\n/g, " ");
    const cell = (t, it) => (it.tr && it.tr.dir === "rtl" && t ? `<span dir="rtl">${esc(t)}</span>` : esc(t));
    const lines = [`| | ${items.map((it) => esc(it.title)).join(" | ")} |`, `|---|${items.map(() => "---").join("|")}|`];
    for (const key of order) {
      const r = rows.get(key);
      lines.push(`| ${r.label} | ${r.cells.map((c, i) => cell(c.join(" "), items[i])).join(" | ")} |`);
    }
    const head = `> ${calloutHead(s, null, o.title)}\n`;
    return { text: head + lines.map((l) => `> ${l}`).join("\n"), cursor: -1 };
  }
  // stacked: an outer callout with one nested callout per Bible
  const blocks = items.map((it) => {
    const lines = it.verses ? verseLines(it.verses, s, false, it.tr) : it.lines && it.lines.length ? it.lines : [""];
    const head = `> > ${calloutHead(s, it.tr && it.tr.script, it.title, true)}`;
    return [head, ...lines.map((l) => `> > ${l}`)].join("\n");
  });
  const text = `> ${calloutHead(s, null, o.title)}\n` + blocks.join("\n>\n");
  return { text, cursor: -1 };
}

/** Put a quote inside a list item or quote: "1. " on the first line, matching indentation after. */
function prefixLines(text, prefix) {
  if (!prefix) return text;
  const m = prefix.match(/^(\s*)((?:[-*+]|\d+[.)])\s+(?:\[.\]\s+)?)?((?:>\s?)*)$/);
  if (!m) return text;
  const cont = m[1] + (m[2] ? " ".repeat(m[2].length) : "") + m[3];
  return text.split("\n").map((l, i) => (i === 0 ? prefix + l : cont + l)).join("\n");
}

/* ================================================================== */
/* 6. Comparing Greek editions                                         */
/* ================================================================== */

const GREEK_PUNCT = /^[\s.,;·:··’'᾽ʼ()[\]⸀-⸅⟦⟧—“”"«»!?]+|[\s.,;·:··’'᾽ʼ()[\]⸀-⸅⟦⟧—“”"«»!?]+$/g;

/** "Θεὸς·" -> "θεοσ"; loose also ignores movable nu, ει/ι and νν (spelling, not wording). */
function normGreek(w, loose) {
  let t = stripAccents(w).toLowerCase().replace(/ς/g, "σ").replace(/[^α-ω]/g, "");
  if (loose) t = t.replace(/([ει])ν$/, "$1").replace(/ει/g, "ι").replace(/νν/g, "ν");
  return t;
}

function greekTokens(text) {
  return String(text).split(/\s+/).filter((w) => normGreek(w, false)).map((raw) => ({ raw, core: raw.replace(GREEK_PUNCT, "") }));
}

/** Longest common subsequence of two token lists by key: [[i, j], ...] matched pairs. */
function lcsPairs(a, b) {
  const n = a.length;
  const m = b.length;
  const L = Array.from({ length: n + 1 }, () => new Int32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) L[i][j] = a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  }
  const pairs = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) { pairs.push([i, j]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) i++; else j++;
  }
  return pairs;
}

/*
 * Compares one verse in several editions. eds: [{ code, text }] (text "" = the edition lacks the
 * verse); the first edition with text is the base. Returns { base, tokens, units } where each unit
 * covers base tokens [s, e) (s === e for an addition) and has readings: [{ text, codes }].
 */
function compareVerse(eds, spelling) {
  const present = eds.filter((e) => e.text);
  if (!present.length) return null;
  const base = present[0];
  const bt = greekTokens(base.text);
  const key = (t) => normGreek(t.core, !spelling);
  const bk = bt.map(key);
  const n = bt.length;
  // per edition: slot[i] = matched token or null; gaps[g] = tokens inserted before base token g
  const per = eds.map((e) => {
    if (!e.text) return null;
    const ot = greekTokens(e.text);
    const pairs = lcsPairs(bk, ot.map(key));
    const slot = new Array(n).fill(null);
    const gaps = Array.from({ length: n + 1 }, () => []);
    let pj = 0;
    let pi = 0;
    for (const [i, j] of pairs) {
      for (let x = pj; x < j; x++) gaps[i].push(ot[x]);
      slot[i] = ot[j];
      pi = i + 1;
      pj = j + 1;
    }
    for (let x = pj; x < ot.length; x++) gaps[n].push(ot[x]);
    return { slot, gaps, ot };
  });
  // which elements differ: element 2g = gap g, 2i+1 = slot i
  const diff = new Array(2 * n + 1).fill(false);
  for (const p of per) {
    if (!p) continue;
    for (let g = 0; g <= n; g++) if (p.gaps[g].length) diff[2 * g] = true;
    for (let i = 0; i < n; i++) if (!p.slot[i]) diff[2 * i + 1] = true;
  }
  // an edition without the verse differs everywhere: one unit, the whole verse
  if (eds.some((e) => !e.text)) diff.fill(true);
  // differing words next to each other are one variation unit (an omitted sentence is one entry)
  for (let k = 2; k < diff.length - 1; k += 2) if (!diff[k] && diff[k - 1] && diff[k + 1]) diff[k] = true;
  const units = [];
  for (let k = 0; k < diff.length; k++) {
    if (!diff[k]) continue;
    let e = k;
    while (e + 1 < diff.length && diff[e + 1]) e++;
    units.push([k, e]);
    k = e;
  }
  const out = [];
  for (const [k0, k1] of units) {
    const readings = [];
    eds.forEach((e, ei) => {
      const p = per[ei];
      let words;
      if (!p) words = null;
      else {
        words = [];
        for (let k = k0; k <= k1; k++) {
          if (k % 2 === 0) words.push(...p.gaps[k / 2].map((t) => t.core));
          else if (p.slot[(k - 1) / 2]) words.push(p.slot[(k - 1) / 2].core);
        }
      }
      const text = words === null ? "om. verse" : words.length ? words.join(" ") : "om.";
      const norm = words === null ? "\u0000" : words.map((w) => normGreek(w, !spelling)).join(" ");
      const r = readings.find((x) => x.norm === norm);
      if (r) r.codes.push(e.code); else readings.push({ text, norm, codes: [e.code] });
    });
    if (readings.length < 2) continue; // only spelling differences, hidden
    const s = Math.floor(k0 / 2) + (k0 % 2 === 0 ? 0 : 0);
    const startTok = k0 % 2 === 0 ? k0 / 2 : (k0 - 1) / 2;
    const endTok = k1 % 2 === 0 ? k1 / 2 : (k1 - 1) / 2 + 1;
    out.push({ s: startTok, e: Math.max(startTok, endTok), readings, _s: s });
  }
  return { base: base.code, tokens: bt, units: out };
}

/** Base text with differing words marked ==…== (⸆ where another edition adds words). */
function markBase(cmp) {
  const marks = new Map();
  for (const u of cmp.units) {
    if (u.e > u.s) { marks.set(u.s, (marks.get(u.s) || "") + "open"); marks.set(u.e - 1, (marks.get(u.e - 1) || "") + "close"); }
  }
  const adds = new Set(cmp.units.filter((u) => u.e === u.s).map((u) => u.s));
  const out = [];
  cmp.tokens.forEach((t, i) => {
    let w = t.raw;
    if (adds.has(i)) out.push("==⸆==");
    const m = marks.get(i) || "";
    if (m.includes("open") || m.includes("close")) {
      const lead = t.raw.slice(0, t.raw.indexOf(t.core) >= 0 ? t.raw.indexOf(t.core) : 0);
      const core = t.core || t.raw;
      const trail = t.raw.slice(lead.length + core.length);
      w = (m.includes("open") ? lead + "==" : lead) + core + (m.includes("close") ? "==" + trail : trail);
    }
    out.push(w);
  });
  if (adds.has(cmp.tokens.length)) out.push("==⸆==");
  return out.join(" ");
}

/*
 * verseSets: [{ key, label, eds: [{ code, text }] }] in order. Returns the lines of the quote body:
 * base text with differences marked, then one apparatus line per difference.
 */
function formatCompare(verseSets, s) {
  const textLines = [];
  const app = [];
  for (const vs of verseSets) {
    const cmp = compareVerse(vs.eds, s.compareSpelling);
    if (!cmp) continue;
    const label = s.verseNumbers === "bold" ? `**${vs.label}** ` : s.verseNumbers === "unicode" ? toSuperscript(vs.label) : `<sup>${vs.label}</sup>`;
    if (s.compareLayout === "rows") {
      for (const e of vs.eds) textLines.push(`**${e.code}** ${label}${e.text || "—"}`);
      continue;
    }
    textLines.push(label + markBase(cmp));
    for (const u of cmp.units) {
      const baseR = u.readings.find((r) => r.codes.includes(cmp.base));
      const rest = u.readings.filter((r) => r !== baseR);
      app.push(`**${vs.label}** ${baseR.text}] ${baseR.codes.join(" ")} ‖ ` + rest.map((r) => `${r.text} ${r.codes.join(" ")}`).join(" ‖ "));
    }
  }
  if (s.compareLayout === "rows") return textLines;
  const body = s.versePerLine ? textLines : [textLines.join(" ")];
  if (!app.length) return [...body, "", "*No differences in wording.*"];
  return [...body, "", ...app];
}

/* ================================================================== */
/* 7. Word study                                                       */
/* ================================================================== */

/** Robinson's Greek parsing codes ("V-AAI-3S") in words. */
const ROB_POS = { N: "noun", V: "verb", A: "adjective", T: "article", P: "personal pronoun", R: "relative pronoun",
  C: "reciprocal pronoun", D: "demonstrative pronoun", K: "correlative pronoun", I: "interrogative pronoun",
  X: "indefinite pronoun", Q: "correlative or interrogative pronoun", F: "reflexive pronoun", S: "possessive pronoun",
  ADV: "adverb", CONJ: "conjunction", COND: "conditional", PRT: "particle", PREP: "preposition", INJ: "interjection",
  ARAM: "Aramaic word", HEB: "Hebrew word" };
const ROB_CASE = { N: "nominative", G: "genitive", D: "dative", A: "accusative", V: "vocative" };
const ROB_NUM = { S: "singular", P: "plural" };
const ROB_GEN = { M: "masculine", F: "feminine", N: "neuter" };
const ROB_TENSE = { P: "present", I: "imperfect", F: "future", A: "aorist", R: "perfect", L: "pluperfect", X: "no tense" };
const ROB_VOICE = { A: "active", M: "middle", P: "passive", E: "middle or passive", D: "middle deponent",
  O: "passive deponent", N: "middle or passive deponent", Q: "impersonal active", X: "no voice" };
const ROB_MOOD = { I: "indicative", S: "subjunctive", O: "optative", M: "imperative", N: "infinitive", P: "participle", R: "imperative participle" };

function decodeRobinson(code) {
  if (!code) return "";
  const parts = code.split("-");
  const pos = ROB_POS[parts[0]] || parts[0];
  if (parts.length === 1) return pos;
  if (parts[0] === "V") {
    const m = (parts[1] || "").match(/^(2?)([PIFARLX])([AMPEDONQX])([ISOMNPR])$/);
    if (!m) return `verb ${parts.slice(1).join(" ")}`;
    const out = ["verb", (m[1] ? "second " : "") + ROB_TENSE[m[2]], ROB_VOICE[m[3]], ROB_MOOD[m[4]]];
    const rest = parts[2] || "";
    const pn = rest.match(/^([123])([SP])/);
    if (pn) out.push(`${pn[1]}${pn[1] === "1" ? "st" : pn[1] === "2" ? "nd" : "rd"} person ${ROB_NUM[pn[2]]}`);
    const cng = rest.match(/^([NGDAV])([SP])([MFN])/);
    if (cng) out.push(ROB_CASE[cng[1]], ROB_NUM[cng[2]], ROB_GEN[cng[3]]);
    return out.join(" ");
  }
  const tail = parts.slice(1).join("-");
  const cng = tail.match(/^(?:([123])?)([NGDAV])([SP])([MFN])?/);
  const out = [pos];
  if (cng) {
    if (cng[1]) out.push(`${cng[1]}${cng[1] === "1" ? "st" : cng[1] === "2" ? "nd" : "rd"} person`);
    out.push(ROB_CASE[cng[2]], ROB_NUM[cng[3]]);
    if (cng[4]) out.push(ROB_GEN[cng[4]]);
  } else if (/PRI|LI|NUI|OI/.test(tail)) out.push("indeclinable");
  if (/-C$/.test(code)) out.push("comparative");
  if (/-S$/.test(code)) out.push("superlative");
  return out.join(" ");
}

/** Open Scriptures Hebrew morphology ("HVqp3ms", "HR/Ncfsa"). */
const OS_POS = { A: "adjective", C: "conjunction", D: "adverb", N: "noun", P: "pronoun", R: "preposition", S: "suffix",
  T: "particle", V: "verb" };
const OS_STEM_H = { q: "qal", N: "niphal", p: "piel", P: "pual", h: "hiphil", H: "hophal", t: "hithpael", o: "polel",
  O: "polal", r: "hithpolel", m: "poel", M: "poal", k: "palel", K: "pulal", Q: "qal passive", l: "pilpel",
  L: "polpal", f: "hithpalpel", D: "nithpael", j: "pealal", i: "pilel", u: "hothpaal", c: "tiphil", v: "hishtaphel",
  w: "nithpalel", y: "nithpoel", z: "hithpoel" };
const OS_STEM_A = { q: "peal", Q: "peil", u: "hithpeel", p: "pael", P: "ithpaal", M: "hithpaal", a: "aphel",
  h: "haphel", s: "saphel", e: "shaphel", H: "hophal", i: "ithpeel", t: "hishtaphel", v: "ishtaphel",
  w: "hithaphel", o: "polel", z: "ithpoel", r: "hithpolel", f: "hithpalpel", b: "hephal", c: "tiphel",
  m: "poel", l: "palpel", L: "ithpalpel", O: "ithpolel", G: "ittaphal" };
const OS_FORM = { p: "perfect", q: "sequential perfect", i: "imperfect", w: "sequential imperfect", h: "cohortative",
  j: "jussive", v: "imperative", r: "participle active", s: "participle passive", a: "infinitive absolute",
  c: "infinitive construct" };
const OS_GEN = { m: "masculine", f: "feminine", b: "both genders", c: "common" };
const OS_NUM = { s: "singular", p: "plural", d: "dual" };
const OS_STATE = { a: "absolute", c: "construct", d: "determined" };
const OS_T = { a: "affirmation", d: "article", e: "exhortation", i: "interrogative", j: "interjection", m: "demonstrative",
  n: "negative", o: "direct object marker", r: "relative" };

function decodeOshbPart(p, aramaic) {
  const pos = p[0];
  const rest = p.slice(1);
  if (pos === "V") {
    const stem = (aramaic ? OS_STEM_A : OS_STEM_H)[rest[0]] || rest[0];
    const out = ["verb", stem, OS_FORM[rest[1]] || ""];
    const tail = rest.slice(2);
    for (const ch of tail) out.push(/[123]/.test(ch) ? `${ch}${ch === "1" ? "st" : ch === "2" ? "nd" : "rd"} person` : OS_GEN[ch] || OS_NUM[ch] || OS_STATE[ch] || "");
    return out.filter(Boolean).join(" ");
  }
  if (pos === "N") {
    const kind = rest[0] === "p" ? "proper noun" : rest[0] === "g" ? "gentilic noun" : "noun";
    const out = [kind];
    for (const ch of rest.slice(1)) out.push(OS_GEN[ch] || OS_NUM[ch] || OS_STATE[ch] || "");
    return out.filter(Boolean).join(" ");
  }
  if (pos === "T") return (OS_T[rest[0]] || "particle");
  if (pos === "R" && rest[0] === "d") return "preposition with article";
  if (pos === "S" || pos === "P" || pos === "A") {
    const out = [OS_POS[pos]];
    for (const ch of rest) out.push(/[123]/.test(ch) ? `${ch}${ch === "1" ? "st" : ch === "2" ? "nd" : "rd"} person` : OS_GEN[ch] || OS_NUM[ch] || OS_STATE[ch] || "");
    return out.filter(Boolean).join(" ");
  }
  return OS_POS[pos] || p;
}

function decodeOshb(code) {
  if (!code) return "";
  const aramaic = code[0] === "A";
  return code.slice(1).split("/").map((p) => decodeOshbPart(p, aramaic)).join(" + ") + (aramaic ? " (Aramaic)" : "");
}

/** "b/7225" -> "H7225"; "1254 a" -> "H1254"; "3056" -> "G3056". */
function strongOf(raw, hebrew) {
  const m = String(raw || "").split("/").pop().match(/\d+/);
  return m ? (hebrew ? "H" : "G") + Number(m[0]) : "";
}

function escapeHtml(t) {
  return String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

/*
 * Interlinear lines. verses: [{ c, v, words: [[surface, strong, morph, gloss?], ...] }].
 * layout: "html" (word blocks), "table" or "list". lexicon: { "G3056": [lemma, translit, gloss, def] } or null.
 */
function formatInterlinear(verses, o) {
  const hebrew = o.hebrew;
  const lex = o.lexicon || {};
  const s = o.settings;
  const lines = [];
  const multi = verses.some((x) => x.c !== verses[0].c);
  for (const x of verses) {
    const label = multi ? `${x.c}:${x.v}` : `${x.v}`;
    const ws = x.words.map((w) => {
      const strong = strongOf(w[1], hebrew);
      const entry = lex[strong];
      const morph = hebrew ? decodeOshb(w[2]) : decodeRobinson(w[2]);
      const surface = hebrew ? hebrewMarks(w[0], s.hebrewMarks) : w[0];
      return { surface, strong, code: w[2], morph, gloss: w[3] || (entry ? entry[2] : ""), translit: entry ? entry[1] : "" };
    });
    if (o.layout === "table") {
      lines.push(`**${label}**`, "", "| Word | Transliteration | Strong's | Parsing | Gloss |", "|---|---|---|---|---|");
      for (const w of ws) lines.push(`| ${w.surface} | ${w.translit} | ${w.strong} | ${w.morph.replace(/\|/g, "/")} | ${w.gloss.replace(/\|/g, "/")} |`);
      lines.push("");
    } else if (o.layout === "list") {
      lines.push(`**${label}** ` + ws.map((w) => `${w.surface} (${[w.strong, w.code, w.gloss && `“${w.gloss}”`].filter(Boolean).join(", ")})`).join(" "));
    } else {
      const blocks = ws.map((w) => `<span class="bible-ref-w"><b>${escapeHtml(w.surface)}</b><i>${escapeHtml(w.translit)}</i>` +
        `<small title="${escapeHtml(w.morph)}">${escapeHtml(w.strong)}${w.code ? " · " + escapeHtml(w.code) : ""}</small>` +
        `<span>${escapeHtml(w.gloss)}</span></span>`).join("");
      lines.push(`<span class="bible-ref-il" dir="${hebrew ? "rtl" : "ltr"}"><span class="bible-ref-il-v">${label}</span>${blocks}</span>`);
    }
  }
  while (lines.length && lines[lines.length - 1] === "") lines.pop();
  return lines;
}

function formatStrongs(code, entry) {
  const url = `https://www.stepbible.org/?q=strong=${code}`;
  const blb = `https://www.blueletterbible.org/lexicon/${code.toLowerCase()}/kjv/${code[0] === "H" ? "wlc" : "tr"}/0-1/`;
  if (!entry) return `> [!info] ${code}\n> Not in the lexicon. [STEPBible](${url}) · [Blue Letter Bible](${blb})`;
  return `> [!info] ${code} ${entry[0]} (${entry[1]})\n> **${entry[2]}**. ${entry[3]}\n> [STEPBible](${url}) · [Blue Letter Bible](${blb})`;
}

/* ================================================================== */
/* 8. Verse memory, and finding quotes in a note                       */
/* ================================================================== */

function stripLinks(s) {
  return s.replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, "$2").replace(/\[\[([^\]]*)\]\]/g, "$1").replace(/\[([^\]]*)\]\([^)]*\)/g, "$1");
}

/** Key for a remembered quote: "NABRE|John 3:16". */
function memoryKey(code, refDisplay) {
  return `${code}|${refDisplay}`;
}

function keyFromTitle(refText, codeText) {
  const tr = findTranslation(codeText, true);
  if (!tr || tr.kind === "text") return null;
  const ref = parseReference(refText);
  if (!ref) return null;
  return memoryKey(tr.code, ref.display);
}

/**
 * Finds quotes in a note that carry a paste-only translation and returns [{ key, text }] for each
 * one that has text. Recognizes the formats this plugin writes (also nested in side-by-side quotes).
 */
function scanQuotes(doc) {
  const lines = String(doc).split("\n");
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    const head = lines[i].match(/^((?:>\s?)+)\[![^\]]+\][+-]?\s*(.*)$/);
    if (head) {
      const depth = (head[1].match(/>/g) || []).length;
      const t = stripLinks(head[2]).match(/^(.*\S)\s*\(([^()]+)\)\s*$/);
      const body = [];
      let j = i + 1;
      const prefixRe = new RegExp(`^(?:>\\s?){${depth}}`);
      while (j < lines.length && prefixRe.test(lines[j]) && !/^(?:>\s?)+\[!/.test(lines[j])) {
        body.push(lines[j].replace(prefixRe, ""));
        j++;
      }
      if (t) {
        const key = keyFromTitle(t[1], t[2].split(/\s+/)[0]);
        const text = body.join("\n").trim();
        if (key && text && !/^>/.test(text)) found.push({ key, text });
      }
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

/**
 * The quote around line `at` (0-based): { from, to (line numbers, inclusive), request text } or null.
 * Works for callouts (titled "John 3:16 (KJV)") and blockquotes ending "— John 3:16 (KJV)".
 */
function findQuoteBlock(lines, at) {
  if (!/^\s*>/.test(lines[at] || "")) return null;
  let a = at;
  while (a > 0 && /^\s*>/.test(lines[a - 1])) a--;
  let b = at;
  while (b + 1 < lines.length && /^\s*>/.test(lines[b + 1])) b++;
  const head = lines[a].match(/^\s*>\s?\[![^\]]+\][+-]?\s*(.*)$/);
  let title = head ? head[1] : null;
  if (!title) {
    const last = lines[b].match(/^\s*>\s?\s*(?:—|–|--)\s*(.*)$/);
    title = last ? last[1] : null;
  }
  if (!title) return null;
  const t = stripLinks(title).match(/^(.*\S)\s*\(([^()]+)\)\s*$/);
  if (!t) return null;
  let inner = t[2].trim();
  if (!/\bvs\.?\s|interlinear|words|,|\+|\||\//i.test(inner) && !findTranslation(inner, false)) inner = inner.split(/\s+/)[0];
  return { from: a, to: b, request: `${t[1]} (${inner})` };
}

/** The words of a quote, without verse numbers, markup or the reference line. */
function plainQuoteText(blockLines) {
  const body = blockLines.filter((l, i) => !(i === 0 && /\[!/.test(l)) && !/^\s*(?:>\s?)*\s*(?:—|–)\s/.test(l) && !/^(?:>\s?)+\[!/.test(l));
  return body.map((l) => l.replace(/^\s*(?:>\s?)+/, ""))
    .map((l) => l.replace(/<sup>[^<]*<\/sup>/g, "").replace(/\*\*\d+(?::\d+)?\*\*\s?/g, "")
      .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹·]+(?=\S)/g, "").replace(/==/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim())
    .filter((l, i, arr) => l || (i > 0 && arr[i - 1]))
    .join("\n").trim();
}

/* ================================================================== */
/* 9. Obsidian plugin                                                  */
/* ================================================================== */

const DEFAULT_SETTINGS = {
  version: 2,
  onboarded: false,
  defaultTranslation: "WEB",
  numbering: "eng", // eng | heb | vul
  style: "callout",
  calloutType: "quote",
  calloutFold: "none",
  verseNumbers: "unicode",
  numberSingleVerse: false,
  versePerLine: false,
  numberNotes: true,
  hebrewMarks: "all",
  linkTarget: "none",
  parallelLayout: "stacked",
  compareSet: ["SBLGNT", "BYZ", "TR", "NA1904", "WH", "TISCH"],
  compareSpelling: false,
  compareLayout: "apparatus",
  interlinearLayout: "html",
  interlinearNT: "NA1904",
  esdras: "auto",
  links: true,
  remember: true,
  installed: {}, // code -> rev of downloaded files
};

const NUMBERINGS = {
  eng: "English (KJV, NRSV, ESV, NIV): Psalm 51:1 = “Have mercy upon me”",
  heb: "Hebrew / NABRE: psalm titles are verses, Malachi 3:19–24, Joel 4",
  vul: "Douay-Rheims / Vulgate / Septuagint: Psalm 50 = “Miserere”",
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
    input.placeholder = "e.g. John 3:16-18 (KJV), John 1:1 (SBLGNT, KJV), John 1:18 (compare)";
    const hint = contentEl.createDiv({ cls: "bible-ref-modal-hint" });
    const update = () => {
      const req = parseRequest(input.value, this.plugin.settings);
      hint.setText(req ? `${req.ref.display} — ${describeRequest(req, this.plugin.settings)}` : input.value.trim() ? "Not a reference yet" : "Type a reference, then press Enter.");
    };
    input.addEventListener("input", update);
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      const req = parseRequest(input.value, this.plugin.settings);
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

function describeRequest(req, s) {
  if (req.mode === "compare") return "Greek editions compared: " + (req.translations.length ? req.translations.map((t) => t.code).join(", ") : s.compareSet.join(", "));
  if (req.mode === "interlinear") return "word by word" + (req.translations[0] ? ` (${req.translations[0].code})` : "");
  return req.translations.map((t) => t.name).join(" / ");
}

class TextModal extends Modal {
  constructor(app, title, placeholder, onSubmit) {
    super(app);
    this.title = title;
    this.placeholder = placeholder;
    this.onSubmit = onSubmit;
  }
  onOpen() {
    this.titleEl.setText(this.title);
    const input = this.contentEl.createEl("input", { type: "text", cls: "bible-ref-modal-input" });
    input.placeholder = this.placeholder;
    input.addEventListener("keydown", (e) => {
      if (e.key !== "Enter") return;
      e.preventDefault();
      this.close();
      this.onSubmit(input.value.trim());
    });
    setTimeout(() => input.focus(), 0);
  }
  onClose() {
    this.contentEl.empty();
  }
}

/** First run: pick the Bible you quote most. */
class WelcomeModal extends Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }
  onOpen() {
    const s = this.plugin.settings;
    const { contentEl } = this;
    this.titleEl.setText("Bible Reference: choose your Bible");
    contentEl.addClass("bible-ref-welcome");
    contentEl.createEl("p", { text: "Which Bible do you quote most? It's used when you don't name one, as in `John 3:16`. You can quote any of the others by adding its code, as in `John 3:16 (KJV)`, and change this later in settings." });
    let choice = this.plugin.settings.defaultTranslation;
    let numbering = s.numbering;
    let download = true;
    const numberingFor = (code) => (code === "DRA" || code === "VULG" ? "vul" : ["WEBC", "NABRE", "WLC", "JPS"].includes(code) ? "heb" : "eng");
    let numberingSelect;
    for (const g of GROUPS) {
      contentEl.createEl("h4", { text: g });
      const list = contentEl.createDiv({ cls: "bible-ref-welcome-group" });
      for (const t of TEXTS.filter((x) => x.group === g)) {
        const label = list.createEl("label", { cls: "bible-ref-welcome-item" });
        const radio = label.createEl("input", { type: "radio" });
        radio.name = "bible-ref-default";
        radio.value = t.code;
        radio.checked = t.code === choice;
        radio.addEventListener("change", () => {
          choice = t.code;
          numbering = numberingFor(t.code);
          if (numberingSelect) numberingSelect.setValue(numbering);
        });
        const df = DATA_FILES[t.code];
        label.createSpan({ text: ` ${t.code} — ${t.name}` });
        label.createSpan({ cls: "bible-ref-muted", text: ` · ${t.canon}${df ? " · " + formatSize(df.gz) : ""}` });
      }
    }
    new Setting(contentEl)
      .setName("Verse numbers you type")
      .setDesc("Bibles number some passages differently. Pick how you write references; each Bible finds the right verse.")
      .addDropdown((d) => {
        numberingSelect = d;
        d.addOptions(NUMBERINGS).setValue(numbering).onChange((v) => { numbering = v; });
      });
    new Setting(contentEl)
      .setName("Download it now")
      .setDesc("About 1–2 MB, once. Otherwise it's downloaded the first time you quote it.")
      .addToggle((t) => t.setValue(true).onChange((v) => { download = v; }));
    new Setting(contentEl)
      .addButton((b) => b.setButtonText("Skip").onClick(() => {
        s.onboarded = true;
        this.plugin.saveAll();
        this.close();
      }))
      .addButton((b) => b.setButtonText("Use this Bible").setCta().onClick(() => {
        s.defaultTranslation = choice;
        s.numbering = numbering;
        s.onboarded = true;
        this.plugin.saveAll();
        this.close();
        if (download) this.plugin.loadText(TRANSLATIONS[choice]).then(() => new Notice(`${choice} is ready.`)).catch((e) => this.plugin.reportLoadError(TRANSLATIONS[choice], e));
      }));
  }
  onClose() {
    this.contentEl.empty();
  }
}

function formatSize(bytes) {
  return bytes >= 1e6 ? `${(bytes / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1e3))} KB`;
}

class BibleSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }
  display() {
    const c = this.containerEl;
    const s = this.plugin.settings;
    const p = this.plugin;
    const save = () => p.saveAll();
    c.empty();

    new Setting(c)
      .setName("Default Bible")
      .setDesc("Used when you don't add one in brackets, as in `John 3:16`. Bibles marked “paste” are under copyright: the plugin makes an empty quote for you to paste the text into, and remembers it.")
      .addDropdown((d) => {
        for (const g of GROUPS) for (const t of TEXTS.filter((x) => x.group === g)) d.addOption(t.code, `${t.code} — ${t.name}`);
        for (const t of PASTE) d.addOption(t.code, `${t.code} — ${t.name} (paste)`);
        d.setValue(s.defaultTranslation).onChange((v) => { s.defaultTranslation = v; save(); });
      })
      .addButton((b) => b.setButtonText("Help me choose…").onClick(() => new WelcomeModal(this.app, p).open()));
    new Setting(c)
      .setName("Verse numbers you type")
      .setDesc("Bibles number some passages differently (psalm titles, Malachi 3/4, the Greek and Latin psalm numbers…). Write references the way you're used to; each Bible finds the right verse and the quote's title notes its own numbers.")
      .addDropdown((d) => d.addOptions(NUMBERINGS).setValue(s.numbering).onChange((v) => { s.numbering = v; save(); }));

    new Setting(c).setName("Quotes").setHeading();
    new Setting(c)
      .setName("Quote style")
      .setDesc("How a reference on a line of its own is quoted. A reference in the middle of a sentence becomes an inline quotation: “…” (John 3:16, KJV), or a footnote if you choose that.")
      .addDropdown((d) => d.addOptions({ callout: "Callout (box titled with the reference)", blockquote: "Blockquote with — reference underneath",
        minimal: "Just the text", footnote: "Quotation with a footnote" })
        .setValue(s.style).onChange((v) => { s.style = v; save(); }));
    new Setting(c)
      .setName("Callout type")
      .setDesc("The word in > [!quote]. \"quote\" works in every theme; you can use \"cite\", \"bible\" or any other.")
      .addText((t) => t.setPlaceholder("quote").setValue(s.calloutType).onChange((v) => {
        s.calloutType = v.trim().replace(/[\[\]!\s|]/g, "") || "quote"; save();
      }));
    new Setting(c)
      .setName("Fold callouts")
      .addDropdown((d) => d.addOptions({ none: "No (always open)", open: "Foldable, open", closed: "Foldable, closed" })
        .setValue(s.calloutFold).onChange((v) => { s.calloutFold = v; save(); }));
    new Setting(c)
      .setName("Verse numbers")
      .addDropdown((d) => d.addOptions({ unicode: "Small raised numbers (¹²³)", superscript: "Small raised numbers (HTML <sup>)", bold: "Bold numbers", none: "None" })
        .setValue(s.verseNumbers).onChange((v) => { s.verseNumbers = v; save(); }));
    new Setting(c)
      .setName("Number a single verse")
      .setDesc("Show the verse number even when you quote only one verse.")
      .addToggle((t) => t.setValue(s.numberSingleVerse).onChange((v) => { s.numberSingleVerse = v; save(); }));
    new Setting(c)
      .setName("Each verse on its own line")
      .addToggle((t) => t.setValue(s.versePerLine).onChange((v) => { s.versePerLine = v; save(); }));
    new Setting(c)
      .setName("Note different numbering")
      .setDesc("When the Bible numbers the passage differently from what you typed, add its numbers to the title: Psalm 23:1 (DRA Ps 22:1).")
      .addToggle((t) => t.setValue(s.numberNotes).onChange((v) => { s.numberNotes = v; save(); }));
    new Setting(c)
      .setName("Link the reference to")
      .setDesc("Make the reference in a quote's title a link to a Bible website, or to a note for the chapter (useful for backlinks).")
      .addDropdown((d) => d.addOptions(LINK_TARGETS).setValue(s.linkTarget).onChange((v) => { s.linkTarget = v; save(); }));
    new Setting(c)
      .setName("Hebrew marks")
      .setDesc("For the Hebrew Bible (WLC): keep the vowel points and cantillation marks, only the vowels, or only the consonants.")
      .addDropdown((d) => d.addOptions({ all: "Vowels and accents", vowels: "Vowels only", consonants: "Consonants only" })
        .setValue(s.hebrewMarks).onChange((v) => { s.hebrewMarks = v; save(); }));
    new Setting(c)
      .setName("“1 Esdras” and “2 Esdras” mean")
      .setDesc("In the Douay-Rheims they are Ezra and Nehemiah; in the KJV Apocrypha and the Septuagint they are other books.")
      .addDropdown((d) => d.addOptions({ auto: "Depends on the Bible (Douay/Vulgate: Ezra, Nehemiah)", hebrew: "Always Ezra and Nehemiah", greek: "Always the books 1 and 2 Esdras" })
        .setValue(s.esdras).onChange((v) => { s.esdras = v; save(); }));

    new Setting(c).setName("Side by side, comparing, word study").setHeading();
    new Setting(c)
      .setName("Side-by-side layout")
      .setDesc("For `John 1:1 (SBLGNT, KJV)`. Stacked works everywhere, including phones; a table lines the verses up.")
      .addDropdown((d) => d.addOptions({ stacked: "Stacked boxes", table: "Table, one row per verse" })
        .setValue(s.parallelLayout).onChange((v) => { s.parallelLayout = v; save(); }));
    new Setting(c)
      .setName("Greek editions to compare")
      .setDesc("For `John 1:18 (compare)`; the first is the base text. Codes separated by commas: " + GREEK_NT.join(", ") + ".")
      .addText((t) => t.setValue(s.compareSet.join(", ")).onChange((v) => {
        const codes = v.split(/[\s,]+/).map((x) => x.toUpperCase()).filter((x) => GREEK_NT.includes(x));
        if (codes.length >= 2) { s.compareSet = codes; save(); }
      }));
    new Setting(c)
      .setName("Show spelling differences")
      .setDesc("Also list differences that are only spelling (ἑώρακε / ἑώρακεν, ει / ι).")
      .addToggle((t) => t.setValue(s.compareSpelling).onChange((v) => { s.compareSpelling = v; save(); }));
    new Setting(c)
      .setName("Comparison layout")
      .addDropdown((d) => d.addOptions({ apparatus: "Base text, differences marked, list of readings", rows: "Each edition on its own line" })
        .setValue(s.compareLayout).onChange((v) => { s.compareLayout = v; save(); }));
    new Setting(c)
      .setName("Interlinear layout")
      .setDesc("For `John 1:1 (interlinear)`: word blocks (word, transliteration, Strong's number, parsing, gloss), a table, or a list.")
      .addDropdown((d) => d.addOptions({ html: "Word blocks", table: "Table", list: "List" })
        .setValue(s.interlinearLayout).onChange((v) => { s.interlinearLayout = v; save(); }));
    new Setting(c)
      .setName("Greek text for the interlinear")
      .addDropdown((d) => d.addOptions({ NA1904: "Nestle 1904 (with English glosses)", BYZ: "Byzantine Text (RP2018)" })
        .setValue(s.interlinearNT).onChange((v) => { s.interlinearNT = v; save(); }));

    new Setting(c).setName("Bibles").setHeading();
    c.createEl("p", { cls: "setting-item-description", text: "Each Bible is downloaded from this plugin's page on GitHub the first time you quote it (or here), and kept in the plugin's folder, so it works offline afterwards. Nothing else is sent or received." });
    const st = p.status || {};
    for (const g of GROUPS) {
      c.createEl("h4", { text: g, cls: "bible-ref-group" });
      for (const t of TEXTS.filter((x) => x.group === g)) this.bibleRow(c, t, st);
    }
    c.createEl("h4", { text: "Word study data", cls: "bible-ref-group" });
    for (const [code, label] of [["WORDS-WLC", "Hebrew words: Strong's numbers and parsing (Open Scriptures Hebrew Bible, CC BY 4.0)"],
      ["WORDS-NA1904", "Greek words of the Nestle 1904: Strong's numbers, parsing, English glosses"],
      ["WORDS-BYZ", "Greek words of the Byzantine Text: Strong's numbers and parsing"],
      ["LEXICON", "Lexicon: STEPBible brief Hebrew and Greek lexicons (Tyndale House, CC BY 4.0)"]]) {
      this.bibleRow(c, { code, name: label, data: true }, st);
    }
    const total = Object.keys(st).filter((k) => st[k] && st[k].state !== "missing").reduce((a, k) => a + ((DATA_FILES[k] && DATA_FILES[k].gz) || 0), 0);
    c.createEl("p", { cls: "setting-item-description", text: `Downloaded: about ${formatSize(total)}.` });

    new Setting(c).setName("Translations you paste yourself").setHeading();
    c.createEl("p", { cls: "setting-item-description", text: "NABRE, NRSV-CE, ESV-CE, RSV2CE, NJB, ESV, NIV, NASB, NKJV, CSB, NRSV and NLT are under copyright and no service lets an app fetch them. The plugin makes an empty quote for you to paste the verse into." });
    new Setting(c)
      .setName("Link to the text")
      .setDesc("For these, make the reference a link to the chapter on the USCCB website (NABRE) or Bible Gateway, so you can copy the verse from there.")
      .addToggle((t) => t.setValue(s.links).onChange((v) => { s.links = v; save(); }));
    new Setting(c)
      .setName("Remember pasted verses")
      .setDesc("When you paste a verse into one of these quotes, keep a copy on this computer so the same reference is filled in instantly next time. Nothing is sent anywhere.")
      .addToggle((t) => t.setValue(s.remember).onChange((v) => { s.remember = v; save(); }));
    const n = Object.keys(p.memory).length;
    new Setting(c)
      .setName("Remembered verses")
      .setDesc(n === 1 ? "1 quote remembered." : `${n} quotes remembered.`)
      .addButton((b) => b.setButtonText("Forget all").setDisabled(n === 0).onClick(() => {
        p.memory = {};
        save();
        this.display();
      }));
  }

  bibleRow(c, t, st) {
    const p = this.plugin;
    const df = DATA_FILES[t.code];
    const state = st[t.code] || { state: "missing" };
    const words = [];
    if (!t.data) words.push(t.canon);
    if (df) words.push(formatSize(df.gz));
    if (t.license) words.push(t.license);
    words.push(state.state === "installed" ? (state.rev < (df ? df.rev : 0) ? "update available" : "downloaded")
      : state.state === "legacy" ? "old format from version 0.1 — update for the new numbering features" : "not downloaded");
    const row = new Setting(c).setName(t.data ? t.name : `${t.code} — ${t.name}`).setDesc(words.join(" · "));
    if (!df) return;
    if (state.state === "missing" || state.state === "legacy" || state.rev < df.rev) {
      row.addButton((b) => b.setButtonText(state.state === "missing" ? "Download" : "Update").onClick(async () => {
        b.setDisabled(true).setButtonText("Downloading…");
        try {
          await p.download(t.code, true);
        } catch (e) {
          p.reportLoadError({ code: t.code, name: t.name }, e);
        }
        this.display();
      }));
    }
    if (state.state !== "missing") {
      row.addExtraButton((b) => b.setIcon("trash").setTooltip("Remove").onClick(async () => {
        await p.removeData(t.code);
        this.display();
      }));
    }
  }
}

class BibleReferencePlugin extends Plugin {
  async onload() {
    const data = (await this.loadData()) || {};
    const saved = data.settings || null;
    this.settings = Object.assign({}, DEFAULT_SETTINGS, saved || {});
    if (saved && !saved.version) {
      // Coming from 0.1: keep what you had (Douay-Rheims, <sup> numbers) and the psalm numbering you chose.
      this.settings.version = 2;
      this.settings.onboarded = true;
      this.settings.numbering = saved.psalms === "vulgate" ? "vul" : "heb";
      this.settings.verseNumbers = saved.verseNumbers || "superscript";
      delete this.settings.psalms;
    }
    this.settings.installed = Object.assign({}, this.settings.installed || {});
    this.memory = data.memory && typeof data.memory === "object" ? data.memory : {};
    this.saveAll = debounce(() => this.saveData({ settings: this.settings, memory: this.memory }), 500, true);
    this.texts = {}; // code -> loaded file
    this.loading = {}; // code -> Promise
    this.status = {}; // code -> { state: installed|legacy|missing, rev }

    this.addSettingTab(new BibleSettingTab(this.app, this));
    this.registerEditorExtension(Prec.highest(keymap.of([{ key: "Enter", run: (view) => this.onEnter(view) }])));
    this.addCommands();

    this.rememberSoon = debounce(() => this.rememberFromActiveNote(), 1500, true);
    this.registerEvent(this.app.workspace.on("editor-change", () => {
      if (this.settings.remember) this.rememberSoon();
    }));
    this.app.workspace.onLayoutReady(async () => {
      await this.scanInstalled();
      if (!this.settings.onboarded) {
        new WelcomeModal(this.app, this).open();
        return;
      }
      // Load the default Bible in the background once Obsidian has started; others load when first used.
      const tr = TRANSLATIONS[this.settings.defaultTranslation];
      const st = tr && this.status[tr.code];
      if (tr && tr.kind === "text" && st && st.state !== "missing") this.loadText(tr).catch(() => {});
    });
  }

  addCommands() {
    this.addCommand({
      id: "insert-quote",
      name: "Insert Bible quote",
      editorCallback: (editor) => {
        const cm = editor.cm;
        if (!cm) { new Notice("Bible Reference needs the live editor."); return; }
        const sel = editor.getSelection();
        const req = sel && parseRequest(sel.replace(/^`|`$/g, ""), this.settings);
        const go = (r) => {
          const range = cm.state.selection.main;
          const line = cm.state.doc.lineAt(range.from);
          const before = line.text.slice(0, range.from - line.from);
          const after = line.text.slice(range.to - line.from);
          const prefix = listPrefix(before);
          const alone = prefix !== null && !after.trim();
          const from = alone ? line.from : range.from;
          const to = alone ? line.to : range.to;
          this.insertQuote(cm, r, from, to, alone, cm.state.sliceDoc(from, to), alone ? prefix : "");
        };
        if (req) go(req);
        else new QuoteModal(this.app, this, go).open();
      },
    });
    this.addCommand({
      id: "refresh-quote",
      name: "Refresh the Bible quote at the cursor",
      editorCallback: (editor) => this.redoQuote(editor, null),
    });
    this.addCommand({
      id: "change-translation",
      name: "Quote the Bible quote at the cursor from another Bible",
      editorCallback: (editor) => {
        new TextModal(this.app, "Quote from which Bible?", "e.g. KJV, or SBLGNT, KJV for side by side", (code) => {
          if (code) this.redoQuote(editor, code);
        }).open();
      },
    });
    this.addCommand({
      id: "copy-plain",
      name: "Copy the Bible quote at the cursor without verse numbers",
      editorCallback: async (editor) => {
        const lines = editor.getValue().split("\n");
        const block = findQuoteBlock(lines, editor.getCursor().line);
        if (!block) { new Notice("Put the cursor in a Bible quote first."); return; }
        await navigator.clipboard.writeText(plainQuoteText(lines.slice(block.from, block.to + 1)));
        new Notice("Copied.");
      },
    });
    this.addCommand({
      id: "lookup-strongs",
      name: "Look up a Strong's number",
      editorCallback: (editor) => {
        const sel = editor.getSelection().trim();
        const go = async (raw) => {
          const m = String(raw).trim().match(/^([GHgh])0*(\d{1,5})[a-z]?$/);
          if (!m) { new Notice("Type a Strong's number such as G3056 or H430."); return; }
          const code = m[1].toUpperCase() + Number(m[2]);
          try {
            const lex = await this.loadData2("LEXICON");
            editor.replaceSelection(formatStrongs(code, lex.entries[code]) + "\n");
          } catch (e) {
            this.reportLoadError({ code: "LEXICON", name: "lexicon" }, e);
          }
        };
        if (/^[GHgh]\d{1,5}[a-z]?$/.test(sel)) go(sel);
        else new TextModal(this.app, "Look up a Strong's number", "e.g. G3056 or H430", go).open();
      },
    });
    this.addCommand({
      id: "choose-default",
      name: "Choose your default Bible",
      callback: () => new WelcomeModal(this.app, this).open(),
    });
  }

  /** Enter after `John 3:16` (inline code) quotes the verse. Returns false to let Enter work normally. */
  onEnter(view) {
    const sel = view.state.selection.main;
    if (!sel.empty) return false;
    if (view.composing) return false; // typing with an input method
    const line = view.state.doc.lineAt(sel.head);
    const before = line.text.slice(0, sel.head - line.from);
    const m = before.match(/`([^`\n]+)`\s*$/);
    if (!m) return false;
    if (m.index > 0 && before[m.index - 1] === "`") return false;
    const req = parseRequest(m[1], this.settings);
    if (!req) return false;
    const tr = req.translations[0];
    const loaded = req.mode === "single" && tr && tr.kind === "text" && this.texts[tr.code];
    if (loaded) {
      // A reference that isn't in the Bible (John 3:99): say so, and let Enter start a new line.
      try {
        lookupVerses(req.ref, loaded, this.lookupOptions(tr));
      } catch (e) {
        if (e instanceof RefError) { new Notice(e.message); return false; }
        throw e;
      }
    }
    const lead = before.slice(0, m.index);
    const after = line.text.slice(sel.head - line.from);
    const prefix = listPrefix(lead);
    const alone = prefix !== null && !after.trim();
    const from = alone ? line.from : line.from + m.index;
    const to = alone ? line.to : line.from + m.index + m[0].replace(/\s+$/, "").length;
    this.insertQuote(view, req, from, to, alone, view.state.sliceDoc(from, to), alone ? prefix : "");
    return true;
  }

  async insertQuote(view, req, from, to, alone, original, prefix) {
    let result;
    try {
      result = await this.render(req, alone ? this.settings.style : "inline");
    } catch (e) {
      if (e instanceof RefError) { new Notice(e.message); return; }
      console.error("Bible Reference:", e);
      new Notice("Bible Reference: " + (e && e.message ? e.message : "something went wrong."));
      return;
    }
    // The text may have changed while the Bible was loading.
    if (view.state.doc.length < to || view.state.sliceDoc(from, to) !== original) return;
    let insert = result.text;
    let cursor;
    if (alone) {
      const before = insert;
      insert = prefixLines(insert, prefix);
      const shift = insert.length - before.length;
      const tail = prefix && prefix.trim() ? "\n" : "\n\n";
      cursor = result.cursor >= 0 ? from + result.cursor + Math.min(shift, prefix.length) : from + insert.length + tail.length;
      insert += tail;
    } else {
      cursor = result.cursor >= 0 ? from + result.cursor : from + insert.length;
    }
    view.dispatch({ changes: { from, to, insert }, selection: { anchor: cursor }, scrollIntoView: true, userEvent: "input" });
    view.focus();
  }

  /** Re-render the quote at the cursor (with the current settings, or from other Bibles). */
  async redoQuote(editor, codes) {
    const lines = editor.getValue().split("\n");
    const block = findQuoteBlock(lines, editor.getCursor().line);
    if (!block) { new Notice("Put the cursor in a Bible quote first."); return; }
    let text = block.request;
    if (codes) text = text.replace(/\([^()]*\)$/, `(${codes})`);
    const req = parseRequest(text, this.settings);
    if (!req) { new Notice("That quote's title isn't a reference I recognize."); return; }
    let result;
    try {
      result = await this.render(req, this.settings.style === "minimal" || this.settings.style === "footnote" ? "callout" : this.settings.style);
    } catch (e) {
      if (e instanceof RefError) { new Notice(e.message); return; }
      new Notice("Bible Reference: " + (e && e.message ? e.message : "something went wrong."));
      return;
    }
    const indent = (lines[block.from].match(/^\s*/) || [""])[0];
    const text2 = result.text.split("\n").map((l) => indent + l).join("\n");
    editor.replaceRange(text2, { line: block.from, ch: 0 }, { line: block.to, ch: lines[block.to].length });
  }

  lookupOptions(tr) {
    return { numbering: this.settings.numbering, name: tr.name, legacyScheme: tr.legacyScheme };
  }

  /** The quote's text for a request. style: callout | blockquote | minimal | footnote | inline. */
  async render(req, style) {
    const s = this.settings;
    if (req.mode === "compare") return this.renderCompare(req, style);
    if (req.mode === "interlinear") return this.renderInterlinear(req, style);
    if (req.mode === "parallel") {
      const items = [];
      for (const tr of req.translations) items.push(await this.quoteItem(req.ref, tr));
      const title = this.titleWithLink(req.ref, `(${req.translations.map((t) => t.code).join(", ")})`, req.translations[0]);
      const inlineTitle = `${req.ref.display}, ${req.translations.map((t) => t.code).join(" / ")}`;
      return formatParallel(items, { settings: s, style, layout: s.parallelLayout, title, inlineTitle });
    }
    const tr = req.translations[0];
    const item = await this.quoteItem(req.ref, tr);
    const code = item.title;
    if (tr.kind === "text") {
      const title = this.titleWithLink(req.ref, `(${code})`, tr);
      return formatQuote({ style, settings: s, verses: item.verses, tr, title, inlineTitle: `${req.ref.display}, ${code}`,
        footTitle: `${req.ref.display} (${code})`, script: tr.script, rtl: tr.dir === "rtl" });
    }
    // paste-only: link the whole title to where you can copy the verse
    const first = firstPassage(req.ref);
    const link = s.links && tr.link ? tr.link({ book: first.book, chapter: first.chapter, display: req.ref.display }) : null;
    const plain = `${req.ref.display} (${tr.code})`;
    const title = link ? `[${plain}](${link})` : plain;
    if (!item.lines) new Notice(`Paste the ${tr.code} text of ${req.ref.display}` + (link ? ` (the reference links to it on ${tr.site}).` : "."));
    return formatQuote({ style, settings: s, lines: item.lines, title, inlineTitle: `${req.ref.display}, ${tr.code}`, footTitle: plain });
  }

  titleWithLink(ref, tail, tr) {
    const link = linkFor(this.settings.linkTarget, firstPassage(ref), tr);
    if (!link) return `${ref.display} ${tail}`;
    if (link.startsWith("[[")) return `${link} ${tail}`;
    return `[${ref.display}](${link}) ${tail}`;
  }

  /** { tr, title: code + numbering note, verses | lines } for one Bible. */
  async quoteItem(ref, tr) {
    if (tr.kind === "text") {
      const data = await this.loadText(tr);
      const r = settleEsdras(ref, tr, this.settings.esdras);
      const verses = lookupVerses(r, data, this.lookupOptions(tr));
      const note = this.settings.numberNotes && verses.notes.length ? ` ${verses.notes.join("; ")}` : "";
      return { tr, title: tr.code + note, verses };
    }
    const remembered = this.memory[memoryKey(tr.code, ref.display)];
    return { tr, title: tr.code, lines: remembered ? remembered.text.split("\n") : null };
  }

  async renderCompare(req, style) {
    const s = this.settings;
    const codes = req.translations.length ? req.translations.map((t) => t.code) : s.compareSet;
    if (req.ref.parts.some((p) => !isNT(p.book))) throw new RefError("Comparing Greek editions works for the New Testament only.");
    const bad = codes.filter((c) => !GREEK_NT.includes(c));
    if (bad.length) throw new RefError(`${bad.join(", ")} isn't a Greek New Testament. Compare ${GREEK_NT.join(", ")}.`);
    const lists = [];
    for (const code of codes) {
      const data = await this.loadText(TRANSLATIONS[code]);
      let verses;
      try {
        verses = lookupVerses(req.ref, data, this.lookupOptions(TRANSLATIONS[code]));
      } catch (e) {
        if (!(e instanceof RefError)) throw e;
        verses = [];
      }
      lists.push({ code, verses });
    }
    // one set per typed verse, in order of the first edition that has it
    const sets = new Map();
    for (const l of lists) {
      for (const x of l.verses) {
        const key = `${x.tb} ${x.tc}:${x.tv}`;
        if (!sets.has(key)) sets.set(key, { key, label: x.tc === req.ref.parts[0].segments[0].c1 && !req.ref.parts.some((p) => p.segments.some((sg) => sg.c1 !== sg.c2)) ? `${x.tv}` : `${x.tc}:${x.tv}`, texts: {} });
        const set = sets.get(key);
        set.texts[l.code] = (set.texts[l.code] ? set.texts[l.code] + " " : "") + x.text;
      }
    }
    const verseSets = [...sets.values()].map((v) => ({ key: v.key, label: v.label, eds: codes.map((c) => ({ code: c, text: v.texts[c] || "" })) }));
    if (!verseSets.length) throw new RefError(`${req.ref.display} isn't in these editions.`);
    const body = formatCompare(verseSets, s);
    const title = this.titleWithLink(req.ref, `(${codes[0]} vs ${codes.slice(1).join(", ")})`, null);
    if (style === "inline" || style === "footnote") style = "callout";
    if (style === "blockquote") return { text: body.map((l) => `> ${l}`).join("\n") + `\n> — ${title}`, cursor: -1 };
    if (style === "minimal") return { text: body.join("\n"), cursor: -1 };
    return { text: `> ${calloutHead(s, "grc", title)}\n` + body.map((l) => `> ${l}`).join("\n"), cursor: -1 };
  }

  async renderInterlinear(req, style) {
    const s = this.settings;
    const nt = isNT(req.ref.parts[0].book);
    const tr = req.translations[0] || TRANSLATIONS[nt ? s.interlinearNT : "WLC"];
    if (!tr || !tr.words) throw new RefError(`Word data is available for ${TEXTS.filter((t) => t.words).map((t) => t.code).join(", ")}.`);
    if (req.ref.parts.some((p) => isNT(p.book) !== (tr.code !== "WLC"))) {
      throw new RefError(tr.code === "WLC" ? "The Hebrew word data covers the Old Testament only." : `${tr.code} word data covers the New Testament only.`);
    }
    const data = await this.loadText(tr);
    const words = await this.loadData2(tr.words);
    let lexicon = null;
    try {
      lexicon = (await this.loadData2("LEXICON")).entries;
    } catch (e) {
      console.warn("Bible Reference: lexicon unavailable", e);
    }
    const verses = lookupVerses(req.ref, data, this.lookupOptions(tr));
    const wv = verses.map((x) => ({ c: x.c, v: x.v, words: ((words.books[x.book] || [])[x.c - 1] || [])[x.v - 1] || [] }));
    const lines = formatInterlinear(wv, { hebrew: tr.code === "WLC", lexicon, layout: s.interlinearLayout, settings: s });
    const note = s.numberNotes && verses.notes.length ? ` ${verses.notes.join("; ")}` : "";
    const title = this.titleWithLink(req.ref, `(${tr.code} interlinear${note})`, tr);
    if (style === "blockquote") return { text: lines.map((l) => `> ${l}`).join("\n") + `\n> — ${title}`, cursor: -1 };
    if (style === "minimal") return { text: lines.join("\n"), cursor: -1 };
    return { text: `> ${calloutHead(s, tr.script, title)}\n` + lines.map((l) => `> ${l}`).join("\n"), cursor: -1 };
  }

  /* --- Downloads -------------------------------------------------------------------------------- */

  folder() {
    return `${this.manifest.dir}/bibles`;
  }

  async scanInstalled() {
    const adapter = this.app.vault.adapter;
    const status = {};
    for (const code of Object.keys(DATA_FILES)) {
      const f = DATA_FILES[code].file;
      const tr = TRANSLATIONS[code];
      if (await adapter.exists(`${this.folder()}/${f}.gz`) || await adapter.exists(`${this.folder()}/${f}`)) {
        status[code] = { state: "installed", rev: this.settings.installed[code] || 1 };
      } else if (tr && tr.legacy && await adapter.exists(`${this.manifest.dir}/${tr.legacy}`)) {
        status[code] = { state: "legacy", rev: 0 };
      } else {
        status[code] = { state: "missing", rev: 0 };
      }
    }
    for (const tr of TEXTS) {
      if (!status[tr.code] && tr.legacy && await adapter.exists(`${this.manifest.dir}/${tr.legacy}`)) status[tr.code] = { state: "legacy", rev: 0 };
    }
    this.status = status;
    return status;
  }

  loadText(tr) {
    return this.loadData2(tr.code);
  }

  /** A Bible, word data or the lexicon: from memory, the plugin folder, or downloaded once. */
  loadData2(code) {
    if (this.texts[code]) return Promise.resolve(this.texts[code]);
    if (this.loading[code]) return this.loading[code];
    const p = (async () => {
      const adapter = this.app.vault.adapter;
      const df = DATA_FILES[code];
      const tr = TRANSLATIONS[code];
      let data = null;
      if (df) {
        const gzPath = `${this.folder()}/${df.file}.gz`;
        const jsonPath = `${this.folder()}/${df.file}`;
        if (await adapter.exists(gzPath)) data = JSON.parse(await gunzipToText(await adapter.readBinary(gzPath)));
        else if (await adapter.exists(jsonPath)) data = JSON.parse(await adapter.read(jsonPath));
      }
      if (!data && tr && tr.legacy && await adapter.exists(`${this.manifest.dir}/${tr.legacy}`)) {
        data = JSON.parse(await adapter.read(`${this.manifest.dir}/${tr.legacy}`));
      }
      if (!data) data = await this.download(code, false);
      if (!data || !(data.books || data.entries)) throw new Error(`${code} isn't a Bible Reference data file.`);
      this.texts[code] = data;
      return data;
    })();
    this.loading[code] = p;
    p.then(() => { delete this.loading[code]; }, () => { delete this.loading[code]; });
    return p;
  }

  /** Downloads a file from the data release, checks it, and keeps it (compressed when possible). */
  async download(code, replace) {
    const df = DATA_FILES[code];
    if (!df) throw new Error(`There's no download for ${code}.`);
    const tr = TRANSLATIONS[code];
    const label = tr ? tr.code : code;
    const adapter = this.app.vault.adapter;
    const note = new Notice(`Bible Reference: downloading ${label} (${formatSize(canGunzip() ? df.gz : df.raw)}, once)…`, 0);
    try {
      let text;
      let keep;
      if (canGunzip()) {
        const res = await requestUrl({ url: `${RELEASE_URL}/${DATA_TAG}/${df.file}.gz` });
        const buf = res.arrayBuffer;
        if (await sha256(buf) !== df.sha) throw new Error(`the downloaded ${label} file is damaged; try again.`);
        text = await gunzipToText(buf);
        keep = { path: `${this.folder()}/${df.file}.gz`, binary: buf };
      } else {
        const res = await requestUrl({ url: `${RELEASE_URL}/${DATA_TAG}/${df.file}` });
        text = res.text;
        keep = { path: `${this.folder()}/${df.file}`, text };
      }
      const data = JSON.parse(text);
      if (!(await adapter.exists(this.folder()))) await adapter.mkdir(this.folder());
      if (keep.binary) await adapter.writeBinary(keep.path, keep.binary);
      else await adapter.write(keep.path, keep.text);
      // the 0.1 file of the same Bible is no longer needed
      if (tr && tr.legacy && await adapter.exists(`${this.manifest.dir}/${tr.legacy}`)) await adapter.remove(`${this.manifest.dir}/${tr.legacy}`);
      this.settings.installed[code] = df.rev;
      this.status[code] = { state: "installed", rev: df.rev };
      this.saveAll();
      if (replace) this.texts[code] = data;
      return data;
    } catch (e) {
      if (e && (e.status || /net::|Failed to fetch|ENOTFOUND|ERR_/.test(String(e.message || e)))) {
        throw new Error(`couldn't download ${label}. Check your internet connection and try again.`);
      }
      throw e;
    } finally {
      note.hide();
    }
  }

  async removeData(code) {
    const adapter = this.app.vault.adapter;
    const df = DATA_FILES[code];
    const tr = TRANSLATIONS[code];
    for (const path of [df && `${this.folder()}/${df.file}.gz`, df && `${this.folder()}/${df.file}`, tr && tr.legacy && `${this.manifest.dir}/${tr.legacy}`]) {
      if (path && await adapter.exists(path)) await adapter.remove(path);
    }
    delete this.texts[code];
    delete this.settings.installed[code];
    this.status[code] = { state: "missing", rev: 0 };
    this.saveAll();
  }

  reportLoadError(tr, e) {
    console.error("Bible Reference:", e);
    new Notice(`Bible Reference: ${e && e.message ? e.message : `couldn't load ${tr.code}.`}`);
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

/** The part of a line before a quote, if it's only list or quote markers ("1. ", "- ", "> ", indentation). */
function listPrefix(before) {
  return /^\s*(?:(?:[-*+]|\d+[.)])\s+(?:\[.\]\s+)?)?(?:>\s?)*$/.test(before) ? before : null;
}

function canGunzip() {
  return typeof DecompressionStream === "function";
}

async function gunzipToText(buf) {
  const stream = new Blob([buf]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).text();
}

async function sha256(buf) {
  if (!(typeof crypto !== "undefined" && crypto.subtle)) return null;
  const h = await crypto.subtle.digest("SHA-256", buf);
  return Array.from(new Uint8Array(h)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

// Pure functions, for testing outside Obsidian.
BibleReferencePlugin.lib = {
  BOOKS, BOOK_ORDER, TEXTS, PASTE, TRANSLATIONS, DATA_FILES, findBook, findTranslation, parseReference, parseRequest,
  settleEsdras, lookupVerses, typedChapter, psalmPieces, jerPiecesLxx, compactVerses, formatQuote, formatParallel,
  verseLines, prefixLines, listPrefix, hebrewMarks, toSuperscript, normGreek, greekTokens, lcsPairs, compareVerse,
  markBase, formatCompare, decodeRobinson, decodeOshb, strongOf, formatInterlinear, formatStrongs, linkFor,
  scanQuotes, findQuoteBlock, plainQuoteText, memoryKey, stripLinks, RefError, DEFAULT_SETTINGS, MAX_VERSES,
};

module.exports = BibleReferencePlugin;
