"""
The Bibles the plugin offers, and where each comes from. build_data.py builds one file per entry;
`build_data.py catalog` prints the matching block for main.js.

numbering: how the source numbers its verses, which decides how its verse map is made:
  kjv      English (KJV) numbering; books whose verses differ from the KJV are aligned to it
  vulgate  Douay-Rheims / Vulgate (Greek/Latin psalm numbers, Catholic Daniel and Esther)
  lxx      Septuagint (as vulgate, plus the Septuagint's order in Jeremiah)
  hebrew   Hebrew (Westminster Leningrad Codex)
  greeknt  a Greek New Testament (aligned to the Textus Receptus, which has KJV numbering)
same_as: reuse the verse map of another entry (same edition, other language), after checking that
  both have exactly the same verses.
"""

EBIBLE = "https://ebible.org/Scriptures/{id}_vpl.zip"

SOURCES = [
    # --- Catholic -------------------------------------------------------------------------------
    dict(code="DRA", name="Douay-Rheims (Challoner revision)", group="Catholic", lang="en",
         reader="getbible", fetch="https://api.getbible.net/v2/douayrheims.json", numbering="vulgate",
         license="Public Domain", attribution="",
         source="getbible.net douayrheims v2.0 (from sacredbible.org); 3 missing verses from the 1899 edition",
         aliases=["DRA", "DR", "DRB", "DRC", "DOUAY", "DOUAYRHEIMS", "RHEIMS"]),
    dict(code="WEBC", name="World English Bible, Catholic Edition", group="Catholic", lang="en",
         reader="vpl", ebible="eng-web-c", numbering="kjv", license="Public Domain",
         attribution="", source="eBible.org eng-web-c", aliases=["WEBC", "WEBCATHOLIC", "WEBCE"]),
    dict(code="VULG", name="Clementine Vulgate", group="Catholic", lang="la", script="la",
         reader="getbible", fetch="https://api.getbible.net/v2/vulgate.json", numbering="vulgate", same_as="DRA",
         license="Public Domain", attribution="", source="getbible.net vulgate v2.0.1 (Clementine Vulgate Project)",
         aliases=["VULG", "VULGATE", "VUL", "VG", "CLEM", "CLEMENTINE", "VULGATACLEMENTINA"]),
    # --- Protestant -----------------------------------------------------------------------------
    dict(code="KJV", name="King James Version (1769), with Apocrypha", group="Protestant", lang="en",
         reader="vpl", ebible="eng-kjv", numbering="kjv", license="Public Domain", attribution="",
         source="eBible.org eng-kjv", aliases=["KJV", "AV", "KJVA", "AUTHORIZED", "AUTHORIZEDVERSION", "KINGJAMES"]),
    dict(code="BSB", name="Berean Standard Bible", group="Protestant", lang="en", reader="vpl", ebible="engbsb",
         numbering="kjv", license="Public Domain", attribution="", source="eBible.org engbsb",
         aliases=["BSB", "BEREAN"]),
    dict(code="WEB", name="World English Bible", group="Protestant", lang="en", reader="vpl", ebible="engwebp",
         numbering="kjv", license="Public Domain", attribution="", source="eBible.org engwebp",
         aliases=["WEB", "WORLDENGLISH"]),
    dict(code="ASV", name="American Standard Version (1901)", group="Protestant", lang="en", reader="vpl",
         ebible="eng-asv", numbering="kjv", license="Public Domain", attribution="", source="eBible.org eng-asv",
         aliases=["ASV"]),
    dict(code="LSV", name="Literal Standard Version", group="Protestant", lang="en", reader="vpl",
         ebible="englsv", numbering="kjv", license="CC BY-SA 4.0",
         attribution="Literal Standard Version, © 2020 Covenant Press, CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/)",
         source="eBible.org englsv", aliases=["LSV"]),
    dict(code="YLT", name="Young's Literal Translation (1898)", group="Protestant", lang="en", reader="vpl",
         ebible="engylt", numbering="kjv", license="Public Domain", attribution="", source="eBible.org engylt",
         aliases=["YLT", "YOUNG", "YOUNGS"]),
    dict(code="DBY", name="Darby Translation (1890)", group="Protestant", lang="en", reader="vpl",
         ebible="engDBY", numbering="kjv", license="Public Domain", attribution="", source="eBible.org engDBY",
         aliases=["DBY", "DARBY"]),
    dict(code="WBS", name="Noah Webster's Bible (1833)", group="Protestant", lang="en", reader="vpl",
         ebible="engwebster", numbering="kjv", license="Public Domain", attribution="",
         source="eBible.org engwebster", aliases=["WBS", "WEBSTER"]),
    dict(code="RV", name="Revised Version (1895), with Apocrypha", group="Protestant", lang="en", reader="vpl",
         ebible="eng-rv", numbering="kjv", license="Public Domain", attribution="", source="eBible.org eng-rv",
         aliases=["RV", "ERV", "REVISEDVERSION"]),
    dict(code="GNV", name="Geneva Bible (1599)", group="Protestant", lang="en", reader="vpl", ebible="enggnv",
         numbering="kjv", license="Public Domain", attribution="", source="eBible.org enggnv",
         aliases=["GNV", "GENEVA", "GB1599"]),
    dict(code="TNT", name="Tyndale New Testament (1534)", group="Protestant", lang="en", reader="vpl",
         ebible="engtnt", numbering="kjv", license="Public Domain", attribution="", source="eBible.org engtnt",
         aliases=["TNT", "TYNDALE"]),
    # --- Jewish ---------------------------------------------------------------------------------
    dict(code="JPS", name="JPS Tanakh (1917)", group="Jewish", lang="en", reader="vpl", ebible="engjps",
         numbering="kjv", license="Public Domain", attribution="", source="eBible.org engjps",
         aliases=["JPS", "JPS1917", "OJPS", "TANAKH"]),
    # --- Orthodox / Septuagint ------------------------------------------------------------------
    dict(code="LXXE", name="Septuagint in English (Brenton, 1851)", group="Orthodox / Septuagint", lang="en",
         reader="vpl", ebible="eng-Brenton", structure="brenton", numbering="lxx", license="Public Domain",
         attribution="", source="eBible.org eng-Brenton", skip_books=["1Esd", "PrMan", "3Macc", "4Macc"],
         aliases=["LXXE", "LXXEN", "LXXENG", "BRENTON", "LXXENGLISH"]),
    dict(code="LXX2012", name="Septuagint in English, updated Brenton (2012)", group="Orthodox / Septuagint",
         lang="en", reader="vpl", ebible="englxxup", structure="brenton", numbering="lxx",
         license="Public Domain", attribution="", source="eBible.org englxxup (Brenton, updated by Adam Boyd, CC0)",
         aliases=["LXX2012", "LXXUP", "UPDATEDBRENTON"]),
    dict(code="LXX", name="Septuagint (Greek), Brenton's edition", group="Orthodox / Septuagint", lang="grc",
         script="grc", reader="vpl", ebible="grcbrent", structure="brenton", numbering="lxx", same_as="LXXE",
         license="Public Domain", attribution="", source="eBible.org grcbrent",
         skip_books=["1Esd", "PrMan", "3Macc", "4Macc"], aliases=["LXX", "SEPTUAGINT", "LXXG", "LXXGREEK"]),
    # --- Original languages ---------------------------------------------------------------------
    dict(code="WLC", name="Hebrew Bible (Westminster Leningrad Codex)", group="Original languages", lang="he",
         script="he", dir="rtl", reader="oshb", numbering="hebrew",
         license="Public Domain (text); OSHB morphology CC BY 4.0",
         attribution="Hebrew text: Westminster Leningrad Codex, from the Open Scriptures Hebrew Bible (https://github.com/openscriptures/morphhb), CC BY 4.0",
         source="openscriptures/morphhb", words="words-wlc.json", aliases=["WLC", "MT", "BHS", "MASORETIC", "OSHB"]),
    dict(code="SBLGNT", name="SBL Greek New Testament (2010)", group="Original languages", lang="grc",
         script="grc", reader="vpl", ebible="grcsbl", numbering="greeknt", license="CC BY 4.0",
         attribution="The Greek New Testament: SBL Edition, © 2010 Society of Biblical Literature and Logos Bible Software, CC BY 4.0",
         source="eBible.org grcsbl (SBLGNT, LogosBible/SBLGNT 2023-07-10)", aliases=["SBLGNT", "SBL"]),
    dict(code="BYZ", name="Byzantine Text (Robinson-Pierpont 2018)", group="Original languages", lang="grc",
         script="grc", reader="byz", numbering="greeknt", license="Public Domain",
         attribution="", source="byztxt/byzantine-majority-text rp2018-2023", words="words-byz.json",
         aliases=["BYZ", "RP", "RP2018", "MAJORITY", "MAJORITYTEXT", "BYZANTINE"]),
    dict(code="TR", name="Textus Receptus (eBible.org, Scrivener-based)", group="Original languages",
         lang="grc", script="grc", reader="vpl", ebible="grctr", numbering="greeknt", license="Public Domain",
         attribution="", source="eBible.org grctr", aliases=["TR", "TEXTUSRECEPTUS", "SCRIVENER"]),
    dict(code="NA1904", name="Nestle 1904", group="Original languages", lang="grc", script="grc",
         reader="na1904", numbering="greeknt", license="Public Domain (text); morphology CC0",
         attribution="", source="biblicalhumanities/Nestle1904", words="words-na1904.json",
         aliases=["NA1904", "NESTLE", "NESTLE1904"]),
    dict(code="WH", name="Westcott-Hort (1881), unaccented", group="Original languages", lang="grc",
         script="grc", reader="wh", numbering="greeknt", license="Public Domain", attribution="",
         source="byztxt/greektext-westcott-hort", aliases=["WH", "WESTCOTTHORT", "WESTCOTT"]),
    dict(code="TISCH", name="Tischendorf 8th edition", group="Original languages", lang="grc", script="grc",
         reader="vpl", ebible="grc-tisch", numbering="greeknt", license="Public Domain", attribution="",
         source="eBible.org grc-tisch", aliases=["TISCH", "TISCHENDORF"]),
]

# Paste-only translations (under copyright, no legal way to fetch them): the plugin makes an empty
# quote, links to a site that has them, and remembers what you paste.
PASTE = ["NABRE", "NRSV-CE", "ESV-CE", "ESV", "NIV", "NASB", "NKJV", "CSB", "NRSV", "RSV2CE", "NJB"]

LEXICON = dict(file="lexicon.json", license="CC BY 4.0",
               attribution="Lexicon: STEPBible.org Translators Brief lexicons (TBESG, TBESH), Tyndale House Cambridge, CC BY 4.0")
