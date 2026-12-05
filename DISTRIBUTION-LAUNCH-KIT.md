# AiPruss — Distribution Launch Kit (scan move #5)

**Status:** drafted, nothing posted. Posting cadence and voice are the author's call.
**Handling:** local note, untracked — same treatment as `COMPETITIVE-SCAN-research-writing-2026.md` and `CITATION-CHIP-SPEC.md`. Never committed, never pushed.
**Ground rule:** every claim below is backed by the shipped code, the README, or the competitive scan. Nothing here derives from any unpublished work of the author's.

---

## 1. Positioning (competitive scan §5, verbatim)

> **PapeRuss — the paper-faithful, offline writing studio for long-form researchers.**
> Draft on real paper layout, cite with verified DOIs, hand in print-ready PDF or
> clean Word. No account. No subscription. No cloud. Your manuscript never leaves
> your device unless you export it.

**One-liner:** A local-first writing studio: citations verified against Crossref inside the prose, advisor comments that come back from Word, print-ready PDF without Pandoc — no account, works offline, free.

**Elevator pitch (2 sentences):** "AiPruss is an installable, offline-first writing app for long-form research. You draft on real paper layout, cite with DOIs verified live against Crossref, export clean Word or print-ready PDF — and your supervisor's Word comments come back into the app as review threads."

**The one claim that needs care:** "never leaves your device unless you export it" is true of the
writing surface, notes, and storage. It is **not** true when the user opts into ButterflAI
(AI assist), which calls the configured provider from the browser. Never state the absolute
form next to an AI feature without the opt-in caveat (§3).

**Identity facts:** app name **AiPruss** (shell: "PapeRuss tablet edition"); manifest description
"A local-first document, presentation and publishing studio"; installable PWA over HTTPS;
deploy = entry HTML + manifest + worker + `assets/` together (README, "Static deployment").
Public URL: **[HOSTED-URL — fill in before posting]**.

**Pricing reality (scan §6):** the app is currently free — there is no paywall, no unlock flow,
no payment code. The scan's positioning keeps the door open for a future one-time "studio"
unlock or optional sync, "never a subscription wall on writing itself." State current reality
at post time; do not promise future pricing.

---

## 2. Verified capability inventory (claim → backing → caveat)

| Claim you may make | Backing | Caveat to carry |
|---|---|---|
| Installable, works offline | README install/PWA section; service-worker shell cache | First visit must fully load the shell; Google Fonts, some PDF dependencies, AI providers, cloud features and external images still need a connection |
| No account, no subscription, no telemetry | README; local-first design (scan G4) | Currently free — no monetization exists yet; don't promise one |
| Notes stay on device | IndexedDB/localStorage; `.pruss` backup export | Browser storage can be evicted; an installed app can hold separate data from the browser tab (esp. iOS); backups are manual |
| Citations live in the prose | citation chips; Crossref verification at insert; "Verify DOIs" re-check; **Last checked** stamp in the Citations pane | A registry hit proves a source exists, not that it was read — the pane says so; keep saying so |
| Bring your library, not a new one | BibTeX + CSL-JSON import **and** export; Zotero item links/keys filed into references with "Open in Zotero" | A bare `zotero://` key without its library link cannot be fetched; item-level import needs a public library |
| Print-ready output, no Pandoc | composed page geometry, pagination, page furniture, paper presets (incl. Thesis margins), Print/Save-as-PDF | Browser print pipeline; exotic journal templates are not a goal |
| Word round-trip | DOCX export; annotated `.docx` imports back; advisor comments return as review threads; in-app demo command ("Word Round-Trip Demo") | Comments/threads live behind the experimental Veins toggle — say "experimental" when describing the comments half |
| Publishing without a subscription | Grove sites: static HTML export, Live Blog, blog publisher, one-time self-hosted setup | Obsidian Publish costs $16/mo; AiPruss publishing is free and self-hosted — hosting is on you |
| Grounded AI assist (opt-in) | ButterflAI: your API key or included public test quotas (OVHcloud anonymous default ≈2 req/min/IP) | Sends text to the chosen provider; not offline; position as verification-style assist, not a chatbot (scan §4) |
| Honest updates | "Update available" + opt-in **"Reload now"** (no more closing every tab) | README refreshed to match (PR #24, merged) |

---

## 3. Honesty guardrails — the do-not-say list

1. **No "AI research assistant" / "AI literature search" framing.** The assist is grounded
   (DOI verification, citation checking) and opt-in. The scan's threat note: answer AI
   expectation inflation with grounded assist, not a chatbot.
2. **Never position against Zotero.** "Do not compete here" is the scan's hardest rule.
   Every Zotero-adjacent message leads with interop and respect.
3. **Do not advertise the Canopy web-edit layout.** It is in maintenance mode / sunset.
   Publishing (Grove) is the part that stays — advertise that.
4. **No absolute "never leaves your device"** next to AI features without the opt-in caveat.
5. **No mobile-parity claims.** iOS install has documented caveats (separate storage, Add-to-Home-Screen flow).
6. **No feature that is not in §2.** No reference-manager UI, no databases, no sync, no
   collaboration. If a commenter asks for breadth, the answer is the scan's rule: breadth is
   a reliability tax.
7. **Always disclose:** you built it; it is an indie project; it is rough around the edges.
   Undisclosed promotion is what gets posts removed and trust burned.
8. **No claims derived from the author's own unpublished work** — none, ever, in any post.
9. **Version claims age badly.** Don't put version numbers or "v60" in posts; link, don't quote.

---

## 4. Channel drafts

Common to all: fill `[HOSTED-URL]`; keep the link in a **comment or profile**, not the post
body, where sub rules are strict; answer every comment for the first 48h; never argue with
moderation — message the mods.

### 4.1 r/PhD — the thesis-pain channel

**Pre-check:** r/PhD self-promotion rules are strict; read the current sidebar rules and
prefer the "share your tool" weekly thread if one exists. Flair per sub rules. Disclose
builder status in the first sentence.

**Title options:**
- I built a free offline writing tool for thesis work — citations verified against Crossref, Word comments come back, print-ready PDF without Pandoc
- Made a local-first thesis writing app after one too many formatting nights (free, no account)

**Body draft:**

> I'm a researcher and I built the tool I wanted for my own writing: **AiPruss**, an
> installable, offline-first writing studio for long-form work. Disclosure up front: I'm
> the builder, it's free, and it's indie — rough edges included.
>
> The problem it attacks is the fragmented thesis stack — references in one app, prose in
> Word, slides somewhere else, formatting via Pandoc at 2am:
>
> - **Citations inside the prose.** Insert a citation chip, verified live against Crossref.
>   The Citations pane shows what's confirmed and a **Last checked** stamp, so a verification
>   from a year ago never masquerades as a fresh one.
> - **Bring your library.** Import/export BibTeX and CSL-JSON; file a Zotero item link or key
>   and open the item in your library. It is not a reference manager and doesn't try to be.
> - **The Word round-trip.** Export to `.docx`, your supervisor marks it up, import it back —
>   the comments return as review threads. (Experimental flag, but the loop is real: there's a
>   one-click demo in the command palette.)
> - **Print-ready output.** Real paper layout, pagination, page furniture, Thesis margin
>   preset. PDF without a Pandoc step.
> - **It stays yours.** No account, no subscription, notes in local storage, `.pruss` backups.
>   An opt-in AI assist exists but is off by default and calls the provider you configure.
>
> What it is **not**: a Zotero replacement (keep Zotero — it interoperates), an AI literature
> search, or a cloud suite. Offline core, some extras need a connection.
>
> Happy to answer anything — and honest feedback on what's missing beats praise.
> [Link in comments, per sub rules.]

**First comment:** the link, a 30-second walkthrough suggestion (open the palette →
"Word Round-Trip Demo"), and an ask: "what broke first for you?"

### 4.2 r/AcademicWriting — the craft channel

**Pre-check:** same rules discipline; this audience values craft over features. Lead with the
writing-surface argument, not the spec sheet.

**Title options:**
- Cite while you write, not after — I built a local-first studio where DOIs verify inside the prose
- The citation chip: a small idea that changed how my drafts feel (free, offline tool)

**Body draft:**

> Most of us write in one place and cite in another, then reconcile at the end. I built
> **AiPruss** to collapse that seam: an offline-first writing studio where the citation is
> part of the prose.
>
> - Citations are chips in the text — author-year labels that survive reformatting — with
>   live Crossref verification at insert and an honest **Last checked** stamp per entry.
> - The bibliography composes itself into Print View, PDF, and Word exports, cited sources
>   first.
> - Export to Word, get marked up, import it back: supervisor comments return as review
>   threads (experimental).
> - Drafts render on real paper layout with page furniture; handing in a PDF is a print step,
>   not a conversion project.
>
> No account. No subscription. Notes live in your browser's storage with manual `.pruss`
> backups. An optional AI assist is opt-in and provider-configurable — the core is offline.
>
> I'm the builder; criticism about writing workflow is the feedback I actually want.
> [Link in comments.]

### 4.3 r/Zotero (and Zotero-adjacent spaces) — the interop channel

**Pre-check:** this community is Zotero-loyal by identity. The post must read as
pro-Zotero. If the sub bans tool posts, post in comments where "what do you write in?"
threads appear — never as a drive-by.

**Title options:**
- I built a writing surface that speaks Zotero's formats (BibTeX/CSL-JSON/Zotero URIs) — not a Zotero replacement
- For the people who write in Word and collect in Zotero: an interop-first writing studio

**Body draft:**

> Zotero is the collection layer and it is not going anywhere — I use it too. What I wanted
> was a **writing surface** that interoperates with it instead of competing: **AiPruss**, a
> free, offline-first studio for long-form drafts.
>
> The interop is the point:
>
> - Import your `.bib` or CSL-JSON exports; export back the same way.
> - Paste a Zotero item link (`zotero.org/users/.../items/...`) or key and the item is filed
>   into your references with its Zotero key — one click opens it in your library.
> - Citations verify live against Crossref as you write, with a Last-checked stamp so stale
>   verifications never pretend to be fresh.
> - Output is print-ready PDF or clean Word — including the round-trip: supervisor marks up
>   the `.docx`, comments come back as threads.
>
> It is deliberately **not** a reference manager: no library UI, no storage, no PDF
> management. Collect in Zotero; write and hand in in AiPruss. [Link in comments.]

### 4.4 University writing centers — the institutional channel

**Tone:** neutral, service-oriented, no hype. Offer a live demo; writing centers host tool
sessions for students.

**Email draft:**

> Subject: Free offline writing tool for graduate students — demo for your workshop series?
>
> Dear [Center name] team,
>
> I'm [NAME], a graduate researcher. I built **AiPruss**, a free, installable writing
> application that runs offline in the browser: no account, no subscription, no telemetry,
> and student writing stays on the student's device unless they export it.
>
> It may fit your services in three ways:
>
> 1. **Dissertation formatting** — real paper layout, pagination, margin presets (including
>    thesis geometry), and print-ready PDF without a Pandoc step.
> 2. **Citation honesty** — citations verify against Crossref inside the prose, with a
>    visible "last checked" stamp; BibTeX/CSL-JSON import and export keeps students'
>    existing Zotero/Mendeley workflows intact.
> 3. **Advisor round-trips** — export to Word, receive marked-up comments as review threads
>    (experimental feature).
>
> Sensitive-data note: the core is local-first, which some IRB-sensitive projects prefer.
> The optional AI assist is off by default and student-configured.
>
> I'd be glad to give a 20-minute live demo for your students or staff, in person or online.
> [CONTACT / LINK]
>
> Thank for your time,
> [NAME]

---

## 5. Pre-post checklist (every channel)

- [ ] `[HOSTED-URL]` filled and the URL loads the explicit entry HTML (not `/`)
- [x] README refreshed where it contradicts shipped behavior (PR #24, merged as 0a78add)
- [ ] Sub/community rules re-read **the day of posting** (self-promo policies change)
- [ ] Disclosure sentence present ("I built it")
- [ ] Link in comment/profile where rules are strict
- [ ] Zero claims outside §2 of this kit
- [ ] Zero references to any unpublished work of the author
- [ ] Screenshots/demo path rehearsed: palette → "Word Round-Trip Demo" is the 30-second show
- [ ] 48h reply window blocked on the calendar

## 6. Feedback loop and triage

- **Log every comment** as: reliability bug / workflow gap / breadth request / hostility.
- **Breadth requests** (sync, collaboration, AI search, reference-manager features): answer
  with the scan rule — every new surface is a reliability tax — and thank the person. Do not
  build from a thread.
- **Reliability bugs**: file against the suite discipline this repo already uses
  (`node --test`, vm-loaded real code, pins). A post that breaks trust on a bug costs more
  than the post gains.
- **Hostility about AI or about Zotero**: never defend the tool's ego; restate the
  interop-first positioning and the grounded-assist answer (scan §4).
- **Docs debt: cleared and merged.** The README's update paragraph described the old
  "close all AiPruss tabs" flow until PR #24 (merged as `0a78add`) rewrote it to match
  the shipped opt-in **Reload now** behavior. The README is safe to link publicly.

---

*Kitchen rule for the whole campaign: the scan's wedge is trust — "no account, works
offline, hands in print-ready manuscripts." Every post either strengthens that sentence or
doesn't get posted.*
