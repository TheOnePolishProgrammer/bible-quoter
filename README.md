# Bible Reference

Type a Bible reference in a note, press **Enter**, and the verse is quoted for you. It uses the full Catholic canon, including Tobit, Judith, 1–2 Maccabees, Wisdom, Sirach, Baruch and the Greek parts of Esther and Daniel.

Four public-domain Bibles are built in, so quotes appear instantly and work offline:

- the **Douay-Rheims** (English)
- the **Clementine Vulgate** (Latin)
- the **Septuagint** in Greek, and in Brenton's English translation

## How to quote a verse

Write the reference as inline code (between backticks), then press **Enter** right after it:

```
`John 3:16`
```

becomes

> [!quote] John 3:16 (DRA)
> For God so loved the world, as to give his only begotten Son: that whosoever believeth in him may not perish, but may have life everlasting.

To pick a translation, put it in brackets: `` `John 3:16 (NABRE)` ``. Without brackets, your default translation is used (set it in Settings → Bible Reference).

- **On a line of its own**, the reference becomes a callout (or a blockquote, if you choose that in settings).
- **In the middle of a sentence**, it becomes an inline quotation, for example: As Jesus said, “Blessed are the poor in spirit: for theirs is the kingdom of heaven.” (Matthew 5:3, DRA)

If the inline code isn't a Bible reference (`` `npm install` ``, say), Enter works as usual.

You can also run **Insert Bible quote** from the command palette (or give it a hotkey). It asks for a reference, or uses the text you have selected.

## What you can type

| You type | You get |
| --- | --- |
| `John 3:16` | one verse |
| `John 3:16-18` | a range of verses |
| `John 3:16, 18, 20-22` | several verses |
| `John 3` | a whole chapter |
| `John 3-4` | several chapters |
| `John 3:36-4:2` | a range across chapters |
| `Rom 5:8; 1 John 4:8` | several references, separated by `;` |
| `Jude 3` | books with one chapter can skip the chapter |

Abbreviations work: `Jn`, `Mt`, `1 Cor`, `I Cor`, `1st Cor`, `Sir`, `Wis`, `Tob`, `Jdt`, `1 Macc`, `Bar`, `Rev`… Unambiguous beginnings of names work too (`Matth`, `Philipp`). The older Douay-Rheims names are understood as well: Ecclesiasticus, Canticle of Canticles, Apocalypse, Paralipomenon, Josue, Osee, Abdias, Sophonias, Aggeus, Tobias, 3–4 Kings (= 1–2 Kings), 1–2 Esdras (= Ezra, Nehemiah).

The Greek parts of Daniel can be cited by their own names: `Susanna 45` (Daniel 13), `Bel 3` (Daniel 14), `Prayer of Azariah 1-3` or `Song of the Three 1-3` (Daniel 3:24–90). The Greek parts of Esther use the Douay-Rheims chapter numbers, Esther 10:4–16:24. (The NABRE's lettered chapters such as Esther A–F aren't supported.)

A dot works instead of a colon (`John 3.16`), and letters after a verse are ignored (`John 3:16a`).

## Translations

| Code | Translation | How it works |
| --- | --- | --- |
| `DRA` | Douay-Rheims (Challoner revision) | **Built in, instant.** Public domain. |
| `VULG` | Clementine Vulgate (Latin) | **Built in, instant.** Public domain. |
| `LXX` | Septuagint (Greek), as printed in Brenton's edition | **Built in, instant.** Old Testament only. Public domain. |
| `LXXE` | Septuagint in English, Brenton's 1851 translation | **Built in, instant.** Old Testament only. Public domain. |
| `NABRE` | New American Bible, Revised Edition | You paste the text once; see below. The reference links to the chapter on the USCCB website. |
| `NRSV-CE` | New Revised Standard Version, Catholic Edition | You paste the text once. The reference links to the chapter on Bible Gateway. |
| `ESV-CE` | English Standard Version, Catholic Edition | You paste the text once. (No public website carries it, so there is no link.) |

You can also type other codes, such as `(RSV2CE)`; they work like ESV-CE.

Other names work for these codes too, for example `(Vulgate)`, `(Septuagint)` or `(Brenton)`.

### About the Vulgate and Septuagint texts

- **Vulgate:** the Clementine Vulgate (1592), the Church's official Latin Bible until the Nova Vulgata. The text is the Clementine Vulgate Project's edition, via getbible.net. The **Nova Vulgata** (1979) isn't included: the Vatican publishes it online, but there's no permission to reuse its text.
- **Septuagint (Greek):** the Greek text printed in Sir Lancelot Brenton's 1851 edition, which follows Codex Vaticanus, via eBible.org. You may have wanted **Swete's** edition (1887–1894): it's in the public domain, but no digital copy of it is clearly free to reuse. **Rahlfs's** edition (1935) is still under copyright.
- **Septuagint (English):** Brenton's 1851 translation, via eBible.org.

Both Septuagint texts include Tobit, Judith, Wisdom, Sirach, Baruch, 1–2 Maccabees and the Greek parts of Esther and Daniel. In Brenton's edition the Letter of Jeremiah is Baruch 6, Susanna is Daniel 13, and Bel and the Dragon is Daniel 14, as in Catholic Bibles. Books outside the Catholic canon (1 Esdras, 3–4 Maccabees, the Prayer of Manasseh) are left out, but Psalm 151 is included. Sirach's prologue isn't included: `Sir 1:1` is the book's first verse.

A few verses of the Hebrew text have no Greek counterpart; a range simply skips them, and quoting one of them on its own gives a message.

### Why NABRE, NRSV-CE and ESV-CE aren't automatic

The NABRE, NRSV-CE and ESV-CE are under copyright, and no service lets an app like this one fetch them:

- **NABRE:** the USCCB (which owns it) says it no longer grants digital permissions for the NABRE, ahead of the new Catholic American Bible due in 2027. No API offers it.
- **NRSV-CE:** apps and websites need a license from the publisher (the National Council of Churches, through Friendship Press). No API offers it.
- **ESV-CE:** not offered by any API. API.Bible doesn't carry the ESV, and Crossway's own ESV API has only the standard ESV, without the deuterocanonical books.

So you don't need an API key: there's no key that would unlock these translations.

### Pasting a verse once, then it's instant

When you quote `` `John 3:16 (NABRE)` ``, the plugin makes an empty quote with the cursor inside it. The title links to John 3 on the USCCB website:

```
> [!quote] [John 3:16 (NABRE)](https://bible.usccb.org/bible/john/3)
> (paste the verse here)
```

Copy the verse from the linked page (or from your printed Bible) and paste it in. The plugin **remembers** what you pasted, so the next time you quote `John 3:16 (NABRE)` it's filled in instantly. Quotes you typed in this format yourself are remembered too.

The memory is kept only on your computer, in this plugin's `data.json` file, and is never sent anywhere. You can turn it off, or forget everything, in settings. A remembered quote is matched by its exact reference: `John 3:16-17` is remembered separately from `John 3:16`.

When you quote from these translations in a paper, follow the publisher's citation rules. For example, the USCCB asks for an acknowledgment of the NABRE's copyright in works that use it.

## Different numbering

You always type references the way a modern Catholic Bible numbers them. When the Bible you quote numbers that passage differently, the plugin finds the right place and says so in the quote's title.

**Psalms.** The Douay-Rheims, Vulgate and Septuagint follow the Greek numbering of the Psalms, which is one lower than modern Bibles for most of them. Their Psalm 22 (“The Lord ruleth me”) is Psalm 23 in the NABRE, NRSV-CE and ESV-CE. So `` `Psalm 23:1 (LXX)` `` gives the Septuagint's Psalm 22:1, titled *Psalm 23:1 (LXX Ps 22:1)*. If you'd rather type the Douay/Vulgate/Septuagint numbers yourself, change **Psalm numbers** in settings.

Like the NABRE, these Bibles count a psalm's title as verse 1, so verse numbers can be one higher than in the NRSV-CE or ESV-CE.

**Jeremiah (Septuagint only).** From chapter 25 on, the Septuagint puts Jeremiah's chapters in a different order, so `` `Jer 31:31 (LXXE)` `` gives *Jeremiah 31:31 (LXXE Jer 38:31)*. The Greek Jeremiah is also about an eighth shorter, so a few verses have no Greek counterpart.

**Esther and Daniel.** In the Douay-Rheims and Vulgate, the Greek parts of Esther are Esther 10:4–16:24. In the Septuagint they're placed within the story and numbered with it, so Esther verse numbers follow the Greek. Daniel's Greek parts are numbered the same way in all of them (Daniel 3:24–90, 13 and 14).

**Other small differences.** The Douay-Rheims and Vulgate give Malachi 4 chapters and Joel 3, where the NABRE and the Septuagint have 3 and 4. Chapters like these are quoted as numbered in the Bible you chose.

## Settings

- **Default translation**
- **Quote style:** callout, or blockquote with “— John 3:16 (DRA)” underneath
- **Callout type:** `quote` by default; you can use any callout type, such as `cite`
- **Fold callouts:** always open, or foldable
- **Verse numbers:** small raised numbers, bold numbers, or none. A single verse has no number unless you turn on **Number a single verse**. Quotations in the middle of a sentence never show verse numbers; a gap between verses is shown as “…”.
- **Each verse on its own line**
- **Psalm numbers:** modern, or as printed in the Douay-Rheims, Vulgate and Septuagint
- **Link to the official text** and **Remember pasted verses**, for NABRE, NRSV-CE and ESV-CE

## Install

**By hand:** download `main.js`, `manifest.json`, `styles.css` and the Bible files `dra.json`, `vulg.json`, `lxx.json` and `lxxe.json` from the latest [release](../../releases/latest). Put them in `.obsidian/plugins/bible-reference/` in your vault, then turn on **Bible Reference** under Settings → Community plugins.

**Without the Bible files:** Obsidian's community plugin list installs only the first three files. The first time you quote from a Bible whose file is missing, the plugin downloads that one file (4–7 MB) from this plugin's release on GitHub and saves it in its folder. After that it works offline.

Each Bible is loaded the first time you use it, and your default one is loaded in the background after Obsidian starts, so the plugin doesn't slow Obsidian down.

## Where the texts come from

All four are in the public domain.

- **Douay-Rheims:** the Challoner revision (1749–1752), from getbible.net (“douayrheims”, version 2.0, from sacredbible.org). Three verses missing there (1 Kings 17:19, Proverbs 30:29, Baruch 6:37) were filled in from the 1899 American edition.
- **Clementine Vulgate:** getbible.net (“vulgate”, version 2.0.1, the Clementine Vulgate Project's text).
- **Septuagint, Greek and English:** eBible.org (“grcbrent” and “eng-Brenton”). Brenton's short additions lettered after a verse (for example the Greek additions to Esther, numbered 1:1a, 1:1b…) are kept as part of that verse.

`tools/build_data.py` rebuilds the four Bible files from these downloads.

## License

MIT
