# Texts and data used by Bible Reference

The plugin's own code is MIT licensed (see LICENSE). The Bible texts, word data and lexicon it downloads are separate works with their own licenses, listed here. Every file is built by `tools/build_data.py` from the sources below and published on this repository's `bibles-1` release.

## Bibles

| Code | Text | Source | License |
| --- | --- | --- | --- |
| DRA | Douay-Rheims, Challoner revision | getbible.net `douayrheims` v2.0 (from sacredbible.org); 1 Kings 17:19, Proverbs 30:29 and Baruch 6:37 from the 1899 American edition | Public domain |
| WEBC | World English Bible, Catholic Edition | eBible.org `eng-web-c` | Public domain |
| VULG | Clementine Vulgate | getbible.net `vulgate` v2.0.1 (Clementine Vulgate Project) | Public domain |
| KJV | King James Version (1769) with Apocrypha | eBible.org `eng-kjv` | Public domain (outside the UK) |
| BSB | Berean Standard Bible | eBible.org `engbsb` | Public domain (dedicated 2023) |
| WEB | World English Bible | eBible.org `engwebp` | Public domain |
| ASV | American Standard Version | eBible.org `eng-asv` | Public domain |
| LSV | Literal Standard Version | eBible.org `englsv` | CC BY-SA 4.0, see below |
| YLT | Young's Literal Translation | eBible.org `engylt` | Public domain |
| DBY | Darby Translation | eBible.org `engDBY` | Public domain |
| WBS | Noah Webster's Bible | eBible.org `engwebster` | Public domain |
| RV | Revised Version with Apocrypha | eBible.org `eng-rv` | Public domain |
| GNV | Geneva Bible (1599) | eBible.org `enggnv` | Public domain |
| TNT | Tyndale New Testament | eBible.org `engtnt` | Public domain |
| JPS | JPS Tanakh (1917) | eBible.org `engjps` | Public domain |
| LXXE | Brenton's English Septuagint | eBible.org `eng-Brenton` | Public domain |
| LXX2012 | Updated Brenton Septuagint (Adam Boyd) | eBible.org `englxxup` | Public domain (CC0) |
| LXX | Greek Septuagint, Brenton's edition | eBible.org `grcbrent` | Public domain |
| WLC | Westminster Leningrad Codex | Open Scriptures Hebrew Bible, github.com/openscriptures/morphhb | Text public domain; OSHB data CC BY 4.0, see below |
| SBLGNT | SBL Greek New Testament | eBible.org `grcsbl` (LogosBible/SBLGNT) | CC BY 4.0, see below |
| BYZ | Robinson-Pierpont Byzantine Textform 2018 | github.com/byztxt/byzantine-majority-text | Public domain |
| TR | Textus Receptus (Scrivener) | eBible.org `grctr` | Public domain |
| NA1904 | Nestle 1904 | github.com/biblicalhumanities/Nestle1904 | Text public domain; morphology CC0 |
| WH | Westcott-Hort 1881 | github.com/byztxt/greektext-westcott-hort | Public domain |
| TISCH | Tischendorf 8th edition | eBible.org `grc-tisch` | Public domain |

## Word data and lexicon

| File | Contents | Source | License |
| --- | --- | --- | --- |
| words-wlc.json | Hebrew words: lemmas (Strong's numbers) and morphology | Open Scriptures Hebrew Bible | CC BY 4.0, see below |
| words-byz.json | Greek words of the Byzantine Text: Strong's numbers and parsing | byztxt/byzantine-majority-text | Public domain |
| words-na1904.json | Greek words of the Nestle 1904: Strong's numbers, parsing and English glosses | biblicalhumanities/Nestle1904 | CC0 / public domain |
| lexicon.json | Brief Greek and Hebrew lexicon entries | STEPBible.org, TBESG and TBESH | CC BY 4.0, see below |

## Attributions required by the licenses

- **SBLGNT:** *The Greek New Testament: SBL Edition.* © 2010 Society of Biblical Literature and Logos Bible Software. Licensed under CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/).
- **LSV:** *Literal Standard Version.* © 2020 Covenant Press. Licensed under CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/). The plugin's `lsv.json` is the LSV text rearranged into this plugin's format, and is shared under the same license.
- **Open Scriptures Hebrew Bible:** Hebrew text and morphology from the Open Scriptures Hebrew Bible (https://github.com/openscriptures/morphhb), CC BY 4.0. The text is the Westminster Leningrad Codex.
- **STEPBible lexicons:** Data created by www.STEPBible.org, based on work at Tyndale House Cambridge: *Translators Brief lexicon of Extended Strongs for Greek* (TBESG) and *for Hebrew* (TBESH). Licensed under CC BY 4.0.

## What changed

The build tool only reorganizes these texts. It:
- removes footnote markers and editorial signs;
- merges lettered sub-verses (for example Esther 1:1a–1:1r) into their verse;
- writes each Bible as one JSON file, with maps between verse-numbering systems computed by aligning each text with the King James Version.

The words of the texts are not changed. One exception is the Westcott-Hort, which is converted from Beta Code into Greek letters (without accents, as in its source).
