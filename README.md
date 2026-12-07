# Obsidian Bible Reference

Type a Bible reference in a note, press **Enter**, and the verse is quoted for you.

- **25 public-domain and openly licensed Bibles**: Catholic, Protestant, Jewish and Orthodox translations, and the Hebrew, Greek and Latin texts. Each is downloaded once, the first time you use it, and then works offline.
- **Every canon**: the Catholic deuterocanon, the Protestant Apocrypha (1–2 Esdras, the Prayer of Manasseh), 3–4 Maccabees and Psalm 151.
- **Numbering handled for you**: type references the way your Bible numbers them, and each Bible finds the right verse (psalm numbers, Malachi 3/4, Septuagint Jeremiah, Daniel's Greek parts…).
- **For study**: quotes side by side (`John 1:1 (SBLGNT, KJV)`), Greek editions compared with their differences marked (`John 1:18 (compare)`), and word-by-word Greek and Hebrew with Strong's numbers and parsing (`John 1:1 (interlinear)`).
- Copyrighted translations (NABRE, NRSV-CE, ESV, NIV…) can't be fetched by any app; for those, the plugin makes an empty quote linked to the text, and remembers what you paste.

## How to quote a verse

Write the reference as inline code (between backticks), then press **Enter** right after it:

```
`John 3:16`
```

becomes

> [!quote] John 3:16 (WEB)
> For God so loved the world, that he gave his only born Son, that whoever believes in him should not perish, but have eternal life.

To pick a Bible, put its code in brackets: `` `John 3:16 (KJV)` ``. Without brackets, your default Bible is used. The first time you start the plugin it asks which one that is; you can change it in Settings → Bible Reference.

- **On a line of its own**, the reference becomes a callout. In settings you can choose a blockquote, just the text, or a quotation with a footnote instead. This works inside lists and quotes too: `` 1. `John 3:16` `` keeps the list item.
- **In the middle of a sentence**, it becomes an inline quotation, for example: As Jesus said, “Blessed are the poor in spirit: for theirs is the kingdom of heaven.” (Matthew 5:3, KJV)

If the inline code isn't a Bible reference (`` `npm install` ``, say), Enter works as usual.

You can also run **Insert Bible quote** from the command palette (or give it a hotkey). It asks for a reference, or uses the text you have selected.

## What you can type

| You type | You get |
| --- | --- |
| `John 3:16` | one verse |
| `John 3:16-18` | a range of verses |
| `John 3:16, 18, 20-22` | several verses |
| `John 3:16f`, `John 3:16ff` | the next verse, the rest of the chapter |
| `John 3` | a whole chapter |
| `John 3-4` | several chapters |
| `John 3:36-4:2` | a range across chapters |
| `Rom 5:8; 1 John 4:8` | several references, separated by `;` |
| `Jude 3` | books with one chapter can skip the chapter |

**Book names**
- Abbreviations work: `Jn`, `Mt`, `1 Cor`, `I Cor`, `1st Cor`, `Sir`, `Wis`, `Tob`, `Jdt`, `1 Macc`, `Bar`, `Rev`…
- Unambiguous beginnings of names work too (`Matth`, `Philipp`), and accents are ignored (`Génesis`).
- Older names are understood as well: Ecclesiasticus, Canticle of Canticles, Apocalypse, Paralipomenon, Josue, Osee, Abdias, Sophonias, Aggeus, Tobias, 3–4 Kings (= 1–2 Kings).

**1 and 2 Esdras**
- In the Douay-Rheims and the Vulgate they mean Ezra and Nehemiah. In the KJV Apocrypha and the Septuagint they are other books.
- The plugin goes by the Bible you quote. You can fix the meaning in settings.
- `3 Esdras` and `4 Esdras` always mean the books called 1 and 2 Esdras in English Bibles.

**Greek additions and the Letter of Jeremiah**
- The Greek parts of Daniel can be cited by their own names: `Susanna 45`, `Bel 3`, `Prayer of Azariah 1-3` (or `Song of the Three`).
- The Letter of Jeremiah is Baruch 6: `Letter of Jeremiah 3` or `EpJer 3`.
- The Greek parts of Esther use the chapter numbers of the Douay-Rheims and the KJV Apocrypha, Esther 10:4–16:24.

**Other forms**
- A dot works instead of a colon (`John 3.16`).
- Letters after a verse are ignored (`John 3:16a`).
- At most 500 verses are quoted at once.

## Bibles

The plugin quotes the Bibles below itself. Each file is downloaded from this plugin's GitHub page the first time you use it, or from **Settings → Bible Reference → Bibles**, where you can also remove them. A whole Bible is about 1–1.5 MB; a New Testament is about 0.4 MB.

| Code | Bible | Contents |
| --- | --- | --- |
| **Catholic** | | |
| `DRA` | Douay-Rheims (Challoner revision) | Catholic canon |
| `WEBC` | World English Bible, Catholic Edition | Catholic canon |
| `VULG` | Clementine Vulgate (Latin) | Catholic canon |
| **Protestant** | | |
| `KJV` | King James Version (1769), with the Apocrypha | |
| `BSB` | Berean Standard Bible | |
| `WEB` | World English Bible | |
| `ASV` | American Standard Version (1901) | |
| `LSV` | Literal Standard Version (CC BY-SA 4.0) | |
| `YLT` | Young's Literal Translation (1898) | |
| `DBY` | Darby Translation (1890) | |
| `WBS` | Noah Webster's Bible (1833) | |
| `RV` | Revised Version (1895), with the Apocrypha | |
| `GNV` | Geneva Bible (1599) | |
| `TNT` | Tyndale New Testament (1534) | New Testament |
| **Jewish** | | |
| `JPS` | JPS Tanakh (1917) | Hebrew Bible |
| **Orthodox / Septuagint** | | |
| `LXXE` | Septuagint in English (Brenton, 1851) | Old Testament |
| `LXX2012` | Septuagint in English, updated Brenton (2012) | Old Testament, with 1 Esdras, the Prayer of Manasseh, 3–4 Maccabees |
| `LXX` | Septuagint in Greek, as printed in Brenton's edition | Old Testament |
| **Original languages** | | |
| `WLC` | Hebrew Bible (Westminster Leningrad Codex) | Hebrew Bible |
| `SBLGNT` | SBL Greek New Testament (2010, CC BY 4.0) | New Testament |
| `BYZ` | Byzantine Text (Robinson-Pierpont 2018) | New Testament |
| `TR` | Textus Receptus (Scrivener) | New Testament |
| `NA1904` | Nestle 1904 | New Testament |
| `WH` | Westcott-Hort (1881), without accents | New Testament |
| `TISCH` | Tischendorf, 8th edition | New Testament |

Other names work too: `(Vulgate)`, `(Septuagint)`, `(Brenton)`, `(AV)`, `(Douay)`… Some names depend on the testament:
- `(Greek)` means the Septuagint in the Old Testament and the SBLGNT in the New.
- `(Hebrew)` means the WLC.
- `(Latin)` means the Vulgate.

Greek and Hebrew quotes are marked `> [!quote|grc]` and `> [!quote|he]`. They're shown in a Greek or Hebrew font, and Hebrew reads right to left. For the Hebrew, the setting **Hebrew marks** keeps the vowel points and cantillation marks, only the vowels, or only the consonants.

### Translations you paste yourself

| Code | Translation | Link |
| --- | --- | --- |
| `NABRE` | New American Bible, Revised Edition | USCCB |
| `NRSV-CE` | New Revised Standard Version, Catholic Edition | Bible Gateway |
| `ESV-CE` | English Standard Version, Catholic Edition | |
| `RSV2CE` | Revised Standard Version, Second Catholic Edition | |
| `NJB` | New Jerusalem Bible | |
| `ESV`, `NIV`, `NASB`, `NKJV`, `CSB`, `NRSV`, `NLT` | | Bible Gateway |

These are under copyright, and no service lets an app like this one fetch them. Some API services carry a few of them, but they require a license for each app, and their terms forbid keeping verses. So there's no API key to enter. Any other code you type, such as `(NAB1970)`, works the same way.

When you quote `` `John 3:16 (NABRE)` ``, the plugin makes an empty quote with the cursor inside it. The title links to the chapter, where you can copy the verse:

```
> [!quote] [John 3:16 (NABRE)](https://bible.usccb.org/bible/john/3)
> (paste the verse here)
```

Paste the verse in. The plugin **remembers** what you pasted, so the next time you quote `John 3:16 (NABRE)` it's filled in instantly. Quotes you typed in this format yourself are remembered too.

The memory is kept only on your computer, in this plugin's `data.json`, and is never sent anywhere. You can turn it off, or forget everything, in settings. When you quote these translations in a paper, follow the publisher's citation rules.

## Verse numbering

Bibles number some passages differently. Choose in settings how *you* write references (**Verse numbers you type**), and each Bible finds the right verse:

| Setting | Psalm of the Good Shepherd | “Have mercy on me, O God” | Malachi | Joel |
| --- | --- | --- | --- | --- |
| English (KJV, NRSV, ESV, NIV) | Psalm 23 | Psalm 51:1 | 4 chapters | 3 chapters |
| Hebrew / NABRE (psalm titles are verses) | Psalm 23 | Psalm 51:3 | 3 chapters | 4 chapters |
| Douay-Rheims / Vulgate / Septuagint | Psalm 22 | Psalm 50:3 | 4 chapters | 3 chapters |

When the Bible you quote numbers the passage differently, its own numbers are added to the title. For example:
- `` `Psalm 23:1 (DRA)` `` is titled *Psalm 23:1 (DRA Ps 22:1)*.
- `` `Jer 31:31 (LXXE)` `` is titled *Jeremiah 31:31 (LXXE Jer 38:31)*, because the Septuagint orders Jeremiah's chapters differently.

The same works for Daniel's Greek parts, the Romans doxology (Romans 16:25–27, which the Byzantine Text places after 14:23), 3 John 14/15, Revelation 12:18/13:1 and others.

The verse maps were made by aligning every Bible to the King James Version verse by verse. For the Hebrew and English numbering they use the Open Scriptures Hebrew Bible's verse map.

A few passages have no counterpart:
- The Douay-Rheims's Tobit and Judith are translated from the Latin, which is a different text from the Greek.
- The Greek Jeremiah is about an eighth shorter.

Quoting such a verse on its own gives the Bible's own verse of that number, or a message.

## Side by side

Name several Bibles, separated by commas (or `+`, `|`, `/`):

```
`John 1:1-3 (SBLGNT, KJV)`
```

This gives one callout with a box for each Bible. Set **Side-by-side layout** to *Table* to line up the verses in rows instead. In the middle of a sentence you get “…” / “…” (John 1:1, SBLGNT / KJV).

## Comparing Greek editions

```
`John 1:18 (compare)`
```

This compares the Greek New Testaments you choose in settings. By default it uses all six, and the first is the base text. Words that differ are highlighted, and each difference is listed with the editions that read it:

> [!quote|grc] John 1:18 (SBLGNT vs BYZ, TR, NA1904, WH, TISCH)
> ¹⁸θεὸν οὐδεὶς ἑώρακεν πώποτε· ==⸆== μονογενὴς ==θεὸς== ὁ ὢν εἰς τὸν κόλπον τοῦ πατρὸς ἐκεῖνος ἐξηγήσατο.
>
> **18** om.] SBLGNT NA1904 WH ‖ ὁ BYZ TR TISCH
> **18** θεὸς] SBLGNT NA1904 WH ‖ υἱός BYZ TR TISCH

Ways to choose editions and adjust the output:
- `(compare: BYZ, TR)` compares only those editions.
- `(SBLGNT vs TR vs WH)` does the same, with the first as the base.
- Differences only in spelling (accents, movable ν, ει/ι) are left out unless you turn on **Show spelling differences**.
- The **Comparison layout** *Each edition on its own line* prints the editions one under another instead.
- Verses an edition leaves out (Acts 8:37, for example) are marked “om. verse”.

## Word study

```
`John 1:1 (interlinear)`
`Gen 1:1 (interlinear)`
```

This quotes the Greek or the Hebrew word by word: each word with its transliteration, Strong's number, parsing and English gloss. The Greek is the Nestle 1904 by default, or the Byzantine Text.
- Hover over a parsing code to read it in words (“verb imperfect active indicative 3rd person singular”).
- `(BYZ interlinear)` or `(WLC words)` picks the text.
- The layout can also be a table or a list.

The command **Look up a Strong's number** inserts the lexicon entry for a number such as `G3056` or `H430` (select it first, or type it), with links to STEPBible and Blue Letter Bible.

The word data and the lexicon are separate downloads (1–2.5 MB each). Each is downloaded the first time you use it.

## Commands

- **Insert Bible quote**
- **Refresh the Bible quote at the cursor**: quote it again, with your current settings
- **Quote the Bible quote at the cursor from another Bible**: for example change a KJV quote to the ESV, or to `SBLGNT, KJV`
- **Copy the Bible quote at the cursor without verse numbers**
- **Look up a Strong's number**
- **Choose your default Bible**

## Settings

- **Default Bible** and **Verse numbers you type**
- **Quote style:** callout; blockquote with “— John 3:16 (KJV)” underneath; just the text; or a quotation with a footnote
- **Callout type** (`quote` by default; any type, such as `cite`) and **Fold callouts**
- **Verse numbers:** small raised numbers (¹²³, or HTML `<sup>`), bold, or none. Also **Number a single verse** and **Each verse on its own line**.
- **Note different numbering** in the title
- **Link the reference to:** nothing, Bible Gateway, STEPBible, Bible Hub, Blue Letter Bible, the USCCB, or a note for the chapter (`[[John 3|John 3:16]]`, for backlinks)
- **Hebrew marks**, and what **1 and 2 Esdras** mean
- Side-by-side, comparison and interlinear layouts
- **Bibles**: download, update or remove each Bible and the word data
- **Link to the text** and **Remember pasted verses**, for the translations you paste yourself

## Install

Install **Bible Reference** from Settings → Community plugins. To install by hand, download `main.js`, `manifest.json` and `styles.css` from the latest [release](../../releases/latest) into `.obsidian/plugins/bible-reference/` in your vault, then turn the plugin on.

**Network use:** the plugin connects to the internet only to download a Bible or the word data you ask for, from this plugin's GitHub releases. Each file is checked against a SHA-256 hash and kept in the plugin's `bibles` folder. Nothing about you or your notes is ever sent.

**Upgrading from 0.1:** your settings, default Bible and remembered verses are kept, and your Bible files keep working. In settings they show as *old format*. **Update** replaces them with the new files, which have the verse maps.

## Where the texts come from

All the Bibles are in the public domain, except the SBLGNT (CC BY 4.0) and the LSV (CC BY-SA 4.0). The word data and lexicon are CC BY 4.0 or CC0. Sources and the attributions the licenses require are in [THIRD_PARTY.md](THIRD_PARTY.md). `tools/build_data.py` rebuilds every file from those sources.

## License

The plugin is MIT licensed. The texts keep their own licenses; see [THIRD_PARTY.md](THIRD_PARTY.md).
