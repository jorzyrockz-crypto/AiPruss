# Competitive Scan — Research / Academic Writing Niche (late 2026)

Scope: who actually serves long-form researchers today, where the whitespace is, and
where PapeRuss fits. All claims sourced from web research conducted 2026-12; vendor
blogs flagged as such. Companion to the Canopy depreciation discussion — the short
verdict there was "saturated as a note app, open as a positioned research studio";
this scan tests that claim.

---

## TL;DR verdict

The research-writing market is **not** one saturated category — it is four separate
categories (reference managers, research PKM, AI literature tools, long-form writing
apps) stitched together by users into a fragile 3-app stack, with the joints hurting:

1. **Markdown/plain-text → Word with styles + footnotes is the single most-cited pain
   point** in researcher tooling coverage. Every local-first tool outsources it to
   Pandoc "of varying reliability"; DOCX is "not a clean first-party feature."
2. **Citations live in a different app from the prose.** Zotero owns references,
   Obsidian owns thinking, Word owns the manuscript. Nobody owns the moment of
   citing inside the writing surface.
3. **AI tools are repricing the niche ($12–49/mo, credit anxiety) while staying
   cloud-locked** — even as IRB/data-sensitivity concerns push sensitive work local.
4. **Nobody ships print-ready output without an external formatting step**, and the
   tablet/PWA zero-install surface is empty.

PapeRuss already sits on three of the four answers: native bidirectional DOCX
(including reading Word comments), paper-faithful print layout with PDF export, and
local-first PWA architecture with zero account/subscription. The strategic move is
not "more note app" — it is **the citation-aware, print-faithful writing studio that
replaces the stack joints**.

---

## 1. Landscape by category

### A. Reference managers (the citation layer)

| Tool | Price (2026) | Model | Notes |
|---|---|---|---|
| **Zotero** | Free; storage $20/yr (2 GB) → $120/yr (unlimited) | Nonprofit, open source | The default. 9,000+ CSL styles; Word + LibreOffice + Google Docs plugins; retraction flagging for DOI/PubMed items; free group libraries |
| **Mendeley** | Free, 2 GB; AI behind Elsevier "LeapSpace" $26/mo | Elsevier-owned | Not open source; no mobile; seen as stagnant |
| **EndNote 2025** | €170–310 one-time (Clarivate) | Paid desktop | Supervisor/institution favorite; AI Research Assistant; RefWorks became **EndNote Fusion** (announced Jun 2026, renamed autumn 2026) |
| **Paperpile** | $4.15–11.50/mo (academic discount); no free tier | Subscription | Google-ecosystem native; Overleaf integration |
| **JabRef** | Free | Open source, BibTeX | LaTeX users only |
| **Citavi** | ~$95–185/yr, often campus-licensed | Paid | Quotation/outline-centric |

**Takeaway:** Zotero's free + nonprofit position is unassailable — do not compete
here. Interoperate instead (BibTeX / CSL-JSON / Zotero URI). Note Zotero's
retraction-flagging exists only at the *library* layer, never inside the manuscript.

### B. Research note-taking / PKM (the thinking layer)

| Tool | Position | Research-relevant facts |
|---|---|---|
| **Obsidian** | Local-first Markdown, free | Dominant among PhD students/devs. Citation support = plugin stack: **Zotero Integration** (~581k installs, last release Aug 2024), **ZotLit** (~79k installs, v2.1.4 Sep 2026), **ZotFlow** (Oct 2026), **Citations** (reads exported .bib, no live link). Hard dependency on Better BibTeX; manuscript output via Pandoc plugin. Sync $8/mo, **Publish $16/mo** |
| **Notion** | Cloud databases, free education tier | No citations at all; reviewer-flagged IRB/sensitive-data concerns; heavy for solo writers |
| **Zettlr** | Free, open source, desktop | **Closest direct analog to PapeRuss's positioning**: academic Markdown, Zotero/BibTeX/CSL-JSON integration, Pandoc export to 30+ formats incl. Word/LaTeX. Weaknesses: dense UI, no mobile, desktop-only, still Markdown→Pandoc for Word |
| **Logseq / Bear / Evernote** | Outliners / legacy | Declining relevance for research |
| **Tesify & AI thesis tools** | Vendor blogs (integrity-flagged) | AI-generated thesis prose; universities permit AI as aid but not undisclosed generation — reputational risk zone |

### C. AI literature tools (the discovery/synthesis layer)

| Tool | Price | Free tier | What it owns |
|---|---|---|---|
| **Elicit** | $49/user/mo Pro ($588/yr) | Yes, limited | Systematic-review screening (5,000 papers); **explicitly excludes books & dissertations** (humanities gap) |
| **Consensus** | $12/mo Pro | Yes (10 msgs) | Evidence-direction answers over 400M papers; flags retracted papers |
| **SciSpace** | $12/mo Premium | Yes (credits, no rollover) | Chat-with-PDF, lit-review drafts; imports Zotero/Mendeley |
| **NotebookLM** (Gemini Notebook) | Free; Google AI Plus $4.99 / Pro $19.99 | Yes, 100 notebooks | Source-grounded synthesis with clickable verification — the free heavyweight |
| **Scite** | $12/mo, no free tier | Trial only | Smart citations (supporting/contrasting) |
| **Research Rabbit / Connected Papers / Semantic Scholar** | $0–10/mo | Yes | Citation mapping & discovery |

**Takeaway:** prices are climbing, credits don't roll over, and everything is
cloud-locked. None replaces a writing surface; several *feed* one (SciSpace imports
Zotero/Mendeley). This layer is a demand generator for a good local home base, not a
competitor.

### D. Long-form / print writing apps (the manuscript layer)

| Tool | Price | Gap that matters to PapeRuss |
|---|---|---|
| **Typora** | $14.99 one-time | Word export needs separate Pandoc install |
| **iA Writer** | one-time per platform | Best-in-class plain export, no citations, no long-doc structure |
| **Noteline** (vendor blog) | $9.99 one-time | Offline bundled DOCX/PDF converters — but confirms category-wide: local-first DOCX export "is not a clean first-party feature" |
| **novelWriter** | Free GPL | **Fiction only by design** ("not for technical writing / research"); macOS dropped in 2026.1; Word/EPUB styling "basic… you will still need a formatting tool for a print-ready interior"; one-way format upgrades |
| **Scrivener** | Paid | The established long-form incumbent; no citations, no local-first web/tablet story |
| **Reedsy Studio** | Free (vendor blog) | Print-ready PDF/EPUB export but **manuscript lives on someone else's server**; browser-only |

---

## 2. The dominant stack — and its four joints

Coverage consensus: serious researchers run **Zotero (collect/annotate) + Obsidian
(think/link) + Word (submit)**, sometimes + Notion (project tracking) + an AI tool
(read/screen). The joints:

1. **Zotero ↔ Obsidian**: requires Better BibTeX + one of four plugins + version
   alignment (Zotero 7 broke Zotfile; ZotLit 2.x needs Zotero 9–10 + Obsidian
   1.13.4). Fragile, tutorial-maintained plumbing.
2. **Markdown → Word**: "still the biggest pain point" — styles and footnotes break
   in Pandoc translation; reviewers advise testing a real chapter before committing.
3. **Synthesis**: "Neither Notion nor Obsidian solves the synthesis problem" — the
   leap from reading notes to argued prose is manual everywhere.
4. **Sensitivity**: IRB/data-protection warnings push transcripts and health data
   away from Notion/NotebookLM-class clouds — yet the local-first options have the
   weakest manuscript/export story.

## 3. Whitespace map (evidence → PapeRuss capability)

| # | Gap | Evidence | PapeRuss asset already in repo |
|---|---|---|---|
| G1 | First-class Word fidelity | Markdown→Word "biggest pain point"; DOCX export "not a clean first-party feature" | **Native OOXML both ways**: `exportCurrentNoteDocx`, `importDocxNativePackage`, `readDocxComments`, real `word/document.xml`/`docProps` handling |
| G2 | Citations inside the prose | Zotero cites in Word, not in the writing surface; plugin stack is the workaround | Leaf editor + existing Crossref/DOI verification work |
| G3 | Print-ready output, no Pandoc | novelWriter: still needs external formatting for "print-ready interior" | Print layout with pagination, `?v`-managed PDF/print pipeline, page furniture (headers/footers) |
| G4 | Cloud-free home for sensitive work | IRB warnings on cloud tools; NotebookLM cloud-locked | IndexedDB + OPFS local-first PWA, no account, no telemetry |
| G5 | Humanities/books/dissertations | Elicit excludes books/dissertations; novelWriter fiction-only + no Mac; Tesify integrity risk | Long-form leaf documents, notebook covers |
| G6 | Tablet / zero-install | Zettlr no mobile; novelWriter no Mac/mobile; Reedsy server-hosted | The app literally ships as a "tablet edition" PWA, installable, offline |
| G7 | Free built-in publishing | Obsidian Publish $16/mo, Sync $8/mo | Canopy publishing (blog view + site export) — argues for **keeping the publish surface** while sunsetting the web-edit layout |

**Advisor-feedback loop (bonus):** `readDocxComments` means a supervisor can mark up
an exported .docx in Word and the comments come back into the app. No tool in this
scan closes that loop. It is a demo that sells itself.

## 4. Threats to respect

- **Obsidian ecosystem gravity**: 581k installs on one Zotero plugin; if Obsidian
  ships first-class citation + Word export, G1/G2 narrow fast. Watch, don't ignore.
- **NotebookLM is free and improving** (source discovery, deep research). Google can
  bundle "academic writing" affordances nobody can price against.
- **Zettlr** is the closest free/open analog and is active (v4.8.0, Sep 2026). Its
  weaknesses (dense UI, no mobile, Pandoc-dependent Word) are PapeRuss's strengths —
  but it owns the open-source credibility slot.
- **AI expectation inflation**: Tesify/Trinka/SciSpace-trained users will ask "where
  is the AI?" — answer with grounded assist (DOI verification, citation checking),
  not a chatbot.

## 5. Recommended positioning

> **PapeRuss — the paper-faithful, offline writing studio for long-form researchers.**
> Draft on real paper layout, cite with verified DOIs, hand in print-ready PDF or
> clean Word. No account. No subscription. No cloud. Your manuscript never leaves
> your device unless you export it.

### Product moves (in priority order)

1. **Citation-aware leaves**: paste a DOI/URL → resolve via Crossref (existing
   machinery) → inline citation chip; auto-bibliography on print/PDF export;
   retraction/liveness re-check badge. This is G1+G2+G5 in one feature and no
   incumbent does it inside the writing surface. — **DONE** (PRs A–D + v2 crumbs;
   liveness = "Verify DOIs" re-check + Last-checked stamp, Dec 2026)
2. **Hero the Word round-trip**: market "advisor comments come back" (import →
   annotate in Word → `readDocxComments` → respond). Small feature, unique demo. — **DONE** (Word Round-Trip Demo palette command + seeded demo .docx, Dec 2026)
3. **Interop, not competition**: BibTeX/CSL-JSON import/export + Zotero URIs so the
   existing stack feeds PapeRuss instead of being replaced. — **DONE** (BibTeX/CSL-JSON
   in PR D; Zotero item links/keys filed from the citation picker with an
   open-in-library action and key-preserving upserts, Dec 2026)
4. **Keep Canopy publishing** as the free/offline answer to Obsidian Publish ($16/mo)
   while sunsetting the web-edit layout (deprecation phases already drafted). — **DONE**
   (sunset phases 1-4 shipped; publishing-stays pass adds a palette command for the blog
   publisher and pins every layout-independent Grove entry point, Dec 2026)
5. **Distribution**: r/PhD, r/AcademicWriting, Zotero-adjacent communities, university
   writing centers; lead with "no account, works offline, hands in print-ready
   manuscripts." — **KIT DRAFTED** (`DISTRIBUTION-LAUNCH-KIT.md`, local note, untracked);
   nothing posted yet, posting is the author's call

### What NOT to do

- Don't build a reference manager UI (Zotero's nonprofit-free position is unassailable).
- Don't chase Notion-style databases or AI search (Elicit/Consensus/Google own it).
- Don't add breadth — the saturation lesson from the category analysis applies twice:
  every new surface is a reliability tax (see PR #17-class bugs).

## 6. Pricing snapshot (for identity decisions)

| Anchor | Price | Implication |
|---|---|---|
| Zotero | free + optional storage | Free local-first is the expected baseline |
| Obsidian | free; Sync $8/mo; Publish $16/mo | Willingness to pay exists for convenience, not core |
| Paperpile | $4.15–11.50/mo | Academic subscription ceiling for a tool that saves real time |
| Elicit | $49/user/mo | AI research tools priced for labs, not humansists |
| Typora/Noteline/iA | $9.99–14.99 one-time | One-time license is viable in writing tools |

If PapeRuss ever monetizes: one-time "studio" unlock or optional sync — never a
subscription wall on writing itself. The no-subscription identity is the wedge.

---

*Sources: effortlessacademic.com (Zotero vs Mendeley vs EndNote, Nov 2026);
atlasworkspace.ai (citation tools, Nov 2026); edutrion.com (EndNote alternatives,
Nov 2026); allcitations.com (Zotero alternatives, Sep 2026); thesisroom.com (Zotero
alternatives for thesis writers, Nov 2026); hackceleration.com (note-taking for
researchers, 2026); tesify.app (vendor); speaknotes.io (research notes templates,
Jul 2026); ponder.ing (Notion vs Obsidian for research, Jul 2026); vaultpicks.net
(Obsidian+Zotero plugins, Oct 2026); dupple.com (AI for lit review, Oct 2026);
paperguide.ai (vendor, Nov 2026); wolfhaircut.blog (AI tools for researchers,
Nov 2026); academiainsider.com (Elicit vs Consensus vs SciSpace, Nov 2026);
noteline.io (vendor, Feb 2026); opentechhub.io (Zettlr, Oct 2026);
blog.chapter.pub (novelWriter review, Nov 2026); kudowrite.com (vendor, Nov 2026);
alternativeto.net (novelWriter, Oct 2026). PapeRuss capabilities verified against
assets/bundle-10.js in-repo.*
