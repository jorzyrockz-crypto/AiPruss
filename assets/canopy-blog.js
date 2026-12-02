/* ==========================================================================
   PapeRuss Canopy — Lightweight Live Blog View & Feed (v60.8.6)
   Turns any Note (and its Leaves) into a live, readable blog post or feed.
   ========================================================================== */
(function initCanopyLiveBlog() {
  "use strict";

  const BLOG_STATE_KEY = "paperuss_canopy_blog_prefs_v1";
  let prefs = { width: "normal", font: "sans" };
  try {
    const saved = JSON.parse(localStorage.getItem(BLOG_STATE_KEY) || "null");
    if (saved && typeof saved === "object") prefs = { ...prefs, ...saved };
  } catch (_) {}

  function savePrefs() {
    try { localStorage.setItem(BLOG_STATE_KEY, JSON.stringify(prefs)); } catch (_) {}
  }

  let viewMode = "author"; // "author" | "blog" | "home"
  let activeTagFilter = "";
  let homeQuery = "";

  function appApi() {
    return window._paperussCanopyApp || {};
  }

  function esc(s) {
    return String(s || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function slugify(s, fallbackId) {
    const base = String(s || "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    return base || ("post-" + String(fallbackId || "1").slice(-6));
  }

  function getNotesList() {
    const api = appApi();
    if (typeof api.getNotes === "function") return api.getNotes() || [];
    if (Array.isArray(window.notes2)) return window.notes2;
    return [];
  }

  function getActiveNoteAndLeaf() {
    const api = appApi();
    const note = typeof api.getActiveNote === "function" ? api.getActiveNote() : null;
    const leaf = note && typeof api.getActiveLeaf === "function" ? api.getActiveLeaf(note) : null;
    return { note, leaf };
  }

  function getLeaves(note) {
    const api = appApi();
    if (!note) return [];
    if (typeof api.ensureLeaves === "function") return api.ensureLeaves(note) || [];
    return Array.isArray(note.leaves) ? note.leaves : [];
  }

  function isCanopyActive() {
    const ed = document.getElementById("editor");
    return !!ed && ed.dataset.representation === "canopy";
  }

  function ensureBlogMeta(note) {
    if (!note) return null;
    if (!note.blog || typeof note.blog !== "object") {
      note.blog = {
        published: false,
        slug: slugify(note.title, note.id),
        publishedAt: null,
        updatedAt: note.updatedAt || Date.now()
      };
    }
    if (!note.blog.slug) note.blog.slug = slugify(note.title, note.id);
    return note.blog;
  }

  function getPublishedPosts() {
    return getNotesList()
      .filter(n => n && !n.trashedAt && !n.isSystemLocked && !(n.title || "").includes("ButterflAI System Memory") && n.blog?.published)
      .sort((a, b) => (b.blog?.publishedAt || b.updatedAt || 0) - (a.blog?.publishedAt || a.updatedAt || 0));
  }

  function sanitizeBlogHtml(html) {
    const tmp = document.createElement("div");
    tmp.innerHTML = String(html || "");
    tmp.querySelectorAll("script, iframe[src^='javascript:'], [data-paperuss-ui], .img-handle").forEach(el => el.remove());
    tmp.querySelectorAll("[contenteditable]").forEach(el => el.removeAttribute("contenteditable"));
    tmp.querySelectorAll('input[type="checkbox"]').forEach(cb => cb.setAttribute("disabled", "disabled"));
    return tmp.innerHTML;
  }

  function extractHeadings(container) {
    const headings = [];
    container.querySelectorAll("h1, h2, h3").forEach((h, i) => {
      const txt = (h.textContent || "").trim();
      if (!txt) return;
      if (!h.id) h.id = "cb-h-" + (i + 1) + "-" + slugify(txt, i + 1).slice(0, 24);
      headings.push({ id: h.id, text: txt, level: h.tagName.toLowerCase() });
    });
    return headings;
  }

  function getWidthPx() {
    if (prefs.width === "narrow") return "640px";
    if (prefs.width === "wide") return "900px";
    return "740px";
  }

  function ensureBar() {
    const format = document.getElementById("formatBar");
    if (!format) return null;
    let bar = document.getElementById("canopyBlogBar");
    if (!bar) {
      bar = document.createElement("div");
      bar.id = "canopyBlogBar";
      bar.className = "canopy-blog-bar";
      format.after(bar);
    }
    return bar;
  }

  function ensureReader() {
    const desk = document.getElementById("deskBackdropArea") || document.getElementById("editorScrollContainer");
    if (!desk) return null;
    let reader = document.getElementById("canopyBlogReader");
    if (!reader) {
      reader = document.createElement("section");
      reader.id = "canopyBlogReader";
      reader.className = "canopy-blog-reader";
      desk.appendChild(reader);
    }
    return reader;
  }

  function renderBar() {
    const bar = ensureBar();
    if (!bar) return;
    if (!isCanopyActive() && !document.body.classList.contains("canopy-blog-standalone")) {
      bar.style.display = "none";
      return;
    }
    bar.style.display = "flex";
    const { note } = getActiveNoteAndLeaf();
    const isPub = !!note?.blog?.published;
    const pubCount = getPublishedPosts().length;

    bar.innerHTML = `
      <div class="cb-bar-group">
        <span class="cb-brand"><i data-lucide="book-open"></i><span>Canopy Blog</span></span>
        <div class="cb-seg" role="group" aria-label="Canopy view mode">
          <button type="button" class="cb-seg-btn ${viewMode === "author" ? "active" : ""}" data-cb-view="author"><i data-lucide="pen-line"></i><span>Author</span></button>
          <button type="button" class="cb-seg-btn ${viewMode === "blog" ? "active" : ""}" data-cb-view="blog"><i data-lucide="book-open-text"></i><span>Blog View</span></button>
          <button type="button" class="cb-seg-btn ${viewMode === "home" ? "active" : ""}" data-cb-view="home"><i data-lucide="layout-list"></i><span>Blog Feed (${pubCount})</span></button>
        </div>
      </div>
      <div class="cb-bar-group">
        <div class="cb-seg" role="group" aria-label="Reading width">
          <button type="button" class="cb-seg-btn ${prefs.width === "narrow" ? "active" : ""}" data-cb-width="narrow" title="640px">Narrow</button>
          <button type="button" class="cb-seg-btn ${prefs.width === "normal" ? "active" : ""}" data-cb-width="normal" title="740px">Normal</button>
          <button type="button" class="cb-seg-btn ${prefs.width === "wide" ? "active" : ""}" data-cb-width="wide" title="900px">Wide</button>
        </div>
        <div class="cb-seg" role="group" aria-label="Blog typography">
          <button type="button" class="cb-seg-btn ${prefs.font === "sans" ? "active" : ""}" data-cb-font="sans">Sans</button>
          <button type="button" class="cb-seg-btn ${prefs.font === "serif" ? "active" : ""}" data-cb-font="serif">Serif</button>
        </div>
        ${note ? `
          <button type="button" class="cb-action-btn ${isPub ? "is-published" : "is-primary"}" data-cb-toggle-publish title="${isPub ? "Unpublish from Live Blog" : "Publish this note to Live Blog"}">
            <i data-lucide="${isPub ? "check-circle-2" : "radio"}"></i>
            <span>${isPub ? "Published Live" : "Publish Live"}</span>
          </button>
          ${isPub ? `<button type="button" class="cb-action-btn" data-cb-copy-link title="Copy live blog URL"><i data-lucide="link"></i><span>Copy Link</span></button>` : ""}
        ` : ""}
      </div>
    `;

    bar.querySelectorAll("[data-cb-view]").forEach(btn => {
      btn.onclick = () => {
        viewMode = btn.dataset.cbView;
        if (document.body.classList.contains("canopy-blog-standalone") && viewMode === "author") {
          exitStandaloneBlog();
          return;
        }
        sync();
      };
    });
    bar.querySelectorAll("[data-cb-width]").forEach(btn => {
      btn.onclick = () => {
        prefs.width = btn.dataset.cbWidth;
        savePrefs();
        sync();
      };
    });
    bar.querySelectorAll("[data-cb-font]").forEach(btn => {
      btn.onclick = () => {
        prefs.font = btn.dataset.cbFont;
        savePrefs();
        sync();
      };
    });
    bar.querySelector("[data-cb-toggle-publish]")?.addEventListener("click", () => togglePublishCurrentNote());
    bar.querySelector("[data-cb-copy-link]")?.addEventListener("click", () => copyCurrentBlogLink());
    window.lucide?.createIcons?.({ root: bar });
  }

  function togglePublishCurrentNote(forceState) {
    const { note } = getActiveNoteAndLeaf();
    if (!note) return;
    const meta = ensureBlogMeta(note);
    meta.published = typeof forceState === "boolean" ? forceState : !meta.published;
    meta.slug = slugify(note.title, note.id);
    if (meta.published && !meta.publishedAt) meta.publishedAt = Date.now();
    meta.updatedAt = Date.now();
    appApi().persist?.();
    if (meta.published) {
      viewMode = "blog";
      window.toast?.(`Published "${note.title || "Untitled"}" to Live Blog`, null, { tone: "success" });
    } else {
      window.toast?.(`Unpublished "${note.title || "Untitled"}" from Live Blog`);
    }
    sync();
  }

  function copyCurrentBlogLink() {
    const { note } = getActiveNoteAndLeaf();
    if (!note) return;
    const meta = ensureBlogMeta(note);
    const url = `${window.location.origin}${window.location.pathname}#blog/${encodeURIComponent(meta.slug)}`;
    navigator.clipboard?.writeText(url).then(() => {
      window.toast?.("Copied live blog link", null, { tone: "success" });
    }).catch(() => {
      window.prompt("Copy live blog link:", url);
    });
  }

  function renderPostView(reader) {
    const { note, leaf } = getActiveNoteAndLeaf();
    if (!note) {
      reader.innerHTML = `<div class="cb-empty">Select a note to view it as a blog post.</div>`;
      return;
    }

    const leaves = getLeaves(note).filter(l => !l.leafType || l.leafType === "document" || l.leafType === "note");
    const activeLeaf = leaf || leaves[0];
    const bodyHtml = sanitizeBlogHtml(activeLeaf?.bodyHtml || document.getElementById("noteBody")?.innerHTML || "<p><em>Empty post.</em></p>");

    const temp = document.createElement("div");
    temp.innerHTML = bodyHtml;
    const headings = extractHeadings(temp);
    const plainText = (temp.textContent || "").trim();
    const words = plainText ? plainText.split(/\s+/).filter(Boolean).length : 0;
    const readMins = Math.max(1, Math.round(words / 200));

    const meta = ensureBlogMeta(note);
    const dateVal = meta?.publishedAt || note.updatedAt || Date.now();
    const dateStr = new Date(dateVal).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
    const tags = Array.isArray(note.tags) ? note.tags.filter(t => t !== "ai-memory" && t !== "system-memory") : [];

    const chaptersHtml = leaves.length > 1 ? `
      <nav class="cb-chapters" aria-label="Post chapters">
        ${leaves.map((l, idx) => `
          <button type="button" class="cb-chapter-pill ${l.id === activeLeaf?.id ? "active" : ""}" data-cb-leaf-id="${esc(l.id)}">
            <span>${idx + 1}. ${esc(l.title || "Part " + (idx + 1))}</span>
          </button>
        `).join("")}
      </nav>
    ` : "";

    const tocHtml = headings.length >= 3 ? `
      <details class="cb-toc">
        <summary><i data-lucide="list"></i> In this post (${headings.length} sections)</summary>
        <ul>
          ${headings.map(h => `<li class="cb-toc-${h.level}"><a href="#${esc(h.id)}" data-cb-jump="${esc(h.id)}">${esc(h.text)}</a></li>`).join("")}
        </ul>
      </details>
    ` : "";

    const pubPosts = getPublishedPosts();
    const curPubIdx = pubPosts.findIndex(p => p.id === note.id);
    const prevPost = curPubIdx > 0 ? pubPosts[curPubIdx - 1] : null;
    const nextPost = curPubIdx >= 0 && curPubIdx < pubPosts.length - 1 ? pubPosts[curPubIdx + 1] : null;

    const standaloneBar = document.body.classList.contains("canopy-blog-standalone") ? `
      <div class="cb-standalone-top">
        <button type="button" class="cb-action-btn" data-cb-exit-standalone><i data-lucide="arrow-left"></i><span>Back to Editor</span></button>
        <button type="button" class="cb-action-btn" data-cb-go-home><i data-lucide="layout-list"></i><span>All Published (${pubPosts.length})</span></button>
      </div>
    ` : "";

    reader.innerHTML = `
      <article class="cb-article cb-font-${prefs.font}" style="max-width:${getWidthPx()};">
        ${standaloneBar}
        <header class="cb-post-header">
          <div class="cb-post-badges">
            <span class="cb-status-pill ${meta?.published ? "live" : "draft"}">${meta?.published ? "● Live Blog" : "Draft Preview"}</span>
            ${tags.map(t => `<span class="cb-tag-pill">#${esc(t)}</span>`).join("")}
          </div>
          <h1 class="cb-post-title">${esc(note.title || "Untitled Post")}</h1>
          ${activeLeaf && leaves.length > 1 && activeLeaf.title ? `<div class="cb-post-subtitle">${esc(activeLeaf.title)}</div>` : ""}
          <div class="cb-post-meta">
            <span>${esc(dateStr)}</span>
            <span>·</span>
            <span>${readMins} min read</span>
            <span>·</span>
            <span>${words} words</span>
          </div>
        </header>
        ${chaptersHtml}
        ${tocHtml}
        <div class="cb-post-body">${temp.innerHTML}</div>
        ${(prevPost || nextPost) ? `
          <footer class="cb-post-nav">
            ${prevPost ? `<button type="button" class="cb-post-nav-card" data-cb-open-note="${esc(prevPost.id)}"><small>← Newer Post</small><strong>${esc(prevPost.title || "Untitled")}</strong></button>` : `<span></span>`}
            ${nextPost ? `<button type="button" class="cb-post-nav-card right" data-cb-open-note="${esc(nextPost.id)}"><small>Older Post →</small><strong>${esc(nextPost.title || "Untitled")}</strong></button>` : `<span></span>`}
          </footer>
        ` : ""}
      </article>
    `;

    reader.querySelectorAll("[data-cb-leaf-id]").forEach(b => {
      b.onclick = () => {
        appApi().selectLeaf?.(note.id, b.dataset.cbLeafId);
        setTimeout(sync, 20);
      };
    });
    reader.querySelectorAll("[data-cb-jump]").forEach(a => {
      a.onclick = (e) => {
        e.preventDefault();
        const target = reader.querySelector("#" + CSS.escape(a.dataset.cbJump));
        target?.scrollIntoView({ behavior: "smooth", block: "start" });
      };
    });
    reader.querySelectorAll("[data-cb-open-note]").forEach(b => {
      b.onclick = () => openBlogPostById(b.dataset.cbOpenNote);
    });
    reader.querySelector("[data-cb-exit-standalone]")?.addEventListener("click", exitStandaloneBlog);
    reader.querySelector("[data-cb-go-home]")?.addEventListener("click", () => {
      viewMode = "home";
      window.location.hash = "#blog";
      sync();
    });
    window.lucide?.createIcons?.({ root: reader });
  }

  function renderBlogHome(reader) {
    const allPub = getPublishedPosts();
    const allTags = [...new Set(allPub.flatMap(n => Array.isArray(n.tags) ? n.tags : []).filter(t => t && t !== "ai-memory"))];
    const q = homeQuery.trim().toLowerCase();
    const filtered = allPub.filter(n => {
      if (activeTagFilter && !(Array.isArray(n.tags) && n.tags.includes(activeTagFilter))) return false;
      if (!q) return true;
      return (n.title || "").toLowerCase().includes(q) || (n.tags || []).join(" ").toLowerCase().includes(q);
    });

    const standaloneBar = document.body.classList.contains("canopy-blog-standalone") ? `
      <div class="cb-standalone-top">
        <button type="button" class="cb-action-btn" data-cb-exit-standalone><i data-lucide="arrow-left"></i><span>Back to Editor</span></button>
      </div>
    ` : "";

    reader.innerHTML = `
      <div class="cb-home cb-font-${prefs.font}" style="max-width:${getWidthPx()};">
        ${standaloneBar}
        <header class="cb-home-header">
          <h1 class="cb-post-title">Published Blog</h1>
          <p class="cb-home-sub">${allPub.length} live post${allPub.length === 1 ? "" : "s"} published from your PapeRuss notes</p>
          <div class="cb-home-controls">
            <input type="search" class="cb-home-search" id="cbHomeSearch" value="${esc(homeQuery)}" placeholder="Filter published posts…" />
          </div>
          ${allTags.length ? `
            <div class="cb-home-tags">
              <button type="button" class="cb-tag-btn ${!activeTagFilter ? "active" : ""}" data-cb-tag="">All</button>
              ${allTags.map(t => `<button type="button" class="cb-tag-btn ${activeTagFilter === t ? "active" : ""}" data-cb-tag="${esc(t)}">#${esc(t)}</button>`).join("")}
            </div>
          ` : ""}
        </header>
        <div class="cb-home-list">
          ${filtered.length ? filtered.map(n => {
            const leaves = getLeaves(n);
            const firstBody = leaves[0]?.bodyHtml || n.bodyHtml || "";
            const plain = String(firstBody).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
            const excerpt = plain.slice(0, 170) + (plain.length > 170 ? "…" : "");
            const dStr = new Date(n.blog?.publishedAt || n.updatedAt || Date.now()).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
            return `
              <button type="button" class="cb-feed-card" data-cb-open-note="${esc(n.id)}">
                <div class="cb-feed-meta">${esc(dStr)} · ${leaves.length || 1} leaf</div>
                <h2 class="cb-feed-title">${esc(n.title || "Untitled Post")}</h2>
                ${excerpt ? `<p class="cb-feed-excerpt">${esc(excerpt)}</p>` : ""}
              </button>
            `;
          }).join("") : `
            <div class="cb-empty">
              <p>No published posts yet.</p>
              <small>Open any note in Canopy mode and click <strong>Publish Live</strong> to add it to your live blog.</small>
            </div>
          `}
        </div>
      </div>
    `;

    const sInput = reader.querySelector("#cbHomeSearch");
    sInput?.addEventListener("input", () => {
      homeQuery = sInput.value;
      renderBlogHome(reader);
      const nextInput = reader.querySelector("#cbHomeSearch");
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });
    reader.querySelectorAll("[data-cb-tag]").forEach(b => {
      b.onclick = () => { activeTagFilter = b.dataset.cbTag; renderBlogHome(reader); };
    });
    reader.querySelectorAll("[data-cb-open-note]").forEach(b => {
      b.onclick = () => openBlogPostById(b.dataset.cbOpenNote);
    });
    reader.querySelector("[data-cb-exit-standalone]")?.addEventListener("click", exitStandaloneBlog);
    window.lucide?.createIcons?.({ root: reader });
  }

  function openBlogPostById(noteId) {
    appApi().selectNote?.(noteId);
    viewMode = "blog";
    if (document.body.classList.contains("canopy-blog-standalone")) {
      const note = getNotesList().find(n => n.id === noteId);
      if (note) window.location.hash = "#blog/" + encodeURIComponent(ensureBlogMeta(note).slug);
    }
    setTimeout(sync, 25);
  }

  function exitStandaloneBlog() {
    document.body.classList.remove("canopy-blog-standalone");
    if (window.location.hash.startsWith("#blog")) {
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    viewMode = "author";
    sync();
  }

  function handleHashRoute() {
    const h = String(window.location.hash || "");
    if (!h.startsWith("#blog")) {
      document.body.classList.remove("canopy-blog-standalone");
      return;
    }
    document.body.classList.add("canopy-blog-standalone");
    const slug = decodeURIComponent(h.replace(/^#blog\/?/, "").trim());
    if (!slug) {
      viewMode = "home";
      sync();
      return;
    }
    const match = getNotesList().find(n => !n.trashedAt && (ensureBlogMeta(n)?.slug === slug || n.id === slug));
    if (match) {
      appApi().selectNote?.(match.id);
      viewMode = "blog";
    } else {
      viewMode = "home";
    }
    setTimeout(sync, 40);
  }

  function sync() {
    const editor = document.getElementById("editor");
    const noteBody = document.getElementById("noteBody");
    const desk = document.getElementById("deskBackdropArea");
    const standalone = document.body.classList.contains("canopy-blog-standalone");
    const canopyOn = isCanopyActive();

    if (!canopyOn && !standalone) {
      document.getElementById("canopyBlogBar")?.style.setProperty("display", "none");
      document.getElementById("canopyBlogReader")?.classList.remove("active");
      if (noteBody) noteBody.style.removeProperty("display");
      desk?.classList.remove("canopy-blog-reading");
      return;
    }

    if (editor) {
      editor.style.setProperty("--cw-reading", getWidthPx());
      editor.dataset.canopyWebMode = viewMode === "author" ? "author" : "web";
    }

    renderBar();
    const reader = ensureReader();
    if (!reader) return;

    if (viewMode === "author" && !standalone) {
      reader.classList.remove("active");
      if (noteBody) noteBody.style.removeProperty("display");
      desk?.classList.remove("canopy-blog-reading");
      return;
    }

    if (noteBody) noteBody.style.display = "none";
    desk?.classList.add("canopy-blog-reading");
    reader.classList.add("active");
    if (viewMode === "home") renderBlogHome(reader);
    else renderPostView(reader);
  }

  function setMode(nextMode) {
    viewMode = nextMode === "web" || nextMode === "blog" ? "blog" : nextMode === "home" ? "home" : "author";
    sync();
  }

  function togglePublishAndPreview() {
    const { note } = getActiveNoteAndLeaf();
    if (!note) return;
    if (!note.blog?.published) {
      togglePublishCurrentNote(true);
    } else {
      viewMode = viewMode === "blog" ? "home" : "blog";
      sync();
    }
  }

  window.addEventListener("hashchange", handleHashRoute);
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => setTimeout(handleHashRoute, 250));
  } else {
    setTimeout(handleHashRoute, 250);
  }

  window._paperussCanopyBlog = {
    sync,
    setMode,
    togglePublish: togglePublishCurrentNote,
    togglePublishAndPreview,
    openHome: () => { viewMode = "home"; sync(); },
    getPublishedPosts
  };
})();
