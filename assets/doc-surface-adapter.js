/* ==========================================================================
 * PapeRuss Unified Doc Surface Adapter (v60.7.0 · Phase 2 Consolidation)
 * Single canonical controller over Canopy (#noteBody) & Leaf/Print (.page-content-slot):
 *   1. Surface Adapter API (window._paperussSurface)
 *   2. Viewport-safe Popover & Print Ribbon Geometry Controller
 *   3. Single-Owner Font Size Dropdown & Numeric Input Controller
 *   4. Universal Table Column Resize Controller
 * ========================================================================== */
(function initPaperussDocSurfaceAdapter() {
  "use strict";
  if (typeof window === "undefined" || window._paperussSurface?.version === "v60.7.0") return;

  function bridges() {
    return window._paperussSurfaceBridges || {};
  }

  function polish() {
    return window._paperussEditorPolishV35 || {};
  }

  function getLayoutMode() {
    return (document.querySelector(".editor.layout-print") || document.body?.classList.contains("layout-print"))
      ? "print"
      : "web";
  }

  function getActiveRoot(hintNode = null) {
    if (hintNode) {
      const el = hintNode.nodeType === 1 ? hintNode : hintNode.parentElement;
      const slot = el?.closest?.(".page-content-slot");
      if (slot?.closest?.("#pagesContainer")) return slot;
      const noteBody = el?.closest?.("#noteBody");
      if (noteBody) return noteBody;
    }
    const b = bridges();
    const fromBridge = b.activeFormattingRoot?.() || window.activeFormattingRoot?.();
    if (fromBridge && fromBridge.isConnected && !fromBridge.closest?.("#paperussAiDrawer, #modalRoot")) {
      return fromBridge;
    }
    const sel = window.getSelection?.();
    if (sel?.anchorNode) {
      const anchorEl = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
      const slot = anchorEl?.closest?.(".page-content-slot");
      if (slot?.closest?.("#pagesContainer")) return slot;
      const noteBody = anchorEl?.closest?.("#noteBody");
      if (noteBody) return noteBody;
    }
    if (getLayoutMode() === "print") {
      return document.querySelector("#pagesContainer .page-content-slot");
    }
    return document.getElementById("noteBody") || document.querySelector(".page-content-slot");
  }

  function getProjectionRoots() {
    const b = bridges();
    if (typeof b.editorProjectionRoots === "function") {
      const roots = b.editorProjectionRoots();
      if (Array.isArray(roots) && roots.length) return roots;
    }
    if (getLayoutMode() === "print") {
      return Array.from(document.querySelectorAll("#pagesContainer .page-content-slot"));
    }
    const nb = document.getElementById("noteBody");
    return nb ? [nb] : [];
  }

  let localSavedRange = null;

  let multiSlotControllerApi = null;

  function bookmarkSelection() {
    if (getLayoutMode() === "print" && (multiSlotControllerApi?.hasMultiSlotSelection?.() || bridges().isPrintDocumentBodySelected?.())) {
      localSavedRange = null;
      return true;
    }
    const b = bridges();
    const p = polish();
    if (typeof b.rememberToolbarSelection === "function") b.rememberToolbarSelection();
    else if (typeof p.rememberToolbarSelection === "function") p.rememberToolbarSelection();

    const sel = window.getSelection?.();
    if (sel && sel.rangeCount) {
      const range = sel.getRangeAt(0);
      const root = getActiveRoot(range.commonAncestorContainer);
      if (root && root.contains(range.commonAncestorContainer)) {
        localSavedRange = range.cloneRange();
        return true;
      }
    }
    return false;
  }

  function restoreSelection() {
    if (getLayoutMode() === "print" && (multiSlotControllerApi?.hasMultiSlotSelection?.() || bridges().isPrintDocumentBodySelected?.())) {
      return true;
    }
    const b = bridges();
    const p = polish();
    if (localSavedRange) {
      try {
        const sel = window.getSelection?.();
        if (sel) {
          sel.removeAllRanges();
          sel.addRange(localSavedRange.cloneRange());
          return true;
        }
      } catch (_) {}
    }
    if (typeof b.restoreToolbarSelection === "function") return b.restoreToolbarSelection();
    if (typeof p.restoreToolbarSelection === "function") return p.restoreToolbarSelection();
    return false;
  }

  function clearBookmark() {
    localSavedRange = null;
    bridges().clearToolbarSelectionBookmark?.();
  }

  function execCommand(command, value) {
    if (getLayoutMode() === "print" && multiSlotControllerApi?.hasMultiSlotSelection?.()) {
      if (multiSlotControllerApi.applyMultiSlotCommand(command, value)) {
        bridges().snapshotHistory?.(null, true);
        refreshToolbar();
        return true;
      }
    }
    const p = polish();
    const b = bridges();
    if (typeof b.applyCommand === "function") return b.applyCommand(command, value);
    if (typeof p.applyCommand === "function") return p.applyCommand(command, value);
    if (typeof window._paperussV32Test?.applyCommand === "function") {
      return window._paperussV32Test.applyCommand(command, value);
    }
    if (typeof b.executeCommand === "function") return b.executeCommand(command, value);
    if (command === "fontSize") {
      if (typeof b.applyFontSize === "function") return b.applyFontSize(value);
      if (typeof b.formatDoc === "function") return b.formatDoc("fontSize", value);
    }
    if (typeof b.formatDoc === "function") return b.formatDoc(command, value);
    try { return document.execCommand(command, false, value); } catch (_) { return false; }
  }

  function commitEdit({ targetRoot = null, inputType = "insertReplacementText", recompose = false, preserveSelection = true, trusted = false } = {}) {
    const root = (targetRoot && targetRoot.isConnected) ? targetRoot : getActiveRoot();
    if (trusted) window.__paperussAiTrustedInsertActive = true;
    try {
      if (root) {
        try {
          root.dispatchEvent(new InputEvent("input", { bubbles: true, cancelable: false, inputType }));
        } catch (_) {
          root.dispatchEvent(new Event("input", { bubbles: true }));
        }
      }
      const b = bridges();
      if (root?.classList?.contains("page-content-slot")) {
        (b.syncFromPageSlots || window.syncFromPageSlots)?.({ recompose: !!recompose, preserveSelection: !!preserveSelection });
      } else {
        (b.handleBodyInput || window.handleBodyInput || window._handleBodyInput)?.();
      }
    } finally {
      if (trusted) setTimeout(() => { window.__paperussAiTrustedInsertActive = false; }, 450);
    }
  }

  function syncFontSizeInputFromCaret() {
    const input = document.getElementById("fontSizeInput") || document.getElementById("szInput");
    if (!input || document.activeElement === input) return;
    let el = null;
    if (getLayoutMode() === "print" && multiSlotControllerApi?.hasMultiSlotSelection?.()) {
      const r0 = multiSlotControllerApi.getSelectionRanges?.()?.[0];
      const n = r0?.startContainer;
      el = n?.nodeType === 1 ? n : n?.parentElement;
    } else if (getLayoutMode() === "print" && bridges().isPrintDocumentBodySelected?.()) {
      const s0 = document.querySelector("#pagesContainer .page-content-slot");
      el = s0?.firstElementChild || s0;
    } else {
      const root = getActiveRoot();
      const sel = window.getSelection?.();
      if (!root || !sel || !sel.rangeCount) return;
      const node = sel.anchorNode;
      el = node?.nodeType === 1 ? node : node?.parentElement;
      if (!el || !root.contains(el)) return;
    }
    if (!el) return;
    const px = parseFloat(window.getComputedStyle(el).fontSize);
    if (!px || isNaN(px)) return;
    const pt = Math.round(px * 0.75 * 10) / 10;
    if (pt > 0 && Math.abs(pt - (parseFloat(input.value) || 0)) > 0.09) {
      input.value = String(pt);
    }
  }

  function refreshToolbar() {
    const b = bridges();
    const p = polish();
    if (typeof b.updateToolbarState === "function") b.updateToolbarState();
    else if (typeof p.updateToolbarState === "function") p.updateToolbarState();
    else if (typeof window.updateToolbarState === "function") window.updateToolbarState();
    syncFontSizeInputFromCaret();
  }

  /* ------------------------------------------------------------------------
   * 2. Consolidated Popover & Print Ribbon Geometry Controller
   *    (Replaces #paperuss-v43-1-ui-geometry-patch + #paperuss-leaf-toolbar-popover-geometry-v1)
   * ------------------------------------------------------------------------ */
  function installPopoverGeometryController() {
    if (window.__paperussSurfacePopoverInstalled) return;
    window.__paperussSurfacePopoverInstalled = true;

    const triggerMap = {
      paraStyleDropdown: "paraStyleBtn",
      fontStyleDropdown: "fontStyleBtn",
      szDropdown: "szBtn",
      hlDropdown: "hlBtn",
      textColorDropdown: "textColorBtn",
      alignDropdown: "alignBtn",
      lineSpacingDropdown: "lineSpacingBtn",
      insertDropdown: "insertMenuBtn",
      listsDropdown: "listsBtn",
      formatMoreDropdown: "formatMoreBtn",
      tableGridPicker: "tableBtn",
      tagPopover: "tagTriggerBtn",
      ribbonSizeDropdown: "ribbonSizeBtn",
      ribbonOrientDropdown: "ribbonOrientBtn",
      ribbonMarginDropdown: "ribbonMarginBtn",
      ribbonToneDropdown: "ribbonToneBtn",
      ribbonSpreadDropdown: "ribbonSpreadBtn",
      ribbonWatermarkDropdown: "ribbonWatermarkBtn",
      ribbonHeaderDropdown: "ribbonHeaderBtn",
      ribbonFooterDropdown: "ribbonFooterBtn"
    };
    const menuSelector = Object.keys(triggerMap).map((id) => `#${id}.show`).join(",");
    let frame = 0;

    function place(drop) {
      if (!drop || !drop.classList.contains("show") || window.innerWidth <= 640) return;
      const trigger = document.getElementById(triggerMap[drop.id]);
      if (!trigger) return;
      const isRibbonMenu = drop.classList.contains("ribbon-dropdown-panel");
      if (!isRibbonMenu && drop.parentNode !== document.body && !drop.classList.contains("no-body-portal") && drop.id !== "tagPopover") {
        document.body.appendChild(drop);
      }
      const r = trigger.getBoundingClientRect();
      const vv = window.visualViewport;
      const vw = vv?.width || window.innerWidth;
      const vh = vv?.height || window.innerHeight;
      const safe = 8;

      const prevDisplay = drop.style.display;
      const prevVis = drop.style.visibility;
      drop.style.position = "fixed";
      drop.style.visibility = "hidden";
      drop.style.display = "flex";
      const w = Math.max(1, drop.offsetWidth || drop.getBoundingClientRect().width || 190);
      const h = Math.max(1, drop.offsetHeight || drop.getBoundingClientRect().height || 220);

      let left = Math.max(safe, Math.min(r.left, vw - w - safe));
      let top = r.bottom + 6;
      if (top + h > vh - safe) top = Math.max(safe, r.top - h - 6);
      if (top + h > vh - safe) top = Math.max(safe, vh - h - safe);

      drop.style.left = `${Math.round(left)}px`;
      drop.style.top = `${Math.round(top)}px`;
      drop.style.right = "auto";
      drop.style.bottom = "auto";
      drop.style.transform = "none";
      drop.style.display = prevDisplay;
      drop.style.visibility = prevVis;
    }

    function placeOpen() {
      frame = 0;
      document.querySelectorAll(menuSelector).forEach(place);
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(placeOpen);
    }

    const observer = new MutationObserver((mutations) => {
      if (mutations.some((m) => m.type === "attributes" && m.attributeName === "class")) schedule();
    });
    observer.observe(document.documentElement, { subtree: true, attributes: true, attributeFilter: ["class"] });

    document.addEventListener("click", (e) => {
      const ribbonTrigger = e.target.closest?.("#ribbonSizeBtn,#ribbonOrientBtn,#ribbonMarginBtn,#ribbonToneBtn,#ribbonSpreadBtn,#ribbonWatermarkBtn,#ribbonHeaderBtn,#ribbonFooterBtn");
      if (ribbonTrigger) setTimeout(placeOpen, 0);

      const exp = e.target.closest?.("[data-v43-toggle]");
      if (exp) {
        const drop = exp.closest(".lists-dropdown,.format-more-dropdown");
        requestAnimationFrame(() => requestAnimationFrame(() => {
          place(drop);
          const panel = drop?.querySelector(".v43-menu-subpanel.show");
          if (panel && drop.scrollHeight > drop.clientHeight) {
            const p = panel.offsetTop + panel.offsetHeight - drop.clientHeight;
            if (p > drop.scrollTop) drop.scrollTo({ top: Math.max(0, p + 8), behavior: "smooth" });
          }
        }));
      }
    }, true);

    window.addEventListener("resize", schedule, { passive: true });
    window.visualViewport?.addEventListener("resize", schedule, { passive: true });
    window.visualViewport?.addEventListener("scroll", schedule, { passive: true });
    document.getElementById("formatBar")?.addEventListener("scroll", schedule, { passive: true });
    schedule();
  }

  /* ------------------------------------------------------------------------
   * 3. Single-Owner Font Size Controller
   *    (Replaces legacy #fontSizeBtn script, v58.580, v58.590, and single-owner patch)
   * ------------------------------------------------------------------------ */
  function installFontSizeController() {
    if (window.__paperussFontSizeDropdownStable) return;
    window.__paperussFontSizeDropdownStable = true;

    const btn = () => document.getElementById("szBtn");
    const drop = () => document.getElementById("szDropdown");
    const input = () => document.getElementById("fontSizeInput") || document.getElementById("szInput");
    let suppressNextBtnClick = false;

    function close() {
      drop()?.classList.remove("show");
      btn()?.setAttribute("aria-expanded", "false");
    }

    function applySizeValue(raw) {
      const num = parseFloat(String(raw || "").replace(/[^0-9.]/g, ""));
      const clamped = isNaN(num) || num <= 0 ? 11 : Math.min(500, Math.max(1, num));
      const inp = input();
      if (inp) inp.value = String(clamped);

      restoreSelection();
      execCommand("fontSize", `${clamped}pt`);
      refreshToolbar();

      drop()?.querySelectorAll("[data-cmd], .sz-opt, .fontsize-opt").forEach((item) => {
        const val = parseFloat(item.dataset.val || item.textContent || "");
        item.classList.toggle("active", !isNaN(val) && Math.abs(val - clamped) < 0.1);
      });
      close();
      clearBookmark();
    }

    function toggleMenu(triggerBtn) {
      const menu = drop();
      if (!menu) return;
      const wasOpen = menu.classList.contains("show");
      const closedTriggers = { paraStyleDropdown: "paraStyleBtn", fontStyleDropdown: "fontStyleBtn", szDropdown: "szBtn", hlDropdown: "hlBtn", textColorDropdown: "textColorBtn", alignDropdown: "alignBtn", lineSpacingDropdown: "lineSpacingBtn", insertDropdown: "insertMenuBtn", listsDropdown: "listsBtn", textEffectsDropdown: "textEffectsBtn", tableGridPicker: "tableBtn", tagPopover: "tagTriggerBtn" };
      document.querySelectorAll(".text-color-dropdown,.text-effects-dropdown,.hl-dropdown,.sz-dropdown,.font-style-dropdown,.para-style-dropdown,.line-spacing-dropdown,.align-dropdown,.insert-dropdown,.lists-dropdown,.format-more-dropdown,.table-grid-picker,.tag-popover").forEach((m) => {
        if (m !== menu) {
          m.classList.remove("show");
          const trigger = closedTriggers[m.id] ? document.getElementById(closedTriggers[m.id]) : null;
          if (trigger) trigger.setAttribute("aria-expanded", "false");
        }
      });
      if (wasOpen) {
        close();
        return;
      }
      if (menu.parentNode !== document.body) document.body.appendChild(menu);
      menu.style.position = "fixed";
      menu.style.zIndex = "2147483647";
      menu.classList.add("show");
      const rect = triggerBtn.getBoundingClientRect();
      const width = Math.max(76, Math.min(160, menu.offsetWidth || 100));
      const height = menu.offsetHeight || 220;
      const left = Math.max(8, Math.min(window.innerWidth - width - 8, rect.left));
      const below = rect.bottom + 4;
      const top = below + height <= window.innerHeight - 8 ? below : Math.max(8, rect.top - height - 4);
      menu.style.left = `${Math.round(left)}px`;
      menu.style.top = `${Math.round(top)}px`;
      triggerBtn.setAttribute("aria-expanded", "true");
    }

    document.addEventListener("pointerdown", (e) => {
      const szBtnEl = e.target.closest?.("#szBtn");
      const optEl = e.target.closest?.("#szDropdown [data-cmd], #szDropdown .sz-opt");
      const inpEl = e.target.closest?.("#fontSizeInput, #szInput");

      if (szBtnEl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        bookmarkSelection();
        suppressNextBtnClick = true;
        setTimeout(() => { suppressNextBtnClick = false; }, 500);
        toggleMenu(szBtnEl);
      } else if (optEl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        optEl.dataset.fontSizeApplied = "1";
        setTimeout(() => { delete optEl.dataset.fontSizeApplied; }, 500);
        applySizeValue(optEl.dataset.val || optEl.textContent?.trim() || "11pt");
      } else if (e.target.closest?.("#szDropdown")) {
        e.preventDefault();
        e.stopImmediatePropagation();
      } else if (inpEl) {
        bookmarkSelection();
      }
    }, true);

    document.addEventListener("focusin", (e) => {
      const inpEl = e.target.closest?.("#fontSizeInput, #szInput");
      if (!inpEl) return;
      if (!localSavedRange) bookmarkSelection();
      try { inpEl.select(); } catch (_) {}
    }, true);

    document.addEventListener("change", (e) => {
      const inpEl = e.target.closest?.("#fontSizeInput, #szInput");
      if (inpEl) applySizeValue(inpEl.value);
    }, true);

    document.addEventListener("click", (e) => {
      const szBtnEl = e.target.closest?.("#szBtn");
      const optEl = e.target.closest?.("#szDropdown [data-cmd], #szDropdown .sz-opt");

      if (szBtnEl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (suppressNextBtnClick) {
          suppressNextBtnClick = false;
          return;
        }
        if (!localSavedRange) bookmarkSelection();
        toggleMenu(szBtnEl);
        return;
      }
      if (optEl) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (optEl.dataset.fontSizeApplied === "1") {
          delete optEl.dataset.fontSizeApplied;
          return;
        }
        applySizeValue(optEl.dataset.val || optEl.textContent?.trim() || "11pt");
        return;
      }

      // Legacy #fontSizeBtn compatibility if rendered in an older toolbar fragment
      const legBtn = e.target.closest?.("#fontSizeBtn");
      const legDrop = document.getElementById("fontSizeDropdown");
      if (legBtn && legDrop) {
        e.preventDefault();
        e.stopPropagation();
        bridges().closeAllFormatPopovers?.();
        legDrop.classList.toggle("show");
        return;
      }
      const legOpt = e.target.closest?.("#fontSizeDropdown .fontsize-opt");
      if (legOpt) {
        e.preventDefault();
        e.stopPropagation();
        applySizeValue(legOpt.dataset.fontsize || legOpt.textContent?.trim() || "11pt");
        legDrop?.classList.remove("show");
        return;
      }
      if (legDrop && !e.target.closest?.("#fontSizePicker")) legDrop.classList.remove("show");

      const menu = drop();
      if (menu?.classList.contains("show") && !menu.contains(e.target)) close();
    }, true);

    document.addEventListener("keydown", (e) => {
      const inpEl = e.target.closest?.("#fontSizeInput, #szInput");
      if (inpEl) {
        if (e.key === "Enter") {
          e.preventDefault();
          applySizeValue(inpEl.value);
          getActiveRoot()?.focus?.();
        } else if (e.key === "Escape") {
          e.preventDefault();
          clearBookmark();
          refreshToolbar();
          getActiveRoot()?.focus?.();
        } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
          e.preventDefault();
          const cur = parseFloat(inpEl.value) || 11;
          const step = (e.shiftKey ? 2 : 1) * (e.key === "ArrowUp" ? 1 : -1);
          const next = Math.max(1, Math.min(500, Math.round((cur + step) * 10) / 10));
          inpEl.value = String(next);
          applySizeValue(next);
          try { inpEl.select(); } catch (_) {}
        }
        return;
      }
      if (e.key === "Escape" && drop()?.classList.contains("show")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        close();
      }
    }, true);

    document.addEventListener("selectionchange", syncFontSizeInputFromCaret, true);
  }

  /* ------------------------------------------------------------------------
   * 4. Canonical Universal Table Column Resize Controller
   *    (Replaces #paperuss-universal-table-column-resize, wired to Surface Bridges)
   * ------------------------------------------------------------------------ */
  function installTableColumnResizeController() {
    if (window.__paperussUniversalTableColumnResize) return;
    window.__paperussUniversalTableColumnResize = true;
    let session = null;

    function surfaceFor(table) {
      return table?.closest?.(".note-editor, .page-content-slot, .canopy-web-stage #noteBody, #foliageWorkspace") || null;
    }

    function positionsFor(table) {
      const fn = bridges().tableCellLayout || window.tableCellLayout;
      if (typeof fn === "function") return fn(table);
      const map = new Map();
      Array.from(table.rows || []).forEach((row, r) => Array.from(row.cells).forEach((cell, c) => {
        map.set(cell, { rowStart: r, rowEnd: r, colStart: c, colEnd: c });
      }));
      return map;
    }

    function columnCount(positions) {
      let count = 0;
      positions.forEach((p) => { count = Math.max(count, p.colEnd + 1); });
      return count;
    }

    function columnsFor(table, positions, count) {
      const widths = Array(count).fill(0);
      positions.forEach((p, cell) => {
        if (p.colEnd !== p.colStart) return;
        widths[p.colStart] = Math.max(widths[p.colStart], cell.getBoundingClientRect().width);
      });
      const fallback = Math.max(48, table.getBoundingClientRect().width / Math.max(1, count));
      return widths.map((w) => w || fallback);
    }

    function setColumnWidths(table, widths, positions) {
      const total = widths.reduce((a, b) => a + b, 0);
      table.style.tableLayout = "fixed";
      table.style.width = "100%";
      let group = table.querySelector(":scope > colgroup");
      if (!group) {
        group = document.createElement("colgroup");
        table.insertBefore(group, table.firstChild);
      }
      while (group.children.length < widths.length) group.appendChild(document.createElement("col"));
      while (group.children.length > widths.length) group.lastElementChild.remove();
      widths.forEach((w, i) => {
        const pct = Math.max(0.1, Math.min(99.8, w / Math.max(1, total) * 100));
        group.children[i].style.width = `${pct}%`;
        group.children[i].setAttribute("data-column-width", String(Math.round(w)));
      });
      positions.forEach((p, cell) => {
        if (p.colStart === p.colEnd && widths[p.colStart]) {
          cell.style.width = `${Math.round(widths[p.colStart])}px`;
        }
      });
      table.setAttribute("data-column-widths", widths.map((w) => Math.round(w)).join(","));
      table.dispatchEvent(new Event("input", { bubbles: true }));
    }

    function commitTable(table) {
      const root = surfaceFor(table);
      commitEdit({ targetRoot: root, inputType: "formatJustifyNone", recompose: false, preserveSelection: true });
      const notifyFn = bridges().notifyTableChange || window.notifyTableChange;
      if (typeof notifyFn === "function") notifyFn(table, "Column resized");
    }

    function start(e, cell) {
      const table = cell.closest("table");
      if (!table || !surfaceFor(table) || e.button !== 0) return false;
      const rect = cell.getBoundingClientRect();
      if (e.clientX < rect.right - 9 || e.clientX > rect.right + 6) return false;
      const positions = positionsFor(table);
      const pos = positions.get(cell);
      if (!pos) return false;
      const count = columnCount(positions);
      if (count < 2 || pos.colEnd >= count - 1) return false;
      const widths = columnsFor(table, positions, count);
      session = { table, positions, column: pos.colEnd, next: pos.colEnd + 1, widths, startX: e.clientX, pointerId: e.pointerId };
      e.preventDefault();
      e.stopPropagation();
      document.body.classList.add("paperuss-table-column-resizing");
      try { cell.setPointerCapture(e.pointerId); } catch (_) {}
      return true;
    }

    document.addEventListener("pointerdown", (e) => {
      if (session || e.target.closest?.("button,input,textarea,select")) return;
      const cell = e.target.closest?.("td,th");
      if (cell) start(e, cell);
    }, true);

    document.addEventListener("pointermove", (e) => {
      const s = session;
      if (!s || s.pointerId !== e.pointerId) return;
      e.preventDefault();
      const delta = e.clientX - s.startX;
      const min = 44;
      const widths = s.widths.slice();
      const nextWidth = widths[s.next] - delta;
      if (widths[s.column] + delta < min || nextWidth < min) return;
      widths[s.column] += delta;
      widths[s.next] = nextWidth;
      s.startX = e.clientX;
      s.widths = widths;
      setColumnWidths(s.table, widths, s.positions);
    }, true);

    function finish(e) {
      const s = session;
      if (!s || (e?.pointerId != null && s.pointerId !== e.pointerId)) return;
      session = null;
      document.body.classList.remove("paperuss-table-column-resizing");
      if (s.table?.isConnected) commitTable(s.table);
    }

    document.addEventListener("pointerup", finish, true);
    document.addEventListener("pointercancel", finish, true);
  }

  /* ------------------------------------------------------------------------
   * 5. Cross-Page Print Selection & Canopy Ctrl+A Controller (v60.9.0)
   *    Enables dragging across multiple .page-content-slot containers with
   *    CSS Custom Highlight API visuals, auto-scroll, clipboard, typing,
   *    toolbar formatting, ButterflAI inline consolidation, and Canopy Ctrl+A.
   * ------------------------------------------------------------------------ */
  function orderCrossSlotIndices(anchorSlotIndex, anchorScore, focusSlotIndex, focusScore) {
    if (anchorSlotIndex < focusSlotIndex) {
      return { startSlotIndex: anchorSlotIndex, startScore: anchorScore, endSlotIndex: focusSlotIndex, endScore: focusScore, reversed: false };
    }
    if (anchorSlotIndex > focusSlotIndex) {
      return { startSlotIndex: focusSlotIndex, startScore: focusScore, endSlotIndex: anchorSlotIndex, endScore: anchorScore, reversed: true };
    }
    if (anchorScore <= focusScore) {
      return { startSlotIndex: anchorSlotIndex, startScore: anchorScore, endSlotIndex: focusSlotIndex, endScore: focusScore, reversed: false };
    }
    return { startSlotIndex: focusSlotIndex, startScore: focusScore, endSlotIndex: anchorSlotIndex, endScore: anchorScore, reversed: true };
  }

  function pickSlotForPointByRects(slotRects, clientX, clientY, anchorSlotIndex = 0) {
    if (!Array.isArray(slotRects) || !slotRects.length) return null;
    for (let i = 0; i < slotRects.length; i++) {
      const s = slotRects[i];
      const sr = s.slotRect;
      const cr = s.cardRect || sr;
      if (clientY >= sr.top && clientY <= sr.bottom && clientX >= cr.left && clientX <= cr.right) {
        const insideX = clientX >= sr.left && clientX <= sr.right;
        return {
          slotIndex: s.slotIndex,
          edge: insideX ? "inside" : "clampX",
          clampedX: Math.max(sr.left + 2, Math.min(sr.right - 2, clientX))
        };
      }
    }
    for (let i = 0; i < slotRects.length; i++) {
      const s = slotRects[i];
      const sr = s.slotRect;
      const cr = s.cardRect || sr;
      if (clientX >= cr.left && clientX <= cr.right && clientY >= cr.top && clientY <= cr.bottom) {
        if (clientY < sr.top) {
          if (anchorSlotIndex < s.slotIndex && i > 0) {
            return { slotIndex: slotRects[i - 1].slotIndex, edge: "end" };
          }
          return { slotIndex: s.slotIndex, edge: "start" };
        }
        return { slotIndex: s.slotIndex, edge: "end" };
      }
    }
    const rowCards = slotRects.filter((s) => {
      const cr = s.cardRect || s.slotRect;
      return clientY >= cr.top && clientY <= cr.bottom;
    });
    if (rowCards.length) {
      rowCards.sort((a, b) => (a.cardRect || a.slotRect).left - (b.cardRect || b.slotRect).left);
      for (let i = 0; i < rowCards.length - 1; i++) {
        const leftC = rowCards[i];
        const rightC = rowCards[i + 1];
        const lr = leftC.cardRect || leftC.slotRect;
        const rr = rightC.cardRect || rightC.slotRect;
        if (clientX > lr.right && clientX < rr.left) {
          if (anchorSlotIndex <= leftC.slotIndex) return { slotIndex: leftC.slotIndex, edge: "end" };
          return { slotIndex: rightC.slotIndex, edge: "start" };
        }
      }
      let best = rowCards[0];
      let bestDist = Infinity;
      for (const s of rowCards) {
        const cr = s.cardRect || s.slotRect;
        const dx = clientX < cr.left ? cr.left - clientX : (clientX > cr.right ? clientX - cr.right : 0);
        if (dx < bestDist) {
          bestDist = dx;
          best = s;
        }
      }
      const sr = best.slotRect;
      if (clientY < sr.top) return { slotIndex: best.slotIndex, edge: "start" };
      if (clientY > sr.bottom) return { slotIndex: best.slotIndex, edge: "end" };
      return {
        slotIndex: best.slotIndex,
        edge: "clampX",
        clampedX: Math.max(sr.left + 2, Math.min(sr.right - 2, clientX))
      };
    }
    if (clientY <= (slotRects[0].cardRect || slotRects[0].slotRect).top) {
      return { slotIndex: slotRects[0].slotIndex, edge: "start" };
    }
    const last = slotRects[slotRects.length - 1];
    if (clientY >= (last.cardRect || last.slotRect).bottom) {
      return { slotIndex: last.slotIndex, edge: "end" };
    }
    let lastAboveIdx = -1;
    for (let i = 0; i < slotRects.length; i++) {
      const cr = slotRects[i].cardRect || slotRects[i].slotRect;
      if (cr.bottom <= clientY) lastAboveIdx = i;
    }
    if (lastAboveIdx >= 0) {
      const aboveSlot = slotRects[lastAboveIdx];
      if (aboveSlot.slotIndex >= anchorSlotIndex) {
        return { slotIndex: aboveSlot.slotIndex, edge: "end" };
      }
      const nextSlot = slotRects[Math.min(slotRects.length - 1, lastAboveIdx + 1)];
      return { slotIndex: nextSlot.slotIndex, edge: "start" };
    }
    return { slotIndex: slotRects[0].slotIndex, edge: "start" };
  }

  function installPrintMultiSlotSelectionController() {
    if (multiSlotControllerApi) return multiSlotControllerApi;

    const HIGHLIGHT_NAME = "paperuss-doc-selection";
    const UI_CHROME_SELECTOR = "#paperussFloatingAiBar, #paperussAiDrawer, #modalRoot, #formatBar, #printFormatRibbon, #noteTitle, #searchInput, input, textarea, select, [role=\"dialog\"], .toolbar, .format-bar, .sz-dropdown, .text-color-dropdown, .hl-dropdown, .font-style-dropdown, .para-style-dropdown, .line-spacing-dropdown, .align-dropdown, .insert-dropdown, .lists-dropdown, .format-more-dropdown, .table-grid-picker, .tag-popover, .ribbon-dropdown-panel";
    const NON_DOC_EDIT_GUARD = "#paperussFloatingAiBar, #paperussAiDrawer, #modalRoot, #noteTitle, #searchInput, input, textarea, select, [role=\"dialog\"], .page-furniture-section, [data-foliage], #foliageStage, #calculeafModal";

    let state = {
      active: false,
      anchor: null,
      focus: null,
      start: null,
      end: null,
      ranges: []
    };
    let drag = null;
    let rafScrollId = 0;

    function escHtml(str) {
      return String(str || "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;" }[ch]));
    }

    function getPrintSlots() {
      return Array.from(document.querySelectorAll("#pagesContainer .page-content-slot")).filter((s) => s && s.isConnected);
    }

    function isEditingFurniture() {
      return !!document.querySelector(".page-furniture-section.pf-editing");
    }

    function dispatchSelectionChanged() {
      try {
        document.dispatchEvent(new CustomEvent("paperuss:selectionchange"));
      } catch (_) {}
    }

    function stopAutoScroll() {
      if (rafScrollId) {
        cancelAnimationFrame(rafScrollId);
        rafScrollId = 0;
      }
    }

    function nodeOffsetLength(node) {
      if (!node) return 0;
      return node.nodeType === 3 ? (node.nodeValue || "").length : node.childNodes.length;
    }

    function clampPoint(node, offset) {
      const len = nodeOffsetLength(node);
      return { node, offset: Math.max(0, Math.min(len, offset || 0)) };
    }

    function compareDomPoints(aNode, aOffset, bNode, bOffset) {
      if (aNode === bNode) return Math.sign(aOffset - bOffset);
      try {
        const rA = document.createRange();
        rA.setStart(aNode, Math.min(nodeOffsetLength(aNode), Math.max(0, aOffset || 0)));
        rA.collapse(true);
        const rB = document.createRange();
        rB.setStart(bNode, Math.min(nodeOffsetLength(bNode), Math.max(0, bOffset || 0)));
        rB.collapse(true);
        return rA.compareBoundaryPoints(Range.START_TO_START, rB);
      } catch (_) {
        return 0;
      }
    }

    function caretFromPointInSlots(slots, clientX, clientY) {
      let node = null;
      let offset = 0;
      try {
        if (document.caretPositionFromPoint) {
          const p = document.caretPositionFromPoint(clientX, clientY);
          node = p?.offsetNode || null;
          offset = p?.offset || 0;
        } else if (document.caretRangeFromPoint) {
          const r = document.caretRangeFromPoint(clientX, clientY);
          node = r?.startContainer || null;
          offset = r?.startOffset || 0;
        }
      } catch (_) {}
      if (!node) return null;
      const el = node.nodeType === 1 ? node : node.parentElement;
      if (!el || el.closest?.(".page-furniture-section")) return null;
      const hitSlot = el.closest?.("#pagesContainer .page-content-slot");
      if (!hitSlot) return null;
      const slotIndex = slots.indexOf(hitSlot);
      if (slotIndex < 0) return null;
      const clamped = clampPoint(node, offset);
      return { slot: hitSlot, slotIndex, node: clamped.node, offset: clamped.offset };
    }

    function nearestPointInSlotAtY(slot, slotIndex, clientX, clientY) {
      const sr = slot.getBoundingClientRect();
      const cx = Math.max(sr.left + 2, Math.min(sr.right - 2, clientX));
      const direct = caretFromPointInSlots([slot], cx, clientY);
      if (direct && (direct.node !== slot || slot.childNodes.length === 0)) {
        return { ...direct, slotIndex };
      }
      const walker = document.createTreeWalker(slot, NodeFilter.SHOW_TEXT);
      let bestNode = null;
      let bestDist = Infinity;
      let bestRect = null;
      let n;
      while ((n = walker.nextNode())) {
        if (!(n.nodeValue || "").trim() && !(n.nodeValue || "").length) continue;
        const r = document.createRange();
        r.selectNodeContents(n);
        const rect = r.getBoundingClientRect();
        if (!rect || (rect.width === 0 && rect.height === 0)) continue;
        const dy = clientY < rect.top ? rect.top - clientY : (clientY > rect.bottom ? clientY - rect.bottom : 0);
        const dx = clientX < rect.left ? rect.left - clientX : (clientX > rect.right ? clientX - rect.right : 0);
        const dist = dy * 4 + dx * 0.1;
        if (dist < bestDist) {
          bestDist = dist;
          bestNode = n;
          bestRect = rect;
        }
      }
      if (bestNode && bestRect) {
        const len = (bestNode.nodeValue || "").length;
        const atEnd = clientX >= (bestRect.left + bestRect.right) * 0.5 || clientY > bestRect.bottom;
        return { slot, slotIndex, node: bestNode, offset: atEnd ? len : 0 };
      }
      return {
        slot,
        slotIndex,
        node: slot,
        offset: clientY <= (sr.top + sr.bottom) * 0.5 ? 0 : slot.childNodes.length
      };
    }

    function caretPointFromClient(clientX, clientY, anchorSlotIndex = 0) {
      const slots = getPrintSlots();
      if (!slots.length) return null;
      const direct = caretFromPointInSlots(slots, clientX, clientY);
      if (direct && (direct.node !== direct.slot || direct.slot.childNodes.length === 0)) {
        return direct;
      }
      const slotRects = slots.map((slot, slotIndex) => ({
        slotIndex,
        slot,
        cardRect: (slot.closest(".print-page-card") || slot).getBoundingClientRect(),
        slotRect: slot.getBoundingClientRect()
      }));
      const pick = pickSlotForPointByRects(slotRects, clientX, clientY, anchorSlotIndex);
      if (!pick) return null;
      const targetSlot = slots[pick.slotIndex];
      if (!targetSlot) return null;
      if (pick.edge === "start") {
        return { slot: targetSlot, slotIndex: pick.slotIndex, node: targetSlot, offset: 0 };
      }
      if (pick.edge === "end") {
        return { slot: targetSlot, slotIndex: pick.slotIndex, node: targetSlot, offset: targetSlot.childNodes.length };
      }
      return nearestPointInSlotAtY(targetSlot, pick.slotIndex, pick.clampedX ?? clientX, clientY);
    }

    function buildRangesBetweenPoints(slots, anchorPt, focusPt) {
      if (!slots.length || !anchorPt || !focusPt) return { startPt: null, endPt: null, reversed: false, ranges: [] };
      const anchorScore = anchorPt.slotIndex;
      const focusScore = focusPt.slotIndex;
      let reversed = false;
      if (anchorScore !== focusScore) {
        reversed = anchorScore > focusScore;
      } else {
        reversed = compareDomPoints(anchorPt.node, anchorPt.offset, focusPt.node, focusPt.offset) > 0;
      }
      const startPt = reversed ? focusPt : anchorPt;
      const endPt = reversed ? anchorPt : focusPt;
      const ranges = [];
      if (startPt.slotIndex === endPt.slotIndex) {
        const r = document.createRange();
        r.setStart(startPt.node, startPt.offset);
        r.setEnd(endPt.node, endPt.offset);
        if (!r.collapsed) ranges.push(r);
        return { startPt, endPt, reversed, ranges };
      }
      for (let i = startPt.slotIndex; i <= endPt.slotIndex; i++) {
        const slot = slots[i];
        if (!slot) continue;
        const r = document.createRange();
        if (i === startPt.slotIndex) {
          r.setStart(startPt.node, startPt.offset);
          r.setEnd(slot, slot.childNodes.length);
        } else if (i === endPt.slotIndex) {
          r.setStart(slot, 0);
          r.setEnd(endPt.node, endPt.offset);
        } else {
          r.selectNodeContents(slot);
        }
        if (!r.collapsed || (slot.textContent || "").length > 0) ranges.push(r);
      }
      return { startPt, endPt, reversed, ranges };
    }

    function paintHighlightRanges(ranges) {
      const valid = (ranges || []).filter((r) => r && !r.collapsed);
      try {
        if (typeof CSS !== "undefined" && CSS.highlights && typeof Highlight === "function") {
          if (valid.length) {
            CSS.highlights.set(HIGHLIGHT_NAME, new Highlight(...valid));
          } else {
            CSS.highlights.delete(HIGHLIGHT_NAME);
          }
        }
      } catch (_) {}
      const touched = new Set(valid.map((r) => {
        const el = r.startContainer?.nodeType === 1 ? r.startContainer : r.startContainer?.parentElement;
        return el?.closest?.(".page-content-slot");
      }).filter(Boolean));
      const useFallbackClass = !(typeof CSS !== "undefined" && CSS.highlights && typeof Highlight === "function");
      document.querySelectorAll("#pagesContainer .page-content-slot.paperuss-slot-custom-selected").forEach((s) => {
        if (!useFallbackClass || !touched.has(s)) s.classList.remove("paperuss-slot-custom-selected");
      });
      if (useFallbackClass) {
        touched.forEach((s) => s.classList.add("paperuss-slot-custom-selected"));
      }
    }

    function clearCustomSelection({ skipPrintState = false, preserveAllBody = false } = {}) {
      stopAutoScroll();
      drag = null;
      state = { active: false, anchor: null, focus: null, start: null, end: null, ranges: [] };
      document.body.classList.remove("paperuss-multi-slot-selecting");
      try {
        if (typeof CSS !== "undefined" && CSS.highlights) {
          CSS.highlights.delete(HIGHLIGHT_NAME);
        }
      } catch (_) {}
      document.querySelectorAll("#pagesContainer .page-content-slot.paperuss-slot-custom-selected").forEach((s) => {
        s.classList.remove("paperuss-slot-custom-selected");
      });
      if (!skipPrintState && !preserveAllBody) {
        bridges().clearPrintDocumentSelection?.(false);
      }
    }

    function paintAllPrintSlots() {
      if (getLayoutMode() !== "print") return false;
      const slots = getPrintSlots();
      const ranges = [];
      for (const slot of slots) {
        if (!slot.childNodes.length && !(slot.textContent || "").length) continue;
        const r = document.createRange();
        r.selectNodeContents(slot);
        if (!r.collapsed) ranges.push(r);
      }
      state = { active: false, anchor: null, focus: null, start: null, end: null, ranges: [] };
      paintHighlightRanges(ranges);
      setTimeout(dispatchSelectionChanged, 0);
      return ranges.length > 0;
    }

    function hasMultiSlotSelection() {
      return !!(getLayoutMode() === "print" && state.active && Array.isArray(state.ranges) && state.ranges.some((r) => r && r.startContainer?.isConnected && !r.collapsed));
    }

    function hasMultiSlotOrAllSelection() {
      if (getLayoutMode() !== "print") return false;
      return hasMultiSlotSelection() || !!bridges().isPrintDocumentBodySelected?.();
    }

    function serializeRanges(ranges) {
      const textParts = [];
      const htmlParts = [];
      for (const r of ranges) {
        if (!r || r.collapsed) continue;
        const t = r.toString();
        if (t) textParts.push(t);
        const box = document.createElement("div");
        box.appendChild(r.cloneContents());
        if (box.innerHTML) htmlParts.push(box.innerHTML);
      }
      return {
        text: textParts.join("\n").replace(/\n{3,}/g, "\n\n").trim(),
        rawText: textParts.join("\n"),
        html: htmlParts.join("")
      };
    }

    function pickVisibleSelectionRect(ranges) {
      const vh = window.innerHeight || document.documentElement.clientHeight || 800;
      const vw = window.innerWidth || document.documentElement.clientWidth || 1200;
      let firstNonEmpty = null;
      for (const r of ranges) {
        if (!r || r.collapsed) continue;
        const rect = r.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) continue;
        if (!firstNonEmpty) firstNonEmpty = rect;
        if (rect.bottom > 40 && rect.top < vh - 40 && rect.right > 0 && rect.left < vw) {
          return rect;
        }
      }
      if (firstNonEmpty) {
        return {
          left: firstNonEmpty.left,
          right: firstNonEmpty.right,
          width: firstNonEmpty.width,
          top: Math.max(96, Math.min(vh - 120, firstNonEmpty.top)),
          bottom: Math.max(120, Math.min(vh - 80, firstNonEmpty.bottom)),
          height: Math.min(48, firstNonEmpty.height)
        };
      }
      return null;
    }

    function getMultiSlotSelection() {
      if (getLayoutMode() !== "print") return null;
      let ranges = [];
      let isMultiSlot = false;
      let isAllBody = false;
      if (hasMultiSlotSelection()) {
        ranges = state.ranges.filter((r) => r && r.startContainer?.isConnected && !r.collapsed);
        isMultiSlot = true;
      } else if (bridges().isPrintDocumentBodySelected?.()) {
        const slots = getPrintSlots();
        ranges = slots.map((slot) => {
          const r = document.createRange();
          r.selectNodeContents(slot);
          return r;
        }).filter((r) => !r.collapsed);
        isAllBody = true;
      }
      if (!ranges.length) return null;
      const { text, html } = serializeRanges(ranges);
      if (!text) return null;
      const r0 = ranges[0];
      const anchorEl = r0.startContainer?.nodeType === 1 ? r0.startContainer : r0.startContainer?.parentElement;
      const slot0 = anchorEl?.closest?.(".page-content-slot") || getPrintSlots()[0] || null;
      return {
        range: r0.cloneRange(),
        ranges: ranges.map((r) => r.cloneRange()),
        rect: pickVisibleSelectionRect(ranges),
        text,
        html,
        root: slot0,
        isMultiSlot,
        isAllBody
      };
    }

    function collectSlotTextSegments(slots) {
      const segments = [];
      let total = 0;
      for (let slotIndex = 0; slotIndex < slots.length; slotIndex++) {
        const slot = slots[slotIndex];
        const walker = document.createTreeWalker(slot, NodeFilter.SHOW_TEXT);
        let node;
        while ((node = walker.nextNode())) {
          const len = (node.nodeValue || "").length;
          segments.push({ slotIndex, slot, node, start: total, end: total + len, len });
          total += len;
        }
      }
      return { segments, total };
    }

    function pointToGlobalOffset(slots, point) {
      if (!point || !slots.length) return 0;
      const { segments, total } = collectSlotTextSegments(slots);
      let count = 0;
      for (const seg of segments) {
        if (seg.slotIndex < point.slotIndex) {
          count = seg.end;
          continue;
        }
        if (seg.slotIndex > point.slotIndex) break;
        if (seg.node === point.node) {
          return seg.start + Math.min(seg.len, Math.max(0, point.offset || 0));
        }
        try {
          if (compareDomPoints(seg.node, 0, point.node, point.offset) >= 0) {
            return seg.start;
          }
          if (compareDomPoints(seg.node, seg.len, point.node, point.offset) <= 0) {
            count = seg.end;
            continue;
          }
        } catch (_) {}
      }
      for (let i = segments.length - 1; i >= 0; i--) {
        if (segments[i].slotIndex === point.slotIndex) {
          return point.offset === 0 && point.node === slots[point.slotIndex]
            ? segments.find((s) => s.slotIndex === point.slotIndex)?.start || 0
            : segments[i].end;
        }
      }
      return Math.min(total, count);
    }

    function globalOffsetToPoint(slots, offset) {
      if (!slots.length) return null;
      const { segments, total } = collectSlotTextSegments(slots);
      if (!segments.length) {
        return { slot: slots[0], slotIndex: 0, node: slots[0], offset: 0 };
      }
      const target = Math.max(0, Math.min(total, offset || 0));
      for (const seg of segments) {
        if (target <= seg.end) {
          return {
            slot: seg.slot,
            slotIndex: seg.slotIndex,
            node: seg.node,
            offset: Math.max(0, Math.min(seg.len, target - seg.start))
          };
        }
      }
      const last = segments[segments.length - 1];
      return { slot: last.slot, slotIndex: last.slotIndex, node: last.node, offset: last.len };
    }

    function restoreMultiSlotByGlobalOffsets(startGlobal, endGlobal) {
      const slots = getPrintSlots();
      const sPt = globalOffsetToPoint(slots, startGlobal);
      const ePt = globalOffsetToPoint(slots, endGlobal);
      if (!sPt || !ePt) return false;
      const built = buildRangesBetweenPoints(slots, sPt, ePt);
      if (!built.ranges.length) return false;
      state = {
        active: built.ranges.length > 1 || sPt.slotIndex !== ePt.slotIndex,
        anchor: sPt,
        focus: ePt,
        start: built.startPt,
        end: built.endPt,
        ranges: built.ranges
      };
      if (state.active) {
        try { window.getSelection()?.removeAllRanges?.(); } catch (_) {}
        paintHighlightRanges(state.ranges);
      } else {
        clearCustomSelection({ skipPrintState: false });
        try {
          const sel = window.getSelection();
          if (sel) {
            sel.removeAllRanges();
            sel.addRange(built.ranges[0]);
            sPt.slot.focus({ preventScroll: true });
          }
        } catch (_) {}
      }
      dispatchSelectionChanged();
      return true;
    }

    function sanitizeClipboardHtml(rawHtml) {
      const tpl = document.createElement("template");
      tpl.innerHTML = String(rawHtml || "");
      tpl.content.querySelectorAll("script,style,meta,link,iframe,object,embed,noscript,.paperuss-ai-cursor,[data-paperuss-ai-artifact]").forEach((el) => el.remove());
      tpl.content.querySelectorAll("*").forEach((el) => {
        for (const attr of Array.from(el.attributes)) {
          const name = attr.name.toLowerCase();
          if (name.startsWith("on")) {
            el.removeAttribute(attr.name);
          } else if ((name === "href" || name === "src") && /^\s*javascript:/i.test(attr.value)) {
            el.removeAttribute(attr.name);
          }
        }
      });
      return tpl.innerHTML;
    }

    function clipboardToInsertHtml(cd) {
      if (!cd) return "";
      const html = cd.getData("text/html");
      const plain = cd.getData("text/plain") || "";
      if (html && html.trim()) {
        const normRich = typeof polish().normalizeRichPaste === "function"
          ? polish().normalizeRichPaste(html, plain)
          : sanitizeClipboardHtml(html);
        const cleaned = String(normRich || "").trim();
        if (cleaned) return cleaned;
      }
      if (!plain) return "";
      if (typeof polish().normalizePlainPaste === "function") {
        return polish().normalizePlainPaste(plain);
      }
      const lines = plain.replace(/\r\n?/g, "\n").split("\n");
      if (lines.length === 1) return escHtml(lines[0]);
      return lines.map((l) => `<p>${l ? escHtml(l) : "<br>"}</p>`).join("");
    }

    function replaceMultiSlotSelectionWithHtml(html, { focusAfter = true } = {}) {
      if (!hasMultiSlotSelection()) return false;
      const slots = getPrintSlots();
      const ranges = state.ranges.filter((r) => r && r.startContainer?.isConnected);
      if (!ranges.length || !slots.length) return false;

      const startPt = state.start || caretFromRangeEndpoint(slots, ranges[0], true);
      const caretGlobal = startPt ? pointToGlobalOffset(slots, startPt) : 0;

      const tmp = document.createElement("div");
      tmp.innerHTML = String(html || "");
      const insertedTextLen = (tmp.textContent || "").length;

      bridges().snapshotHistory?.(null, true);

      let insertRange = null;
      try {
        insertRange = ranges[0].cloneRange();
        for (const r of ranges) {
          r.deleteContents();
        }
        insertRange.collapse(true);
        if (tmp.childNodes.length) {
          const frag = document.createDocumentFragment();
          while (tmp.firstChild) frag.appendChild(tmp.firstChild);
          insertRange.insertNode(frag);
        }
      } catch (_) {}

      const slot0 = slots[startPt?.slotIndex ?? 0] || slots[0];
      if (slot0 && !slot0.textContent.trim() && !slot0.querySelector("img,table,hr,br")) {
        slot0.innerHTML = "<p><br></p>";
      }

      clearCustomSelection({ skipPrintState: false });
      bridges().syncFromPageSlots?.({ recompose: true, preserveSelection: false });
      bridges().snapshotHistory?.(null, true);

      if (focusAfter) {
        const freshSlots = getPrintSlots();
        const caretPt = globalOffsetToPoint(freshSlots, caretGlobal + insertedTextLen);
        if (caretPt) {
          try {
            const sel = window.getSelection();
            const r = document.createRange();
            r.setStart(caretPt.node, caretPt.offset);
            r.collapse(true);
            sel?.removeAllRanges();
            sel?.addRange(r);
            caretPt.slot.focus({ preventScroll: true });
          } catch (_) {}
        }
      }
      refreshToolbar();
      dispatchSelectionChanged();
      return true;
    }

    function caretFromRangeEndpoint(slots, range, atStart) {
      if (!range) return null;
      const node = atStart ? range.startContainer : range.endContainer;
      const offset = atStart ? range.startOffset : range.endOffset;
      const el = node?.nodeType === 1 ? node : node?.parentElement;
      const slot = el?.closest?.(".page-content-slot");
      const slotIndex = slots.indexOf(slot);
      if (slotIndex < 0) return null;
      return { slot, slotIndex, node, offset };
    }

    function applyInlineCssStyleToRange(range, styleProp, styleVal) {
      if (!range || range.collapsed) return;
      const el = range.commonAncestorContainer?.nodeType === 1 ? range.commonAncestorContainer : range.commonAncestorContainer?.parentElement;
      const slot = el?.closest?.(".page-content-slot");
      if (!slot) return;
      if (styleProp === "fontSize" || styleProp === "fontFamily") {
        const marker = styleProp === "fontSize" ? "7" : "__PAPERUSS_MULTI_FONT__";
        const execCmd = styleProp === "fontSize" ? "fontSize" : "fontName";
        try {
          const sel = window.getSelection();
          sel?.removeAllRanges();
          sel?.addRange(range);
          document.execCommand("styleWithCSS", false, false);
          document.execCommand(execCmd, false, marker);
        } catch (_) {}
        const selector = styleProp === "fontSize" ? 'font[size="7"]' : 'font[face="__PAPERUSS_MULTI_FONT__"]';
        slot.querySelectorAll(selector).forEach((fontEl) => {
          const span = document.createElement("span");
          span.style[styleProp] = styleVal;
          while (fontEl.firstChild) span.appendChild(fontEl.firstChild);
          fontEl.replaceWith(span);
        });
        return;
      }
      const sel = window.getSelection();
      sel?.removeAllRanges();
      sel?.addRange(range);
      try {
        document.execCommand("styleWithCSS", false, true);
        document.execCommand(styleProp, false, styleVal ?? null);
      } catch (_) {}
    }

    function applyBlockStylesToRange(slot, range, cmd, val) {
      const blocks = Array.from(slot.children).filter((ch) => {
        try {
          return range.intersectsNode(ch);
        } catch (_) {
          return false;
        }
      });
      const list = blocks.length ? blocks : [slot.firstElementChild].filter(Boolean);
      for (const block of list) {
        if (cmd === "justifyLeft") block.style.textAlign = "left";
        else if (cmd === "justifyCenter") block.style.textAlign = "center";
        else if (cmd === "justifyRight") block.style.textAlign = "right";
        else if (cmd === "justifyFull") block.style.textAlign = "justify";
        else if (cmd === "linespacing") block.style.lineHeight = String(val || "1.5");
        else if (cmd === "characterSpacing") block.style.letterSpacing = String(val || "normal");
        else if (cmd === "parastyle" || cmd === "formatBlock") {
          const tag = String(val || "p").replace(/[^a-z0-9]/gi, "").toLowerCase() || "p";
          if (/^(p|h1|h2|h3|h4|blockquote)$/.test(tag) && block.tagName.toLowerCase() !== tag && block.tagName !== "TABLE") {
            const replacement = document.createElement(tag);
            Array.from(block.attributes).forEach((a) => replacement.setAttribute(a.name, a.value));
            while (block.firstChild) replacement.appendChild(block.firstChild);
            block.replaceWith(replacement);
          }
        }
      }
    }

    function applyMultiSlotCommand(cmd, val = null) {
      if (!hasMultiSlotSelection()) return false;
      const supportedExec = new Set(["bold", "italic", "underline", "strikeThrough", "subscript", "superscript", "foreColor", "hiliteColor", "backColor", "removeFormat", "fontSize", "fontFamily"]);
      const supportedBlock = new Set(["justifyLeft", "justifyCenter", "justifyRight", "justifyFull", "linespacing", "characterSpacing", "parastyle", "formatBlock"]);
      if (!supportedExec.has(cmd) && !supportedBlock.has(cmd)) return false;

      const slots = getPrintSlots();
      const ranges = state.ranges.filter((r) => r && r.startContainer?.isConnected && !r.collapsed);
      if (!ranges.length || !slots.length) return false;

      const startPt = state.start || caretFromRangeEndpoint(slots, ranges[0], true);
      const endPt = state.end || caretFromRangeEndpoint(slots, ranges[ranges.length - 1], false);
      const startGlobal = pointToGlobalOffset(slots, startPt);
      const endGlobal = pointToGlobalOffset(slots, endPt);

      bridges().snapshotHistory?.(null, true);

      for (const r of ranges) {
        const el = r.startContainer?.nodeType === 1 ? r.startContainer : r.startContainer?.parentElement;
        const slot = el?.closest?.(".page-content-slot");
        if (!slot) continue;
        try { slot.focus({ preventScroll: true }); } catch (_) {}
        if (supportedBlock.has(cmd)) {
          applyBlockStylesToRange(slot, r, cmd, val);
        } else {
          applyInlineCssStyleToRange(r, cmd, val);
        }
      }

      try { window.getSelection()?.removeAllRanges?.(); } catch (_) {}
      bridges().syncFromPageSlots?.({ recompose: true, preserveSelection: false });
      bridges().snapshotHistory?.(null, true);
      restoreMultiSlotByGlobalOffsets(startGlobal, endGlobal);
      refreshToolbar();
      return true;
    }

    function consolidateSelectionForInlineEdit({ range, targetRoot, originalText, originalHtml } = {}) {
      if (getLayoutMode() !== "print") return null;
      const selInfo = getMultiSlotSelection();
      if (!selInfo || !selInfo.ranges?.length) return null;

      const slots = getPrintSlots();
      const ranges = selInfo.ranges.filter((r) => r && r.startContainer?.isConnected);
      if (!ranges.length) return null;

      const fullText = originalText || selInfo.text;
      const fullHtml = originalHtml || selInfo.html;
      const r0 = ranges[0].cloneRange();
      const slot0El = r0.startContainer?.nodeType === 1 ? r0.startContainer : r0.startContainer?.parentElement;
      const slot0 = slot0El?.closest?.(".page-content-slot") || slots[0] || targetRoot;

      bridges().snapshotHistory?.(null, true);

      for (let i = 1; i < ranges.length; i++) {
        try {
          ranges[i].deleteContents();
          const sEl = ranges[i].startContainer?.nodeType === 1 ? ranges[i].startContainer : ranges[i].startContainer?.parentElement;
          const s = sEl?.closest?.(".page-content-slot");
          if (s && !s.textContent.trim() && !s.querySelector("img,table,hr")) {
            s.innerHTML = "";
          }
        } catch (_) {}
      }

      clearCustomSelection({ skipPrintState: false });
      try {
        window._paperussActivePrintSlot = slot0;
        slot0?.focus?.({ preventScroll: true });
      } catch (_) {}

      return {
        range: r0,
        root: slot0,
        originalText: fullText,
        originalHtml: fullHtml
      };
    }

    function selectAllCanopyDocumentBody(e = null) {
      if (getLayoutMode() === "print" || isEditingFurniture()) return false;
      const noteBody = document.getElementById("noteBody") || bridges().bodyEl?.();
      if (!noteBody || !noteBody.isConnected) return false;

      const target = e?.target || document.activeElement;
      const active = document.activeElement;
      if (target?.closest?.(NON_DOC_EDIT_GUARD) || active?.closest?.(NON_DOC_EDIT_GUARD)) {
        return false;
      }

      const cell = (target?.closest?.("#noteBody td[contenteditable=\"true\"], #noteBody th[contenteditable=\"true\"]")
        || active?.closest?.("#noteBody td[contenteditable=\"true\"], #noteBody th[contenteditable=\"true\"]"));
      if (cell && noteBody.contains(cell)) {
        const cellText = (cell.textContent || "").trim();
        const sel = window.getSelection?.();
        const liveText = sel?.rangeCount && cell.contains(sel.getRangeAt(0).commonAncestorContainer)
          ? sel.toString().trim()
          : "";
        if (cellText && liveText !== cellText) {
          return false;
        }
        try { cell.blur(); } catch (_) {}
      }

      const inDocSurface = !!(
        target?.closest?.("#noteBody, #editor, #editorScrollContainer, #deskBackdropArea")
        || active === document.body
        || active?.closest?.("#noteBody, #editor, #editorScrollContainer, #deskBackdropArea")
      );
      if (!inDocSurface) return false;

      try {
        const r = document.createRange();
        r.selectNodeContents(noteBody);
        const sel = window.getSelection?.();
        if (!sel) return false;
        sel.removeAllRanges();
        sel.addRange(r);
        noteBody.focus({ preventScroll: true });
        dispatchSelectionChanged();
        return true;
      } catch (_) {
        return false;
      }
    }

    function updateDragAt(clientX, clientY, pointerMoveEvent = null) {
      if (!drag) return;
      const slots = getPrintSlots();
      if (!slots.length) return;
      const focusPt = caretPointFromClient(clientX, clientY, drag.anchor.slotIndex);
      if (!focusPt) return;

      if (!drag.enteredMultiSlot) {
        const anchorRect = drag.anchor.slot.getBoundingClientRect();
        const crossedAnotherSlot = slots.length > 1 && focusPt.slotIndex !== drag.anchor.slotIndex;
        const leftVerticallyTowardNext = slots.length > 1 && (
          (drag.anchor.slotIndex < slots.length - 1 && clientY > anchorRect.bottom + 2)
          || (drag.anchor.slotIndex > 0 && clientY < anchorRect.top - 2)
        );
        if (!crossedAnotherSlot && !leftVerticallyTowardNext) return;

        try {
          const sel = window.getSelection?.();
          if (sel && sel.anchorNode && drag.anchor.slot.contains(sel.anchorNode)) {
            const clamped = clampPoint(sel.anchorNode, sel.anchorOffset);
            drag.anchor = { slot: drag.anchor.slot, slotIndex: drag.anchor.slotIndex, node: clamped.node, offset: clamped.offset };
          }
        } catch (_) {}
        drag.enteredMultiSlot = true;
        document.body.classList.add("paperuss-multi-slot-selecting");
      }

      pointerMoveEvent?.preventDefault?.();
      try { window.getSelection()?.removeAllRanges?.(); } catch (_) {}

      const built = buildRangesBetweenPoints(slots, drag.anchor, focusPt);
      state = {
        active: true,
        anchor: drag.anchor,
        focus: focusPt,
        start: built.startPt,
        end: built.endPt,
        ranges: built.ranges
      };
      paintHighlightRanges(state.ranges);
    }

    function stepAutoScroll() {
      if (!drag) {
        rafScrollId = 0;
        return;
      }
      const scroller = document.getElementById("editorScrollContainer") || document.querySelector(".editor");
      if (!scroller) {
        rafScrollId = 0;
        return;
      }
      const sr = scroller.getBoundingClientRect();
      const topEdge = Math.max(0, sr.top);
      const bottomEdge = Math.min(window.innerHeight || sr.bottom, sr.bottom);
      const threshold = 44;
      let delta = 0;
      if (drag.lastY > bottomEdge - threshold) {
        const ratio = Math.min(1, (drag.lastY - (bottomEdge - threshold)) / threshold);
        delta = Math.round(6 + ratio * 18);
      } else if (drag.lastY < topEdge + threshold) {
        const ratio = Math.min(1, ((topEdge + threshold) - drag.lastY) / threshold);
        delta = -Math.round(6 + ratio * 18);
      }
      if (delta !== 0) {
        const prevTop = scroller.scrollTop;
        scroller.scrollTop += delta;
        if (scroller.scrollTop !== prevTop) {
          updateDragAt(drag.lastX, drag.lastY, null);
        }
        rafScrollId = requestAnimationFrame(stepAutoScroll);
      } else {
        rafScrollId = 0;
      }
    }

    function ensureAutoScroll() {
      if (!drag || !drag.enteredMultiSlot) return;
      if (!rafScrollId) rafScrollId = requestAnimationFrame(stepAutoScroll);
    }

    document.addEventListener("pointerdown", (e) => {
      if (getLayoutMode() !== "print" || isEditingFurniture()) return;
      if (e.button !== 0 || e.ctrlKey || e.metaKey || e.altKey) return;
      const target = e.target;
      if (target?.closest?.(UI_CHROME_SELECTOR)) return;
      if (document.body.classList.contains("paperuss-table-column-resizing")) return;

      const cell = target?.closest?.("td,th");
      if (cell) {
        const cr = cell.getBoundingClientRect();
        if (e.clientX >= cr.right - 9 && e.clientX <= cr.right + 6) return;
      }

      if (e.shiftKey) {
        const slots = getPrintSlots();
        let anchorPt = (state.active && state.anchor && state.anchor.slot?.isConnected) ? state.anchor : null;
        if (!anchorPt) {
          const sel = window.getSelection?.();
          if (sel?.anchorNode) {
            const el = sel.anchorNode.nodeType === 1 ? sel.anchorNode : sel.anchorNode.parentElement;
            const s = el?.closest?.("#pagesContainer .page-content-slot");
            if (s) {
              const clamped = clampPoint(sel.anchorNode, sel.anchorOffset);
              anchorPt = { slot: s, slotIndex: slots.indexOf(s), node: clamped.node, offset: clamped.offset };
            }
          }
        }
        const focusPt = anchorPt ? caretPointFromClient(e.clientX, e.clientY, anchorPt.slotIndex) : null;
        if (anchorPt && focusPt && (focusPt.slotIndex !== anchorPt.slotIndex || state.active)) {
          e.preventDefault();
          e.stopPropagation();
          bridges().clearPrintDocumentSelection?.(false);
          try { window.getSelection()?.removeAllRanges?.(); } catch (_) {}
          const built = buildRangesBetweenPoints(slots, anchorPt, focusPt);
          state = {
            active: built.ranges.length > 0 && (anchorPt.slotIndex !== focusPt.slotIndex),
            anchor: anchorPt,
            focus: focusPt,
            start: built.startPt,
            end: built.endPt,
            ranges: built.ranges
          };
          paintHighlightRanges(state.ranges);
          dispatchSelectionChanged();
          return;
        }
      }

      if (hasMultiSlotSelection() || bridges().isPrintDocumentBodySelected?.()) {
        clearCustomSelection({ skipPrintState: false });
      }

      if (target?.closest?.(".page-furniture-section, [data-img-wrap=\"free\"], .pf-block, .pf-row-drag-handle, .pf-block-drag-handle, .pf-block-resize-handle")) {
        return;
      }
      const inCard = target?.closest?.("#pagesContainer .page-content-slot, #pagesContainer .page-sheet, #pagesContainer .print-page-card");
      if (!inCard) return;

      const anchorPt = caretPointFromClient(e.clientX, e.clientY, 0);
      if (!anchorPt) return;
      drag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        lastX: e.clientX,
        lastY: e.clientY,
        anchor: anchorPt,
        enteredMultiSlot: false
      };
    }, true);

    document.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      if (!(e.buttons & 1) || document.body.classList.contains("paperuss-table-column-resizing")) {
        stopAutoScroll();
        drag = null;
        document.body.classList.remove("paperuss-multi-slot-selecting");
        return;
      }
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;
      if (!drag.enteredMultiSlot && Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) < 4) {
        return;
      }
      updateDragAt(e.clientX, e.clientY, e);
      ensureAutoScroll();
    }, true);

    function finishPointerDrag(e) {
      if (!drag || (e?.pointerId != null && e.pointerId !== drag.pointerId)) return;
      stopAutoScroll();
      const wasMulti = drag.enteredMultiSlot;
      if (wasMulti && typeof e?.clientX === "number") {
        updateDragAt(e.clientX, e.clientY, null);
      }
      document.body.classList.remove("paperuss-multi-slot-selecting");
      if (wasMulti) {
        const slots = getPrintSlots();
        const isSingleSlotEnd = state.anchor && state.focus && state.anchor.slotIndex === state.focus.slotIndex;
        if (isSingleSlotEnd && state.anchor.slot?.isConnected) {
          const anchor = state.anchor;
          const focus = state.focus;
          clearCustomSelection({ skipPrintState: false });
          try {
            const sel = window.getSelection();
            if (sel && sel.setBaseAndExtent) {
              sel.setBaseAndExtent(anchor.node, anchor.offset, focus.node, focus.offset);
            } else if (sel) {
              const built = buildRangesBetweenPoints(slots, anchor, focus);
              sel.removeAllRanges();
              if (built.ranges[0]) sel.addRange(built.ranges[0]);
            }
            anchor.slot.focus({ preventScroll: true });
          } catch (_) {}
        }
        dispatchSelectionChanged();
      }
      drag = null;
    }

    document.addEventListener("pointerup", finishPointerDrag, true);
    document.addEventListener("pointercancel", finishPointerDrag, true);

    document.addEventListener("copy", (e) => {
      if (!hasMultiSlotSelection() || !e.clipboardData) return;
      if (e.target?.closest?.(NON_DOC_EDIT_GUARD)) return;
      const info = serializeRanges(state.ranges);
      if (!info.text && !info.html) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      e.clipboardData.setData("text/html", info.html);
      e.clipboardData.setData("text/plain", info.rawText || info.text);
    }, true);

    document.addEventListener("cut", (e) => {
      if (!hasMultiSlotSelection() || !e.clipboardData) return;
      if (e.target?.closest?.(NON_DOC_EDIT_GUARD)) return;
      const info = serializeRanges(state.ranges);
      e.preventDefault();
      e.stopImmediatePropagation();
      e.clipboardData.setData("text/html", info.html);
      e.clipboardData.setData("text/plain", info.rawText || info.text);
      replaceMultiSlotSelectionWithHtml("");
    }, true);

    document.addEventListener("paste", (e) => {
      if (e.target?.closest?.(NON_DOC_EDIT_GUARD) || document.activeElement?.closest?.(NON_DOC_EDIT_GUARD)) return;
      const html = clipboardToInsertHtml(e.clipboardData);
      if (hasMultiSlotSelection()) {
        e.preventDefault();
        e.stopImmediatePropagation();
        replaceMultiSlotSelectionWithHtml(html);
        return;
      }
      if (getLayoutMode() === "print" && bridges().isPrintDocumentBodySelected?.()) {
        const note = bridges().getCurrentNote?.();
        if (!note) return;
        e.preventDefault();
        e.stopImmediatePropagation();
        bridges().snapshotHistory?.(null, true);
        bridges().setDocumentBodyHtml?.(note, html || "<p><br></p>");
        bridges().clearPrintDocumentSelection?.(true);
        bridges().renderDiscretePageContainers?.();
        bridges().save?.();
        bridges().snapshotHistory?.(null, true);
        dispatchSelectionChanged();
      }
    }, true);

    document.addEventListener("keydown", (e) => {
      if (!hasMultiSlotSelection()) return;
      if (e.target?.closest?.(NON_DOC_EDIT_GUARD) || document.activeElement?.closest?.(NON_DOC_EDIT_GUARD)) return;

      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        const pt = state.focus || state.end;
        clearCustomSelection({ skipPrintState: false });
        if (pt?.node?.isConnected) {
          try {
            const sel = window.getSelection();
            const r = document.createRange();
            r.setStart(pt.node, pt.offset);
            r.collapse(true);
            sel?.removeAllRanges();
            sel?.addRange(r);
            pt.slot?.focus?.({ preventScroll: true });
          } catch (_) {}
        }
        dispatchSelectionChanged();
        return;
      }

      if (e.key === "Delete" || e.key === "Backspace") {
        e.preventDefault();
        e.stopImmediatePropagation();
        replaceMultiSlotSelectionWithHtml("");
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey && /^(ArrowLeft|ArrowRight|ArrowUp|ArrowDown|Home|End)$/.test(e.key)) {
        const toStart = e.key === "ArrowLeft" || e.key === "ArrowUp" || e.key === "Home";
        const pt = toStart ? (state.start || state.anchor) : (state.end || state.focus);
        clearCustomSelection({ skipPrintState: false });
        if (pt?.node?.isConnected) {
          try {
            const sel = window.getSelection();
            const r = document.createRange();
            r.setStart(pt.node, pt.offset);
            r.collapse(true);
            sel?.removeAllRanges();
            sel?.addRange(r);
            pt.slot?.focus?.({ preventScroll: true });
          } catch (_) {}
        }
        dispatchSelectionChanged();
        return;
      }

      if (!e.ctrlKey && !e.metaKey && !e.altKey && (e.key.length === 1 || e.key === "Enter")) {
        e.preventDefault();
        e.stopImmediatePropagation();
        const html = e.key === "Enter" ? "<p><br></p>" : escHtml(e.key);
        replaceMultiSlotSelectionWithHtml(html);
      }
    }, true);

    multiSlotControllerApi = {
      hasMultiSlotSelection,
      hasMultiSlotOrAllSelection,
      getMultiSlotSelection,
      getSelectionRanges: () => state.ranges.slice(),
      paintAllPrintSlots,
      paintCustomSelection: (ranges) => {
        state = { ...state, active: !!(ranges && ranges.length), ranges: ranges || [] };
        paintHighlightRanges(state.ranges);
      },
      clearCustomSelection,
      replaceMultiSlotSelectionWithHtml,
      applyMultiSlotCommand,
      consolidateSelectionForInlineEdit,
      selectAllCanopyDocumentBody
    };
    return multiSlotControllerApi;
  }

  window._paperussSurface = {
    version: "v60.7.0",
    getLayoutMode,
    getActiveRoot,
    getProjectionRoots,
    bookmarkSelection,
    restoreSelection,
    clearBookmark,
    execCommand,
    commitEdit,
    refreshToolbar,
    syncFontSizeInputFromCaret,
    hasMultiSlotSelection: () => !!multiSlotControllerApi?.hasMultiSlotSelection?.(),
    hasMultiSlotOrAllSelection: () => !!multiSlotControllerApi?.hasMultiSlotOrAllSelection?.(),
    getMultiSlotSelection: () => multiSlotControllerApi?.getMultiSlotSelection?.() || null,
    paintAllPrintSlots: () => !!multiSlotControllerApi?.paintAllPrintSlots?.(),
    clearCustomSelection: (opts) => multiSlotControllerApi?.clearCustomSelection?.(opts),
    replaceMultiSlotSelectionWithHtml: (html, opts) => !!multiSlotControllerApi?.replaceMultiSlotSelectionWithHtml?.(html, opts),
    applyMultiSlotCommand: (cmd, val) => !!multiSlotControllerApi?.applyMultiSlotCommand?.(cmd, val),
    consolidateSelectionForInlineEdit: (opts) => multiSlotControllerApi?.consolidateSelectionForInlineEdit?.(opts) || null,
    selectAllCanopyDocumentBody: (e) => !!multiSlotControllerApi?.selectAllCanopyDocumentBody?.(e),
    _helpers: {
      orderCrossSlotIndices,
      pickSlotForPointByRects
    }
  };

  function bootControllers() {
    if (typeof window.updateToolbarState === "function" && !window.updateToolbarState.__paperussSurfaceWrapped) {
      const origUpdate = window.updateToolbarState;
      const wrappedUpdate = function () {
        const res = origUpdate.apply(this, arguments);
        syncFontSizeInputFromCaret();
        return res;
      };
      wrappedUpdate.__paperussSurfaceWrapped = true;
      window.updateToolbarState = wrappedUpdate;
    }
    installPopoverGeometryController();
    installFontSizeController();
    installTableColumnResizeController();
    installPrintMultiSlotSelectionController();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bootControllers, { once: true });
  } else {
    bootControllers();
  }
})();
