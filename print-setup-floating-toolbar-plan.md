# Page Setup: modal → floating toolbar

## What is on screen today

The card in the screenshot is not a settings panel that happens to be floating. It is a
`modal-overlay` dialog whose whole job is to **relocate the real print ribbon** into
itself:

```
openPrintRibbonModal()            PapeRuss-v60.1.0-tablet-edition.html:3354
  → builds  .modal-overlay > .modal.paperuss-page-setup-modal
  → moves   #printRibbon  into  #ppPrintRibbonHost
  → adds    .in-modal
```

and `paperuss-docs.css:36109` then does the opposite for everything else:

```
#printRibbon:not(.in-modal) { display: none !important; }
#printRibbon.in-modal       { display: flex !important; ... }
```

So the app has a genuine, working, 12-control print ribbon (`#printRibbon`, in
`bundle-10.js:3500`) that is *deliberately hidden* at all times and only ever seen
through a dialog. Everything visible in the screenshot — the title, the subtitle, the
"Done" button, the cream card, the dimmed page behind it — is scaffolding built around
one element that could simply be shown.

Three concrete consequences:

1. **The overlay is doing nothing.** A page-setup control is ambient: you change paper
   size, look at the page, change it again. The scrim (`rgba(0,0,0,.14)`) blocks that
   loop, and "Done" exists only to undo a container that did not need to exist.
2. **The dropdown escapes the card.** `.ribbon-dropdown-panel` is `position: fixed`
   with `z-index: 2147483640` (CSS:29746). Inside the modal it is re-anchored by
   `#paperussPageSetupOverlay .ribbon-dropdown-wrap > [id^="ribbon"]` (CSS:37964) at
   `top: calc(100% + 4px)`. In the screenshot the "US Letter" list has fallen out of
   the card's flow and sits detached, clipped at the left edge — two surfaces with
   different materials competing over the same settings.
3. **Two mutually exclusive homes.** The ribbon is either "in the modal" (visible) or
   in its layout slot (hidden). Any third place — a floating bar — needs to be a
   *view* of that ribbon, not a fourth copy of its markup.

## Target

A floating toolbar: one horizontal pill, no scrim, anchored under the top bar over the
page column, draggable, dismissed by nothing (it is not a dialog). This is the
Google-Docs / Word floating-mini-toolbar shape, which is what the request is
describing — the controls stay within reach while the page stays live underneath.

```
        ┌──────────────────────────────────────────────────────────────┐
        │ ⠿ │ Letter ▾ │ ⟳ Portrait ▾ │ ⤢ Normal ▾ │ ▤ 1-Page ▾ │ ⋯ │ Export │
        └──────────────────────────────────────────────────────────────┘
             ↑ drag          ↑ popovers open 6px below the button, attached to it
```

### Spec

| | |
|---|---|
| Container | `height: 42px`, `border-radius: 14px`, padding `0 6px`, `gap: 2px` |
| Surface | `backdrop-filter: blur(24px) saturate(180%)`, `background: color-mix(in srgb, var(--surface) 88%, transparent)` |
| Edge | `1px color-mix(in srgb, var(--border) 70%, transparent)` |
| Shadow | `0 12px 28px rgba(0,0,0,.16), 0 2px 6px rgba(0,0,0,.06)` — a floating object needs to be lifted, a dialog needs to be *bigger*, not darker |
| Buttons | `30px` tall, `8px` radius, 14px icon + 11.5px/600 label, `padding: 0 9px` |
| Active | `--accent-soft` bg, `--accent` fg (matches the ribbon's own `.active`) |
| Primary | Export PDF: `--accent` fill, white, pinned right |
| Grip | 6-dot handle, left, muted; `cursor: grab`; double-click resets position |
| Position | `position: fixed`, centred over the **page column** (not the viewport), `top: topbar + 10px`; clamped with an 8px safe margin; stored as `%` so it survives resize |
| Popover | anchored to its button, `6px` below, `220px` wide, `12px` radius, same surface + shadow, opens in `120ms` (opacity + `translateY(-4px)`) |
| Empty | no title, no subtitle, no "Done" |
| Mobile | not shown — the ribbon is already `display:none` in the phone/tablet print block (CSS:4769) |

### Why no title / no Done

Every piece of chrome in the modal answers a question the floating bar does not raise.
A dialog must name itself and offer an exit; a toolbar is identified by what it contains.
Deleting the three lines of header text and the button is not minimalism for its own
sake — it removes the two elements that make the card read as a dialog.

### How it should be built (not a copy of the ribbon)

Clone **no options**. The floating bar is a second face of `#printRibbon`:

- labels read from `#ribbonSizeLabel`, `#ribbonOrientLabel`, … on each open/focus
- popovers are built from the ribbon's own panels (`#ribbonSizeDropdown .ribbon-opt`)
- a selection dispatches `click()` on the real option, so `setPageSize()` /
  `setPageOrientation()` / … run exactly once, from exactly one place
- action buttons call the existing handlers (`toggleRulerBtn`, `insertPageBreakBtn`,
  `ribbonPrintBtn`)

That is ~120 lines that cannot drift out of sync with the ribbon, and it means the
modal path can be deleted outright rather than kept as a fallback.

### What gets deleted

| | |
|---|---|
| `openPrintRibbonModal()` + the `#paperussPageSetupOverlay` markup + the anchor dance | `PapeRuss-v60.1.0-tablet-edition.html:3354–3434` |
| `#printRibbon:not(.in-modal){display:none}`, `#printRibbon.in-modal{…}` | CSS:36108–36133 |
| `#paperussPageSetupOverlay …` positioning rules (2 blocks) | CSS:36351–36357, 37948–37971 |
| `.paperuss-page-setup-modal` width override | CSS:36134 |

Kept, deliberately: `#printRibbon` itself (still used for print layout), the Zen
control overlay that borrows the same `.paperuss-page-setup-modal` class (needs a
rename if that rule is removed), and the `.editor.layout-print #openPrintRibbonModalBtn`
launcher — it becomes the bar's toggle.

### Open questions

1. **Should the bar be permanent in print/Herbarium mode, or summoned?**
   Recommendation: permanent while `layout-print` is active, since that is the only
   mode where paper size, margins and tone change anything. It costs 42px of vertical
   space that the current ribbon already occupies when it *is* shown, so this is not
   new chrome — it is the same chrome, movable.
2. **Does the ribbon row survive?** If the floating bar is the only printer UI, the
   inline `#printRibbon` row in the editor flow can be retired entirely and the bar
   becomes the single surface. Recommendation: yes, and let the bar take the ribbon's
   place rather than duplicating it on screen.
3. **Drag or fixed?** Recommendation: draggable, with double-click-to-reset, because
   the page column is centred and a wide document needs the bar off to one side.
4. **Where does "Setup" live in the footer now?** The existing `⚙` launcher
   (`#openPrintRibbonModalBtn`) toggles the bar instead of opening the modal.
