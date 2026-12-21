---
name: AiPruss
description: "Local-first writing, slides and publishing studio — The Evergreen Study"
colors:
  moss: "#517153"
  moss-deep: "#385340"
  evergreen: "#2D6A4F"
  evergreen-deep: "#1B4332"
  sage: "#5AA86C"
  chalk: "#F8FAFC"
  paper: "#FFFFFF"
  ink: "#0F172A"
  slate: "#475569"
  slate-muted: "#64748B"
  mist: "#F1F5F9"
  hairline: "#E2E8F0"
  deep-redwood: "#0A110D"
  night-surface: "#111C16"
  night-text: "#F0F4F1"
  night-muted: "#A3B5AA"
  night-border: "#23352B"
  danger: "#DC2626"
  amber: "#D97706"
typography:
  display:
    fontFamily: 'Georgia, "Iowan Old Style", "Times New Roman", serif'
    fontSize: "clamp(44px, 6.6vw, 80px)"
    fontWeight: 400
    lineHeight: "0.96"
    letterSpacing: "-0.035em"
  headline:
    fontFamily: 'Georgia, "Iowan Old Style", "Times New Roman", serif'
    fontSize: "clamp(21px, 2vw, 25px)"
    fontWeight: 400
    lineHeight: "1.12"
    letterSpacing: "-0.02em"
  masthead:
    fontFamily: 'Georgia, "Iowan Old Style", "Times New Roman", serif'
    fontSize: "21px"
    fontWeight: 400
    lineHeight: "1.1"
    letterSpacing: "-0.02em"
  title:
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "15px"
    fontWeight: 600
    lineHeight: "1.3"
  body:
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "15px"
    fontWeight: 400
    lineHeight: "1.55"
  label:
    fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif'
    fontSize: "13px"
    fontWeight: 600
    lineHeight: "1.35"
rounded:
  sm: "6px"
  md: "8px"
  control: "9px"
  base: "10px"
  lg: "12px"
  xl: "14px"
  sheet: "16px"
  pill: "999px"
  circle: "50%"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "20px"
  "2xl": "24px"
  "3xl": "40px"
components:
  button-primary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.control}"
    padding: "9px 15px"
    height: "40px"
  button-quiet:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 14px"
    height: "36px"
  search-field:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "6px 12px 6px 36px"
    height: "36px"
    width: "300px"
  quick-action:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xl}"
    padding: "14px 16px"
    height: "78px"
  action-tile:
    backgroundColor: "{colors.mist}"
    textColor: "{colors.moss}"
    rounded: "{rounded.control}"
    size: "34px"
  home-music-pill:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "20px 16px 16px"
    width: "560px"
  music-play:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.circle}"
    size: "42px"
  dialog:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "24px"
    width: "380px"
---

# Design System: AiPruss

## Overview

**Creative North Star: "The Evergreen Study"**

The Evergreen Study is a quiet room for writing: paper on the desk, ink for text and primary actions, and a single evergreen accent that marks what can be used. The interface keeps the calm of a printed page while it stays a working web app on tablet, phone and desktop.

Home and the editor are two sheets on the same desk. Home states the day in a large Georgia serif greeting, sets four quick actions into one connected strip, and divides every section with a hairline instead of a card box. The editor repeats the same paper, ink and type: a serif wordmark, a serif document title, Inter controls and one ink primary action.

The confirmed voice is calm, literary and disciplined: plain, short sentences and no sales language. Confirmed visual rejections are loud gradients, glass cards and neon accents. Motion stays quiet: editorial controls ease in 0.18s with `cubic-bezier(.22, 1, .36, 1)`, dialogs pop in 0.15s, toasts slide up in 0.2s, and reduced-motion rules remove animation and transitions.

**Key Characteristics:**
- Paper, ink and hairline structure with no card shadows on Home or editor sections.
- Georgia serif for names and headings; Inter for controls, body and data.
- Two UI text sizes on editorial surfaces: 15px and 13px.
- One evergreen or moss accent for interaction, active icons and focus rings.
- Ink-on-paper primary actions; the only lifted surface on Home is the fixed music pill.

## Colors

Paper and ink carry the palette; evergreen and moss mark interaction.

### Primary
- **Moss** (#517153): runtime default accent preset (`paperuss` in `assets/bundle-10.js`) written to `--accent`; appears on the Home brandmark, active icons, links and soft icon tiles.
- **Moss Deep** (#385340): default `--accent-emphasis`; pressed and hover accent.
- **Evergreen** (#2D6A4F): light-theme `--accent` token and the light `--success` color.
- **Evergreen Deep** (#1B4332): light-theme accent emphasis.
- **Sage** (#5AA86C): dark-theme `--accent` token.

### Neutral
- **Chalk** (#F8FAFC): light canvas and page paper.
- **Paper** (#FFFFFF): document sheets, cards, dialogs and the music pill.
- **Ink** (#0F172A): primary text, primary button fill and serif headings.
- **Slate** (#475569): secondary body text and subtitles.
- **Slate Muted** (#64748B): metadata, placeholders and inactive icons.
- **Mist** (#F1F5F9): input fills, quiet buttons and subtle surfaces.
- **Hairline** (#E2E8F0): theme borders and dividers.

### Dark Theme — Deep Redwood Night
- **Deep Redwood** (#0A110D): dark canvas.
- **Night Surface** (#111C16): dark panels and cards.
- **Night Text** (#F0F4F1): dark primary text.
- **Night Muted** (#A3B5AA): dark secondary text.
- **Night Border** (#23352B): dark borders and dividers.
- **Sage** (#5AA86C): dark accent token; the same default Moss preset (#517153) is applied at runtime.

### Semantic
- **Danger** (#DC2626 light, #D15656 dark): delete actions and errors.
- **Amber** (#D97706 light, #C78B38 dark): attention and warning states.

### Named Rules
**The Ink-on-Paper Rule.** Primary actions in Home and the editor use ink on paper (`--fg` background with `--ed-sheet` or `--dash-paper` text), not an accent fill.

**The One Accent Rule.** Moss or evergreen appears on interaction only: links, active icons, focus rings and icon tiles tinted about 9–10 percent. Pages stay paper, not green.

## Typography

**Display Font:** Georgia, "Iowan Old Style", "Times New Roman", serif.
**Body Font:** Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif.
**Document Headings Font:** "Charter", "Iowan Old Style", "Palatino", "Georgia", serif, weight 600, tracking -0.015em for headings inside note bodies and page slots.

Georgia carries the wordmark, document title, Home greeting and section headings. Inter carries controls, body and metadata. Inter loads without blocking paint from Google Fonts and falls back to the system stack offline.

### Hierarchy
- **Display** (Georgia, 400, clamp(44px, 6.6vw, 80px), line-height 0.96, tracking -0.035em): Home greeting only.
- **Headline** (Georgia, 400, clamp(21px, 2vw, 25px), line-height 1.12, tracking -0.02em): Home section headings and update card title.
- **Masthead** (Georgia, 400, 21–22px, line-height 1.1, tracking -0.02em): header wordmark and document title.
- **Title** (Inter, 600, 15px, line-height 1.3): quick action titles and row titles; the music pill title is 13px/1.3.
- **Body** (Inter, 400, 15px, line-height 1.55): Home intro and guide copy; the base app body is 14px/1.5.
- **Label** (Inter, 600, 13px, line-height 1.35): buttons, row metadata, card actions and timestamps; dates, times and counts use tabular numerals.

### Named Rules
**The Two-Voice Rule.** Georgia speaks names and section titles; Inter speaks controls, body and data. Do not set buttons, inputs or metadata in serif, and do not set section headings in Inter. Two exceptions keep their role: the document title masthead field keeps Georgia because it is a heading, and the compact Home music pill title uses Inter 13px because it is a control label, not a section heading.

**The 15/13 Rule.** Editorial Home and editor UI text uses only 15px and 13px beside the serif headings. Do not add a new 12px or 14px text size there.

## Layout

- The app shell fills the viewport (`height: 100dvh`) with a column layout and a 58px base header; the editorial editor header is 60px (P88), and the Home top bar is 64px and sticky (60px on phone).
- Home column: `min(1040px, 100% - 48px)` centered, top padding `clamp(28px, 4.5vw, 56px)`, bottom padding 150px (170px on phone) to clear the fixed music pill.
- Home quick strip: 4 equal columns with 0 gap and 1px dividers, 78px min-height; 2×2 on ≤640px with 72px min-height.
- Home content grid: `minmax(0, 1.2fr) minmax(0, .85fr)` with `clamp(28px, 4vw, 52px)` column gap; one column on ≤640px with a 26px top margin.
- Sidebar: 240px expanded; 68px icon rail in the 641–1024px tablet range where the menu toggle appears.
- Breakpoints in use: ≤390px compact phone; ≤430px the music pill hides the previous-track control; ≤640px phone; ≤760px legacy dashboard; 641–1024px tablet; 761px+ editorial desktop header.
- Spacing base is 4px (`--spacing: 0.25rem`); recurring steps are 4, 8, 12, 14, 16, 20, 24 and 40px.
- Phone tab bar is fixed at the bottom, 56px tall, above the safe-area inset.
- Editor format toolbar: one full-width flat paper row below the editor header, separated by a 1px hairline, with no card, radius or shadow. Controls are 34px on desktop and 40px on tablets and touch; the desktop row stays on one line with hidden horizontal overflow.
- Editor footer: 46px tall with 34px controls on desktop and 40px controls on coarse pointers; the sidebar rail toggle is 34px on desktop and 40px on coarse pointers.
- Touch rule: controls grow to 40–44px under `(hover: none), (pointer: coarse)`; desktop header controls are 36px.

## Elevation & Depth

Elevation is reserved for things that float above the paper. Home and editor sections are flat: transparent blocks separated by a 1px hairline, with no border box and no shadow. Paper sheets carry a soft stack shadow so they read as physical pages. The fixed music pill, dialogs, menus, popovers and toasts are the only chrome that lifts.

**Shadow Vocabulary**
- `paper-sheet-light`: `0 1px 3px rgba(35, 47, 36, 0.05), 0 12px 32px rgba(35, 47, 36, 0.09), 0 0 0 1px var(--border)` — document sheets in the light theme.
- `paper-sheet-dark`: `0 2px 6px rgba(0, 0, 0, 0.45), 0 16px 40px rgba(0, 0, 0, 0.60), 0 0 0 1px var(--border)` — document sheets in the dark theme.
- `music-pill`: `0 8px 24px color-mix(in srgb, var(--dash-ink) 12%, transparent)` — the fixed Home music pill.
- `floating-light`: `0 18px 48px rgba(41, 68, 53, 0.15), 0 2px 10px rgba(41, 68, 53, 0.07)` — menus, popovers and panels in the light theme.
- `floating-dark`: `0 18px 48px rgba(0, 0, 0, 0.58), 0 2px 10px rgba(0, 0, 0, 0.28)` — the same floating surfaces in the dark theme.
- `dialog`: `0 20px 48px rgba(0, 0, 0, 0.5)` — modal dialogs.
- `toast`: `0 12px 32px rgba(0, 0, 0, 0.45)` — toast messages.

### Named Rules
**The Lifted Pill Rule.** Only floating things cast a shadow: the fixed music pill, dialogs, menus, toasts and the paper sheet. Home and editor section blocks stay flat; a card box with a drop shadow is off-system.

## Shapes

Corners are soft and modest: 8–9px on controls, 12–14px on Home containers and 16px on dialogs. Hairlines do the structural work; full pills are kept for search and small chips.

- **Radii in use:** 6px paper sheet and note icon; 8px brandmark and mini buttons; 9px buttons, inputs, round action buttons and icon tiles; 10px base `--radius`; 12px music pill and patch box; 14px quick strip; 16px dialog; 999px and 99px pills; 50% circles for play and round icon buttons.
- **Borders:** theme borders use `--border` (#E2E8F0 light, #23352B dark). Editorial Home and editor hairlines derive from ink: `color-mix(in srgb, var(--fg) 15–16%, transparent)`.

### Named Rules
**The Hairline-First Rule.** Sections, rows and toolbars separate with one 1px line. Do not wrap a Home section in a bordered card.

## Components

### Buttons
Calm, compact controls with one ink primary action per surface.
- **Primary**: ink fill (#0F172A) on paper text (#FFFFFF), 1px solid ink border, 9px radius, 40px min-height, padding 9px 15px, Inter 13px weight 600. Hover drops opacity to 0.86; active shifts down 0.5px; focus-visible shows a 3px ring `rgba(92, 133, 91, 0.55)` with 3px offset.
- **Quiet / ghost**: mist fill (#F1F5F9) or transparent, 1px hairline border (or none for ghost), 9px radius, 36px min-height, padding 6px 14px, Inter 13px weight 600. Hover uses an ink tint of 5–6%.
- **Icon buttons**: 34px desktop, 40px on Home card actions for coarse pointers, 44px mini row actions on coarse pointers; 8–9px radius.
- **Play button**: 42px circle, ink fill, paper text, soft `0 5px 13px rgba(49, 90, 69, 0.2)` under the legacy music card; the editorial pill keeps the ink circle with no extra shadow.

### Search Field
Quiet pill-to-rectangle input in the header.
- 36px height, 9px radius, 1px transparent border, mist fill (#F1F5F9), Inter 13px, padding 6px 12px 6px 36px with a leading 16px icon.
- Focus turns the fill to Paper, shows a hairline border and a 3px accent ring at 16% opacity. Placeholder uses Slate Muted (#64748B).

### Quick Action Strip
The four Home entry points, joined as one paper strip.
- One paper container (#FFFFFF) with a 1px ink hairline border, 14px radius, 4 equal columns divided by 1px hairlines; each button has min-height 78px (72px phone), padding 14px 16px (12px 13px phone), gap 12px.
- A 34px icon tile (32px phone) with 9px radius, accent tint at 9% and Moss icon color; title Inter 15px weight 600; sub-line Inter 13px Slate.
- Hover adds a 5% ink tint; active adds 9%. Focus-visible uses the 3px ring above. On ≤640px the strip becomes 2×2 with horizontal and vertical hairlines.

### Home Music Pill
The one fixed, lifted control on Home.
- Fixed at the bottom, centered, `bottom: 14px + env(safe-area-inset-bottom)`; on phone it sits 76px above the bottom to clear the 56px tab bar, with 9px side insets.
- Width `min(560px, 100%)` (372px on a 390px phone), 12px radius, Paper fill, 1px ink hairline border, shadow `music-pill`, padding 20px 16px 16px (P115 sets 16px left and right; phone computed 18px 16px 14px).
- Anatomy: 36px art tile (border-radius 10px, 9% accent tint, Moss Lucide music icon), title Inter 13px weight 600, round 34px player controls with Lucide skip-back, play/pause and skip-forward icons, and a 42px ink play circle with a Lucide play/pause icon. On coarse pointers and phones the round controls are 40px and the play circle is 44px. The previous-track button hides at ≤430px. The sound link uses a Lucide arrow-up-right icon and the close control uses a Lucide x icon.
- Hover on controls adds a mist tint and scales 1.06; focus-visible uses a 3px accent ring.

### Dialog and Menus
Floating surfaces that earn their shadow.
- Dialog: Paper or `--overlay` surface, 1px hairline border, 16px radius, 24px padding, width `min(380px, 90%)` (wide dialogs up to 580px), shadow `dialog`; title Inter 16px weight 600, body Inter 13.5px Slate, actions right-aligned with an 8px gap.
- Overlay dims the page: `rgba(15, 23, 42, 0.48)` in light, `rgba(3, 7, 18, 0.76)` in dark, with blur 2px.
- Menus and popovers: `--floating-surface`, 1px `--floating-border`, 10–12px radius, shadow `floating-light` / `floating-dark`; hover rows use Mist or a subtle fill. Enter animation `pop` 0.15s ease.

### Toast
One line of confirmation at the bottom center.
- `#toast-container` is fixed bottom 24px and centered; toast is Paper/overlay, 1px hairline border, 10px radius, padding 10px 16px, Inter 13px weight 500, shadow `toast`, min-width 240px; action link in Moss weight 600. Enter animation `slideUp` 0.2s ease.

### Navigation
- **Sidebar**: 240px wide, Chalk fill, 1px hairline right border, 8px horizontal padding; collapses to a 68px icon rail on tablet (641–1024px) where a menu toggle appears.
- **Phone tab bar**: fixed bottom, 56px tall, Paper fill, 1px hairline top border, four equal tabs (Notes, Tasks, Search, More). Each tab is a column of a 20px line icon and a 13px label with weight 600 and 3px gap; inactive Slate Muted, active Moss (#517153). The bar clears the safe-area inset.
- **Header notification badge**: 13px weight 600 white text on the danger fill, 20px tall, positioned at the top-right of the bell button.

### Paper Sheet
The document surface that anchors the metaphor.
- Paper fill (`--surface` / `--paper-bg`), 6px radius, 1px `--border` ring, shadow `paper-sheet-light` or `paper-sheet-dark`; print page width is 210mm (`--paper-width`) and min-height 297mm (`--sheet-height: 297mm`).

## Do's and Don'ts

### Do:
- **Do** set Home and editor headings, wordmark and document title in Georgia; set controls, body and metadata in Inter.
- **Do** use ink (#0F172A) on paper for primary actions in Home and the editor.
- **Do** keep editorial Home and editor UI text on 15px and 13px.
- **Do** use 1px hairlines (`color-mix(in srgb, var(--fg) 16%, transparent)`) to separate sections and rows.
- **Do** use Moss (#517153), Evergreen (#2D6A4F) or Sage (#5AA86C) for links, active icons, focus rings and 9–10% tinted icon tiles.
- **Do** keep the Home music pill at 16px left and right padding and 40–44px touch controls on coarse pointers.
- **Do** respect `data-theme="light"`, `data-theme="dark"` and `prefers-reduced-motion`.

### Don't:
- **Don't** add drop shadows or border boxes to Home and editor section blocks; only floating surfaces lift.
- **Don't** fill primary buttons in editorial surfaces with accent green; use ink on paper.
- **Don't** add gradients, glass blur cards or neon accents to editorial chrome.
- **Don't** bring back uppercase eyebrows, badge chips or a banner card on Home.
- **Don't** use serif for buttons or inputs, or Inter for section headings.
- **Don't** use pure black text; use Ink (#0F172A) on light and Night Text (#F0F4F1) on dark.
