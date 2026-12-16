/* P88 - the workspace editor reads like the editorial desk on Home.

   One paper surface, ink primary action, Georgia wordmark and document title,
   Inter UI on the 15 / 13 px scale, hairline chrome, flat footer and rail.
   The format toolbar keeps every label whole ("Normal text", "System UI" were
   cut to "Normal t..." and "System ..." by fixed max-widths), and the phone
   "Show Info" pill stays off the desktop toolbar. In the dark theme the print
   sheet table now follows the sheet tokens instead of keeping a white header
   over light text.

   All colours come from the workspace theme tokens (--canvas, --fg, --paper-bg,
   --surface, --accent), so every theme carries over. Idempotent, latin1.
   Appends one block at the end of paperuss-docs.css. */
const fs = require("fs");
const path = require("path");

const file = path.join(__dirname, "..", "assets", "paperuss-docs.css");
let css = fs.readFileSync(file, "latin1");
const MARK = "/* P88 - WORKSPACE EDITOR EDITORIAL DESK";

const prev = css.indexOf(MARK);
if (prev >= 0) css = css.slice(0, prev).replace(/\s*$/, "\n");

const block = `

/* P88 - WORKSPACE EDITOR EDITORIAL DESK
   Same paper, ink and type as the Home. The editor is one sheet on a quiet
   desk: serif wordmark and document title, Inter UI, hairline chrome, ink
   primary action, flat panels. Colours come from the workspace tokens
   (--canvas, --fg, --paper-bg, --surface, --accent), so every theme carries
   over. UI text stays on the 15 px / 13 px scale. */
html[data-theme] body #editor,
html[data-theme] body #appHeader,
html[data-theme] body #editorFooter,
html[data-theme] body #sidebar.sidebar {
  --ed-paper: var(--canvas, #f4f3ed);
  --ed-sheet: var(--paper-bg, var(--surface, #ffffff));
  --ed-line: color-mix(in srgb, var(--fg, #17231b) 15%, transparent);
  --ed-line-soft: color-mix(in srgb, var(--fg, #17231b) 8%, transparent);
  --ed-soft: color-mix(in srgb, var(--accent, #2d6a4f) 10%, transparent);
  --ed-head: Georgia, "Iowan Old Style", "Times New Roman", serif;
  --ed-body: Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif;
}

@media (min-width: 761px) {
  /* Top bar: one compact line on the paper surface. */
  html[data-theme] body:not(.paperuss-zen-mode):not([data-workspace-theme]):not(.ap-dashboard-open):not(.editor-immersive-active) #appHeader {
    height: 60px !important;
    min-height: 60px !important;
    padding: 0 clamp(16px, 2.4vw, 32px) !important;
    gap: 16px !important;
    background: var(--ed-paper) !important;
    border-bottom: 1px solid var(--ed-line) !important;
    box-shadow: none !important;
    backdrop-filter: none !important;
    -webkit-backdrop-filter: none !important;
  }
  html[data-theme] body #appHeader .brand h1 {
    font-family: var(--ed-head) !important;
    font-size: 22px !important;
    font-weight: 400 !important;
    letter-spacing: -.02em !important;
    line-height: 1 !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #appHeader .brand .sub {
    font-family: var(--ed-body) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    letter-spacing: 0 !important;
    text-transform: none !important;
    padding: 0 !important;
    background: transparent !important;
    color: var(--fg-secondary) !important;
  }
  html[data-theme] body #appHeader .header-document-zone {
    max-width: 640px !important;
    height: 44px !important;
    gap: 10px !important;
  }
  html[data-theme] body #appHeader .header-doc-divider {
    background: var(--ed-line) !important;
  }
  /* The document title reads as a serif masthead, not a form field. */
  html[data-theme] body #appHeader .header-document-zone #noteTitle {
    flex: 0 1 auto !important;
    width: clamp(160px, 26vw, 420px) !important;
    height: 40px !important;
    padding: 0 10px !important;
    font-family: var(--ed-head) !important;
    font-size: 21px !important;
    font-weight: 400 !important;
    letter-spacing: -.02em !important;
    line-height: 1.1 !important;
    color: var(--fg) !important;
    background: transparent !important;
    border: 1px solid transparent !important;
    border-radius: 8px !important;
    box-shadow: none !important;
    text-overflow: ellipsis !important;
  }
  html[data-theme] body #appHeader .header-document-zone #noteTitle::placeholder {
    color: var(--fg-muted) !important;
    font-weight: 400 !important;
  }
  html[data-theme] body #appHeader .header-document-zone #noteTitle:hover {
    background: color-mix(in srgb, var(--fg) 5%, transparent) !important;
  }
  html[data-theme] body #appHeader .header-document-zone #noteTitle:focus {
    background: color-mix(in srgb, var(--fg) 4%, transparent) !important;
    border-color: var(--ed-line) !important;
    outline: none !important;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 16%, transparent) !important;
  }
  html[data-theme] body #appHeader .header-document-zone .back-btn {
    border-radius: 9px !important;
    color: var(--fg-secondary) !important;
  }
  html[data-theme] body #appHeader .search-wrap {
    flex: 0 1 300px !important;
    max-width: 300px !important;
  }
  html[data-theme] body #appHeader #searchInput {
    height: 36px !important;
    font-family: var(--ed-body) !important;
    font-size: 13px !important;
    background: var(--subtle) !important;
    border: 1px solid transparent !important;
    border-radius: 9px !important;
    color: var(--fg) !important;
    transition: background-color .18s cubic-bezier(.22, 1, .36, 1), border-color .18s cubic-bezier(.22, 1, .36, 1), box-shadow .18s cubic-bezier(.22, 1, .36, 1) !important;
  }
  html[data-theme] body #appHeader #searchInput:focus {
    background: var(--surface) !important;
    border-color: var(--ed-line) !important;
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 16%, transparent) !important;
  }
  /* Header actions: 13 px, calm ghost buttons, one ink primary action. */
  html[data-theme] body #appHeader .btn {
    min-height: 36px !important;
    border-radius: 9px !important;
    font-family: var(--ed-body) !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    letter-spacing: .005em !important;
    box-shadow: none !important;
    transition: background-color .18s cubic-bezier(.22, 1, .36, 1), color .18s cubic-bezier(.22, 1, .36, 1), border-color .18s cubic-bezier(.22, 1, .36, 1), opacity .18s cubic-bezier(.22, 1, .36, 1) !important;
  }
  html[data-theme] body #appHeader .btn-icon {
    width: 34px !important;
    min-width: 34px !important;
    padding: 0 !important;
  }
  html[data-theme] body #appHeader .header-new-btn,
  html[data-theme] body #appHeader .btn-primary {
    background: var(--fg) !important;
    color: var(--ed-sheet) !important;
    border: 1px solid var(--fg) !important;
    padding: 0 14px !important;
  }
  html[data-theme] body #appHeader .header-new-btn:hover,
  html[data-theme] body #appHeader .btn-primary:hover {
    opacity: .86 !important;
    background: var(--fg) !important;
    color: var(--ed-sheet) !important;
  }
  html[data-theme] body #appHeader .header-file-btn {
    color: var(--fg-secondary) !important;
  }
  html[data-theme] body #appHeader .header-file-btn:hover {
    background: color-mix(in srgb, var(--fg) 6%, transparent) !important;
    color: var(--fg) !important;
  }

  /* Format toolbar: one quiet row, labels whole, phone-only pill hidden. */
  html[data-theme] body #editor #formatBar,
  html[data-theme] body #editor .editor-toolbar {
    min-height: 46px !important;
    height: auto !important;
    padding: 6px 12px !important;
    gap: 2px !important;
    background: var(--ed-paper) !important;
    border-bottom: 1px solid var(--ed-line) !important;
    box-shadow: none !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn {
    height: 32px !important;
    min-width: 32px !important;
    padding: 0 8px !important;
    border-radius: 8px !important;
    font-family: var(--ed-body) !important;
    font-size: 13px !important;
    font-weight: 500 !important;
    color: var(--fg-secondary) !important;
    transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1) !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn:hover {
    background: var(--hover) !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #editor #formatBar .tool-btn.active {
    background: var(--ed-soft) !important;
    color: var(--accent) !important;
  }
  html[data-theme] body #editor #formatBar .tool-sep {
    background: var(--ed-line) !important;
    margin: 0 4px !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleBtn,
  html[data-theme] body #editor #formatBar #fontStyleBtn {
    min-width: 0 !important;
    max-width: none !important;
    padding: 0 8px !important;
    gap: 4px !important;
    font-size: 13px !important;
    font-weight: 500 !important;
  }
  html[data-theme] body #editor #formatBar #paraStyleLabel,
  html[data-theme] body #editor #formatBar #fontStyleLabel {
    overflow: visible !important;
    text-overflow: clip !important;
    white-space: nowrap !important;
  }
  html[data-theme] body #editor #formatBar .font-size-compact {
    height: 32px !important;
    border: 1px solid var(--ed-line) !important;
    border-radius: 8px !important;
    background: transparent !important;
  }
  html[data-theme] body #editor #formatBar .font-size-input {
    font-size: 13px !important;
    font-weight: 500 !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #editor #formatBar .font-size-unit {
    font-size: 13px !important;
    color: var(--fg-muted) !important;
  }
  html[data-theme] body #editor #formatBar #insertMenuBtn span {
    font-size: 13px !important;
  }
  html[data-theme] body #editor #formatBar #immersiveRevealBtn {
    display: none !important;
  }

  /* Left rail: paper surface, accent-tinted active mark. */
  html[data-theme] body #sidebar.sidebar {
    background: var(--ed-paper) !important;
    border-right: 1px solid var(--ed-line) !important;
  }
  html[data-theme] body #sidebar.sidebar .nav-btn {
    border-radius: 10px !important;
    font-family: var(--ed-body) !important;
    font-size: 13px !important;
    color: var(--fg-secondary) !important;
    transition: background-color .16s cubic-bezier(.22, 1, .36, 1), color .16s cubic-bezier(.22, 1, .36, 1) !important;
  }
  html[data-theme] body #sidebar.sidebar .nav-btn:hover {
    background: var(--hover) !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #sidebar.sidebar .nav-btn.active {
    background: var(--ed-soft) !important;
    color: var(--accent) !important;
    font-weight: 600 !important;
  }
  html[data-theme] body #sidebar.sidebar .nav-btn.active svg,
  html[data-theme] body #sidebar.sidebar .nav-btn.active i {
    color: var(--accent) !important;
  }
  html[data-theme] body #sidebar.sidebar .sidebar-rail-toggle {
    color: var(--fg-muted) !important;
  }
  html[data-theme] body #sidebar.sidebar .nav-btn .count {
    font-size: 12px !important;
    border-color: var(--ed-line) !important;
    background: transparent !important;
    color: var(--fg-secondary) !important;
  }

  /* Desk and sheet: paper under a white page with one hairline edge. */
  html[data-theme] body #editor,
  html[data-theme] body #editor .editor-scroll-container,
  html[data-theme] body #editor #editorScrollContainer {
    background: var(--ed-paper) !important;
  }
  html[data-theme] body #editor .desk-backdrop-area {
    padding-top: clamp(24px, 4dvh, 44px) !important;
  }
  html[data-theme] body #editor .pages-container .print-page-card {
    border-radius: 4px !important;
    outline: 1px solid var(--ed-line) !important;
    box-shadow: 0 1px 2px color-mix(in srgb, var(--fg) 6%, transparent), 0 18px 44px color-mix(in srgb, var(--fg) 10%, transparent) !important;
  }
  /* Dark sheet tables follow the sheet tokens so the header is not white
     behind light text. */
  html[data-theme="dark"] body #editor .print-page-card {
    --leaf-table-bg: var(--paper-bg, #14221a) !important;
    --leaf-table-head-bg: color-mix(in srgb, var(--fg, #eef5ef) 10%, var(--paper-bg, #14221a)) !important;
    --leaf-table-alt-bg: color-mix(in srgb, var(--fg, #eef5ef) 5%, var(--paper-bg, #14221a)) !important;
    --leaf-table-hover-bg: color-mix(in srgb, var(--fg, #eef5ef) 9%, var(--paper-bg, #14221a)) !important;
    --leaf-table-border: color-mix(in srgb, var(--fg, #eef5ef) 26%, transparent) !important;
  }
  html[data-theme] body #editor.layout-print .page-content-slot table,
  html[data-theme] body #editor.layout-print .page-content-slot table tr:last-child td {
    border-bottom-color: var(--ed-line) !important;
  }

  /* Footer: one quiet line, flat clusters. */
  html[data-theme] body #editor #editorFooter {
    min-height: 42px !important;
    background: var(--ed-paper) !important;
    border-top: 1px solid var(--ed-line) !important;
    font-family: var(--ed-body) !important;
    color: var(--fg-secondary) !important;
    box-shadow: none !important;
  }
  html[data-theme] body #editorFooter :is(span, button) {
    font-size: 13px !important;
  }
  html[data-theme] body #editorFooter .footer-status-cluster,
  html[data-theme] body #editorFooter .footer-context-cluster,
  html[data-theme] body #editorFooter .print-controls-group,
  html[data-theme] body #editorFooter .layout-mode-segmented {
    background: transparent !important;
    border-color: transparent !important;
  }
  html[data-theme] body #editorFooter .footer-cluster-divider {
    background: var(--ed-line) !important;
  }

  /* Empty state: the same serif voice as the Home greeting. */
  html[data-theme] body #editor .editor-empty {
    gap: 14px !important;
    padding: 24px !important;
    background: var(--ed-paper) !important;
  }
  html[data-theme] body #editor .editor-empty .paperuss-hero-logo {
    width: 64px !important;
    height: 64px !important;
    border-radius: 16px !important;
    box-shadow: 0 1px 2px color-mix(in srgb, var(--fg) 8%, transparent), 0 12px 30px color-mix(in srgb, var(--fg) 12%, transparent) !important;
  }
  html[data-theme] body #editor .editor-empty h2 {
    font-family: var(--ed-head) !important;
    font-size: clamp(30px, 3vw, 40px) !important;
    font-weight: 400 !important;
    letter-spacing: -.025em !important;
    line-height: 1.05 !important;
    color: var(--fg) !important;
  }
  html[data-theme] body #editor .editor-empty p {
    max-width: 38ch !important;
    font-family: var(--ed-body) !important;
    font-size: 15px !important;
    line-height: 1.55 !important;
    color: var(--fg-secondary) !important;
  }
  html[data-theme] body #editor .editor-empty .btn,
  html[data-theme] body #editor .editor-empty .btn-primary {
    min-height: 40px !important;
    padding: 0 16px !important;
    border-radius: 10px !important;
    font-family: var(--ed-body) !important;
    font-size: 13px !important;
    font-weight: 600 !important;
    background: var(--fg) !important;
    color: var(--ed-sheet) !important;
    border: 1px solid var(--fg) !important;
    box-shadow: none !important;
  }
}

/* Phone flow view: keep the bottom toolbar, quiet the title and bars. */
@media (max-width: 760px) {
  html[data-theme] body:not(.paperuss-zen-mode):not([data-workspace-theme]):not(.ap-dashboard-open):not(.editor-immersive-active) #appHeader {
    background: var(--ed-paper) !important;
    border-bottom-color: var(--ed-line) !important;
  }
  html[data-theme] body:not(.paperuss-zen-mode):not([data-workspace-theme]) #appHeader .header-document-zone #noteTitle {
    font-family: var(--ed-head) !important;
    font-size: 19px !important;
    font-weight: 400 !important;
    letter-spacing: -.015em !important;
  }
  html[data-theme] body:not(.paperuss-zen-mode):not([data-workspace-theme]) #appHeader .header-document-zone #noteTitle:focus {
    outline: none !important;
    border-color: var(--ed-line) !important;
    box-shadow: 0 0 0 2px color-mix(in srgb, var(--accent) 16%, transparent) !important;
  }
  html[data-theme] body:not(.paperuss-zen-mode):not([data-workspace-theme]) #editor.editor .editor-toolbar {
    background: var(--ed-paper) !important;
    border-top: 1px solid var(--ed-line) !important;
    border-bottom: 0 !important;
  }
  html[data-theme] body:not(.paperuss-zen-mode):not([data-workspace-theme]) #editor #editorFooter {
    background: var(--ed-paper) !important;
    border-top-color: var(--ed-line) !important;
    font-size: 13px !important;
  }
  html[data-theme] body:not(.paperuss-zen-mode):not([data-workspace-theme]) #editor #editorFooter :is(span, button) {
    font-size: 13px !important;
  }
  html[data-theme] body:not(.paperuss-zen-mode) #editor .editor-empty h2 {
    font-size: 30px !important;
  }
}

@media (prefers-reduced-motion: reduce) {
  html[data-theme] body :is(#appHeader, #sidebar, #editorFooter, #editor .editor-toolbar, #editor .editor-empty),
  html[data-theme] body :is(#appHeader, #sidebar, #editorFooter, #editor .editor-toolbar, #editor .editor-empty) * {
    animation: none !important;
    transition: none !important;
  }
}
`;

css = css.replace(/\s*$/, "\n") + block;
fs.writeFileSync(file, css, "latin1");
console.log("P88 applied: workspace editor editorial desk");
