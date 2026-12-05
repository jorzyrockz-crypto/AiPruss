# Citation Chips — Feature Spec (v1 draft)

Flagship move from `COMPETITIVE-SCAN-research-writing-2026.md`: put citations
**inside the writing surface** — the joint no incumbent owns (Zotero cites in
Word, Obsidian needs a 4-plugin stack, nobody renders a bibliography from the
Leaf editor into print-ready output).

Status: spec, not implemented. Grounded in a codebase audit (Dec 2026) — most of
the plumbing already exists; this spec is the delta.

---

## 1. What already exists (do NOT rebuild)

| Capability | Where | Notes |
|---|---|---|
| Per-note reference store | `note.references[]` (bundle-13) | keyed by `normalizePaperKey(ref)`; `addReferenceFromCitation`, `removeReference` |
| Crossref resolution | `https://api.crossref.org/works/{doi}?mailto=research@aipruss.app`, query endpoint (`rows<=10`) | `normalizeCrossrefItem`, `formatCrossrefAuthors` (bundle-13) |
| DOI utilities | `extractDois`, `normalizeDoi`, `compareDoiRecord`, `fileReferenceFromDoi`, `hasDoi` | bundle-13; `documentEvidence` scores DOI/URL/year/citation density |
| In-text formatting | `formatInTextCitation(ref, style, index)` | APA `(Author et al., year)`, IEEE `[n]` |
| Bibliography entry HTML | `formatReferenceEntryHtml(ref, style, index)` | `<li data-ref-key="...">` with doi.org link |
| References leaf | `ensureReferencesLeaf(note)` | auto-creates a "References" leaf per note |
| Audit | `auditCitations(note, html)` | matches in-text names vs `note.references` |
| UI entry points | `aiMeterDoiExtractBtn`, `aiMeterDoiList`, `aiMeterDoiLeafBtn`, `aiMeterDoiFileAll` (bundle-10) | AI-meter DOI extraction flow |
| Style setting | `referenceStyle` (`"apa"` default, `"ieee"`) | already persisted |
| Public API | `window._paperussCitations = { audit, surnames, addFromCitation, removeReference, evidence }` | |

## 2. The delta (what we build)

### M1 — Insert a citation chip at the caret (MVP core)

- **Picker**: a small popover (reuse the tag-suggestion/popover pattern) opened
  from (a) a toolbar/command-palette action "Insert citation…", (b) typing a
  bare DOI or `https://doi.org/…` in the editor and pressing space/Enter →
  inline "Resolve with Crossref" suggestion.
- **Sources, in order**: the note's own `references` (instant, offline) →
  Crossref query (`/works?query=…&rows=10`, network) → manual entry fallback.
- **Chip markup** (the storage contract):

  ```html
  <span class="paperuss-citation-chip" data-cite-key="{normalizePaperKey}"
        data-cite-label="{formatInTextCitation output}" data-cite-status="verified|unverified"
        contenteditable="false">García et al., 2024</span>
  ```

  Inserted via the existing `insertHTMLAtCaret`. A `contenteditable="false"`
  span with data attributes survives `sanitizeForStorage`/`paperussXssClean`
  (only `on*`, script-scheme URLs, and edit-mode classes are stripped) and
  survives refresh **by design** — unlike blob URLs there is no ephemeral
  state to re-hydrate (the PR #17 lesson: chips need no hydrate pass because
  the print pipeline re-composes pages from stored HTML every time).
- On insert of a new reference: `normalizeCrossrefItem` → push to
  `note.references` (dedupe via `normalizePaperKey`) → save.

### M2 — Bibliography in print/PDF output (MVP core) — **as built (PR B)**

- Implemented at the `composeDocumentPages` split callback — the only
  `splitContentIntoPages` call site — so screen Print View, the detached print
  sheet, and every composition consumer stay in sync through one injection.
  Entries via `formatReferenceEntryHtml` (newly exported, guarded) in
  `note.referenceStyle`, **cited-first** (chips in document order); uncited
  references appended (APA: author-sorted) unless `note.biblioIncludeUncited === false`.
- The References leaf is skipped (its synced list already serves that page);
  notes with no references produce an empty string — zero behavior change.
- `pageCompositionSignature` gained a references+style+flag fingerprint so the
  LRU/composition caches invalidate when only the bibliography changes.
- **Deviation 1:** IEEE in-text `[n]` chip rendering is deferred — stored chips
  keep APA-style labels so `auditCitations` keeps matching them and print
  write-back stays honest; bibliography entries carry the `[n]` numbering.
- **Deviation 2:** no persisted `citeOrder` — composition builds `rawHtml` once
  per run, so chip order is deterministic without a cache field on the note.
- Page furniture: heading `break-after: avoid`, entries `break-inside: avoid`.

### M3 — Live verification at insert + audit badge (MVP) — **as built (PR C)**

- On insert: `upsertReferenceAndSyncLeaf` fires `scheduleRegistryVerification`
  (background, never blocks the insert, never toasts). It calls
  `verifyDoiMetadata` → `compareDoiRecord` and persists `verified` /
  `verifiedAt` / `verifiedIssue` onto the stored entry, then flips
  `data-cite-status` on the chips that cite it (stored leaves + live DOM).
  A pending-key set stops double inserts firing two lookups; the DOI verify
  cache keeps repeat citations free. Offline or fetch failure → entry stays
  `unverified`, silently; a later insert or Verify DOIs run retries it.
  **Deviation:** no idle-time background re-check queue yet — an entry whose
  lookup failed stays unverified until the user re-inserts or verifies.
- Verify-all persistence: the Citations pane gained a "Verify DOIs" button
  that runs `_paperussCitations.verify(note)` (`runReferenceVerification`).
  Only `found` rows write: a 404, an outage, or a malformed DOI is absence of
  evidence and never downgrades an entry an earlier check confirmed. The
  References leaf header now counts "N verified against Crossref" and
  resyncs when verification changes anything.
- Audit badge: the Citations pane stat row gained "Crossref-verified"
  (`audit.verifiedCount`). Orphan chips (a chip whose label matches no entry)
  already surface in the audit's `unverified` bucket — chip labels are
  parenthetical text, so `auditCitations` sees them — and uncited entries
  keep their own `uncited` bucket. **Deviation:** no separate toolbar badge;
  the counts live in the AI-meter Citations pane alongside the repair rows.
- Chip look: verified chips carry a quiet green edge
  (`.paperuss-citation-chip[data-cite-status="verified"]`); print CSS still
  resets chips to plain text.

### v2 — **partially built (PR D)**

- **DOCX export bibliography — as built.** Verified first, as the spec asked:
  `exportCurrentNoteDocx` composes `getDocumentOutputHtml` + `prepareDocumentHtml`
  directly and bypasses `composeDocumentPages`, so PR B's References section
  never reached Word exports. Fix: the same `paperussReferencesSectionHtml`
  builder now runs on the same body HTML inside the export — cited-first,
  style-aware, empty when there is nothing to list or the active leaf IS the
  list, and cleaned by the same `cleanForDocumentExport` pass.
- **Interop — as built (BibTeX + CSL-JSON, both directions).** The citation
  picker footer gained Export .bib / Export .json / Import… buttons.
  `_paperussCitations` exports `bibtex`, `csljson`, and `importReferences`
  behind typeof guards. Export is pure: BibTeX keys are surname+year with
  letter suffixes on collision (`reyes2019`, `reyes2019a`); `;` author
  separators become ` and ` / CSL `[{family, given}]`; a venue string means
  `@article`/`article-journal`, no venue means `@book`/`book` (documented
  heuristic — a publisher name cannot be told apart from a journal name, and
  guessing would be worse). Import parses .bib (brace/quote nesting,
  `@comment`/`@string` skipped, citation key kept as `bibKey`) or CSL-JSON,
  and writes **only** through `upsertReferenceAndSyncLeaf` — so imported
  entries get the References leaf resync, paperKey dedupe, and the PR C
  background DOI verification like any citation. An imported entry always
  starts unverified. Garbage/empty input fails honestly with a message and
  touches nothing.
- **Zotero URI hand-off — deferred.** Entries carry no Zotero key, so there
  is nothing to hand off yet; revisit if a `zoteroKey` field ever gets a
  source (CSL-JSON import could carry one if users export from Zotero with
  keys in note fields — not observed in the wild).
- **Chip editing — as built (v2 crumbs).** Double-click opens a small menu
  in the picker's inline-style voice: *Edit label* uses `prompt()` (the
  app's existing label-input voice) and writes **only** `data-cite-label`
  (plus text and `aria-label`) — key, status, and bibliography stay
  engine-owned; *Unlink* is a two-step confirm ("Unlink" → "Confirm
  unlink", 4 s arm window) that replaces the chip with its label as a
  plain text node. Escape/outside-click close the menu. Exposed as
  `_paperussCitationChips.chipMenu`.
- **Paste hygiene — as built (v2 crumbs).** Pasting a bare
  `(Author, year)` / `(A & B, year)` / `(A et al., year)` parenthetical
  matches it against the current note's `references` (year equality +
  surname overlap via `_paperussCitations.surnames`, with a raw-split
  fallback) and inserts a real chip, with an Undo toast (9 s) that
  unwraps the chip back to the original text. Two citations, year-less
  names, unknown sources, and DOIs fall through to the normal paste
  path. Matcher: `_paperussCitationChips.matchPastedCitation`, vm-loaded
  from real source in `tests/citation-chips.test.js` (char class uses
  `\u` escapes to survive encoding-varied reads).

## 3. UI surface map

| Entry | Placement |
|---|---|
| "Insert citation…" | Command palette (Ctrl+K) + toolbar overflow |
| DOI paste suggestion | Inline, on typing `10.` or `doi.org/` at caret |
| References manager | Existing AI-meter panel area; extend with chip-aware audit |
| Style toggle (APA/IEEE) | Existing `referenceStyle` setting; surface next to Insert citation |
| Sunset-aligned note | Nothing in Canopy web layout needed for MVP (chips are layout-agnostic spans) |

## 4. Test plan (`tests/citation-chips.test.js` + browser test)

Static pins (bundle regex, repo convention):
1. Chip markup contract: `paperuss-citation-chip`, `data-cite-key/label/status`,
   `contenteditable="false"`.
2. Insert path uses `insertHTMLAtCaret` (no innerHTML surgery).
3. Sanitizer survival: chip spans pass `sanitizeForStorage` (pin that
   `paperussXssClean` doesn't strip `data-cite-*` or the class).
4. Print composition appends the References section when chips exist;
   `break-inside: avoid` on entries.
5. `_paperussCitations` public API extended (not replaced) — old keys remain.

Behavior (jsdom or browser test where the repo allows):
6. Insert chip → `note.references` gains exactly one entry (dedupe by key).
7. Audit lists orphan chips and uncited references.
8. Offline insert → status `unverified`, no throw, writing continues.

## 5. Risks & mitigations

- **Crossref availability/CORS**: polite-pool mailto already set; every network
  path degrades to `unverified` — the feature must never block offline writing
  (the app's identity is offline-first).
- **Renumbering churn (IEEE)**: citation-order index computed at composition,
  cached per note; editing prose doesn't reshuffle stored data.
- **Print-layout races**: chips are stored-HTML spans, re-composed on every
  `renderDiscretePageContainers()` — no async hydration, so the PR #17 class
  of bug cannot recur here. Keep it that way: never give chips ephemeral state.
- **Storage growth**: `note.references` is small JSON; chips add ~120 bytes
  each. No media-store involvement.
- **Scope creep**: M1–M3 only; v2 items stay out until MVP soaks one release.

## 6. Suggested phasing

| PR | Contents | Size |
|---|---|---|
| A | Chip markup + picker over existing `note.references` + insert at caret + tests 1–5 | ~1 day |
| B | Print/PDF References section + IEEE ordering + tests 6–7 | ~1 day |
| C | Crossref live verify + audit badge + offline degradation + test 8 | ~0.5 day |
| D (v2) | DOCX bibliography, BibTeX/CSL-JSON interop, paste conversion | later |

Each PR: bundle edit → `node --check` → `?v=` bump (all tokens equal) →
`node scripts/update-pwa-cache.js` → full suite.
