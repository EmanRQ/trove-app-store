/* =========================================================
   Eman Science — App Store
   Vanilla JS. No build step, no dependencies.
   ========================================================= */
(function () {
  "use strict";

  /* -------------------------------------------------------
     Config
     ------------------------------------------------------- */
  var TIP_KEY = "es:install-tip-shown";
  /* Violet-family tints, so every generated icon stays inside the palette. */
  var TINTS = [
    "rgba(124,58,237,.34)",
    "rgba(167,139,250,.30)",
    "rgba(99,102,241,.32)",
    "rgba(168,85,247,.32)",
    "rgba(139,92,246,.32)",
    "rgba(79,70,229,.34)"
  ];

  /* -------------------------------------------------------
     State
     ------------------------------------------------------- */
  var store = {
    apps: [],
    category: "All",
    query: ""
  };

  var savedScroll = 0;
  var lastDetailId = null;
  var HASH_MODE = location.protocol === "file:";

  /* -------------------------------------------------------
     Helpers
     ------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function slugify(str) {
    return String(str).toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function hashNum(str) {
    var h = 0;
    for (var i = 0; i < str.length; i++) {
      h = (h * 31 + str.charCodeAt(i)) >>> 0;
    }
    return h;
  }

  function tintFor(app) {
    return TINTS[hashNum(app.id) % TINTS.length];
  }

  function formatDate(iso) {
    if (!iso) return "—";
    var d = new Date(iso + "T00:00:00");
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
  }

  function normalize(raw, index) {
    var app = {
      id: raw.id || slugify(raw.name || "app-" + index),
      name: raw.name || "Untitled app",
      tagline: raw.tagline || "",
      developer: raw.developer || "Eman Science",
      category: raw.category || "Apps",
      description: raw.description || "",
      whatsNew: raw.whatsNew || "",
      version: raw.version || "1.0",
      updated: raw.updated || "",
      size: raw.size || "—",
      minAndroid: raw.minAndroid || "",
      package: raw.package || "",
      downloads: raw.downloads || "—",
      rating: typeof raw.rating === "number" ? raw.rating : 0,
      ratingCount: raw.ratingCount || 0,
      icon: raw.icon || "",
      screenshots: raw.screenshots || [],
      apk: raw.apk || "#",
      featured: !!raw.featured,
      tags: raw.tags || []
    };
    if (!app.package) app.package = "science.eman." + app.id.replace(/-/g, "");
    return app;
  }

  function paragraphs(text) {
    var list = Array.isArray(text) ? text : String(text).split(/\n{2,}/);
    return list.filter(Boolean).map(function (p) {
      return "<p>" + esc(p) + "</p>";
    }).join("");
  }

  /* -------------------------------------------------------
     Icon rendering
     Every icon is a tile with the letter drawn behind it; if a
     real image fails to load, the letter is simply revealed.
     ------------------------------------------------------- */
  function iconHTML(app, cls) {
    var initial = esc(app.name.charAt(0).toUpperCase());
    var html = '<div class="' + cls + ' tile" style="--tint:' + tintFor(app) + '">' +
                 '<span class="letter">' + initial + "</span>";
    if (app.icon) {
      html += '<img class="icon-img" src="' + esc(app.icon) + '" alt="" loading="lazy">';
    }
    return html + "</div>";
  }

  /* -------------------------------------------------------
     Filtering
     ------------------------------------------------------- */
  function visibleApps() {
    var q = store.query.trim().toLowerCase();
    return store.apps.filter(function (a) {
      if (store.category !== "All" && a.category !== store.category) return false;
      if (!q) return true;
      var hay = [a.name, a.tagline, a.developer, a.category, a.tags.join(" ")]
        .join(" ").toLowerCase();
      return hay.indexOf(q) !== -1;
    });
  }

  function isSearching() {
    return store.query.trim().length > 0;
  }

  /* -------------------------------------------------------
     Render: chips
     ------------------------------------------------------- */
  function renderChips() {
    var cats = ["All"];
    store.apps.forEach(function (a) {
      if (cats.indexOf(a.category) === -1) cats.push(a.category);
    });

    $("#chips").innerHTML = cats.map(function (c) {
      return '<button class="chip' + (c === store.category ? " is-active" : "") +
             '" type="button" data-cat="' + esc(c) + '">' + esc(c) + "</button>";
    }).join("");
  }

  /* -------------------------------------------------------
     Render: hero
     ------------------------------------------------------- */
  function renderHero(list) {
    var slot = $("#hero");
    var featured = list.filter(function (a) { return a.featured; })[0];
    if (!featured || isSearching()) { slot.innerHTML = ""; return; }

    slot.innerHTML =
      '<article class="hero">' +
        '<div class="hero-glow" aria-hidden="true"></div>' +
        '<div class="hero-top">' +
          iconHTML(featured, "hero-icon") +
          '<div class="hero-copy">' +
            '<div class="hero-eyebrow">Featured</div>' +
            '<h1 class="hero-name">' + esc(featured.name) + "</h1>" +
            '<div class="hero-dev">' + esc(featured.developer) + " · " + esc(featured.category) + "</div>" +
          "</div>" +
        "</div>" +
        '<p class="hero-tagline">' + esc(featured.tagline) + "</p>" +
        '<div class="hero-actions">' +
          '<button class="btn" type="button" data-install="' + esc(featured.id) + '">' +
            "Install" +
          "</button>" +
          '<button class="btn ghost" type="button" data-open="' + esc(featured.id) + '">' +
            "Details" +
          "</button>" +
          '<div class="hero-meta">' +
            "<span>★ " + featured.rating.toFixed(1) + "</span>" +
            "<span>" + esc(featured.size) + "</span>" +
            "<span>v" + esc(featured.version) + "</span>" +
          "</div>" +
        "</div>" +
      "</article>";
  }

  /* -------------------------------------------------------
     Render: rail
     ------------------------------------------------------- */
  function renderRail(list) {
    var section = $("#rail-section");
    if (isSearching() || list.length < 3) { section.hidden = true; return; }

    var items = list.slice().sort(function (a, b) {
      return String(b.updated).localeCompare(String(a.updated));
    }).slice(0, 10);

    $("#rail").innerHTML = items.map(function (a) {
      return '<button class="rail-card" type="button" data-open="' + esc(a.id) + '">' +
               iconHTML(a, "rc-icon") +
               '<div class="rc-name">' + esc(a.name) + "</div>" +
               '<div class="rc-meta">★ ' + a.rating.toFixed(1) +
                 ' <span style="opacity:.5">·</span> ' + esc(a.size) + "</div>" +
             "</button>";
    }).join("");

    section.hidden = false;
  }

  /* -------------------------------------------------------
     Render: grid
     ------------------------------------------------------- */
  function renderGrid(list) {
    var gridSection = $("#grid-section");
    var grid = $("#grid");
    var empty = $("#empty");

    $("#grid-title").textContent = isSearching()
      ? "Search results"
      : (store.category === "All" ? "All apps" : store.category);

    $("#grid-count").textContent = list.length
      ? list.length + (list.length === 1 ? " app" : " apps")
      : "";

    if (!list.length) {
      grid.innerHTML = "";
      gridSection.hidden = isSearching() || store.category === "All";
      empty.hidden = false;
      return;
    }

    empty.hidden = true;

    grid.innerHTML = list.map(function (a) {
      return '<div class="app-row">' +
               '<button class="row-hit" type="button" data-open="' + esc(a.id) + '" ' +
                 'aria-label="Open ' + esc(a.name) + '">' +
                 iconHTML(a, "app-icon") +
                 '<span class="ri-copy">' +
                   '<span class="ri-name">' + esc(a.name) + "</span>" +
                   '<span class="ri-dev">' + esc(a.developer) + "</span>" +
                   '<span class="ri-meta">' +
                     '<span class="star">★ ' + a.rating.toFixed(1) + "</span>" +
                     '<span class="dot"></span><span>' + esc(a.size) + "</span>" +
                     '<span class="dot"></span><span>' + esc(a.category) + "</span>" +
                   "</span>" +
                 "</span>" +
               "</button>" +
               '<button class="btn" type="button" data-install="' + esc(a.id) + '">Install</button>' +
             "</div>";
    }).join("");

    gridSection.hidden = false;
  }

  /* -------------------------------------------------------
     Render: home
     ------------------------------------------------------- */
  function renderHome() {
    var list = visibleApps();
    renderHero(list);
    renderRail(list);
    renderGrid(list);
  }

  /* -------------------------------------------------------
     Detail view
     ------------------------------------------------------- */
  function findApp(id) {
    for (var i = 0; i < store.apps.length; i++) {
      if (store.apps[i].id === id) return store.apps[i];
    }
    return null;
  }

  function detailHTML(app) {
    var shots = app.screenshots.length
      ? '<div class="shots">' + app.screenshots.map(function (s) {
          return '<img src="' + esc(s) + '" alt="Screenshot of ' + esc(app.name) + '" loading="lazy">';
        }).join("") + "</div>"
      : "";

    var tags = app.tags.length
      ? '<div class="block"><h3>Tags</h3><div class="chip-row">' +
        app.tags.map(function (t) { return '<span class="tag">' + esc(t) + "</span>"; }).join("") +
        "</div></div>"
      : "";

    return '<div class="detail-inner">' +

      '<div class="detail-bar">' +
        '<button class="icon-btn" type="button" data-back aria-label="Back">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>' +
        "</button>" +
        '<span class="bar-title">' + esc(app.name) + "</span>" +
      "</div>" +

      '<div class="detail-head">' +
        iconHTML(app, "detail-icon") +
        "<div>" +
          '<h1 class="detail-title">' + esc(app.name) + "</h1>" +
          '<div class="detail-dev">' + esc(app.developer) + "</div>" +
          '<div class="detail-sub">' + esc(app.category) + " · " + esc(app.size) + " · v" + esc(app.version) + "</div>" +
          (app.tagline ? '<p class="detail-tagline">' + esc(app.tagline) + "</p>" : "") +
        "</div>" +
      "</div>" +

      '<div class="stats">' +
        '<div class="stat"><b><span class="star">★</span> ' + app.rating.toFixed(1) + "</b>" +
          "<span>" + app.ratingCount + " ratings</span></div>" +
        '<div class="stat"><b>' + esc(app.downloads) + "</b><span>Downloads</span></div>" +
        '<div class="stat"><b>' + esc(app.size) + "</b><span>Size</span></div>" +
        '<div class="stat"><b>' + esc(app.minAndroid || "—") + "</b><span>Android</span></div>" +
      "</div>" +

      '<div class="install-row">' +
        '<button class="btn" type="button" data-install="' + esc(app.id) + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 11l5 5 5-5M5 21h14"/></svg>' +
          "Install" +
        "</button>" +
        '<button class="btn ghost" type="button" data-share="' + esc(app.id) + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
            'stroke-linecap="round" stroke-linejoin="round"><path d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7"/>' +
            '<path d="M12 16V3M8 7l4-4 4 4"/></svg>' +
          "Share" +
        "</button>" +
      "</div>" +

      shots +

      '<div class="block"><h3>About this app</h3>' + paragraphs(app.description) + "</div>" +

      (app.whatsNew
        ? '<div class="block"><h3>What\'s new</h3>' + paragraphs(app.whatsNew) + "</div>"
        : "") +

      tags +

      '<div class="block"><h3>App info</h3>' +
        '<dl class="info-table">' +
          "<dt>Version</dt><dd>" + esc(app.version) + "</dd>" +
          "<dt>Updated</dt><dd>" + esc(formatDate(app.updated)) + "</dd>" +
          "<dt>Size</dt><dd>" + esc(app.size) + "</dd>" +
          (app.minAndroid ? "<dt>Requires</dt><dd>Android " + esc(app.minAndroid) + "+</dd>" : "") +
          "<dt>Package</dt><dd>" + esc(app.package) + "</dd>" +
          "<dt>Developer</dt><dd>" + esc(app.developer) + "</dd>" +
        "</dl>" +
      "</div>" +

    "</div>";
  }

  function openDetail(id, pushState) {
    var app = findApp(id);
    if (!app) { renderClose(); return; }

    var el = $("#detail");
    if (!el.hidden && lastDetailId === id) return;

    if (el.hidden) {
      savedScroll = window.scrollY;
      document.body.classList.add("no-scroll");
    }

    lastDetailId = id;
    el.innerHTML = detailHTML(app);
    el.hidden = false;
    el.setAttribute("aria-hidden", "false");
    el.scrollTop = 0;
    el.classList.remove("scrolled");
    document.title = app.name + " — Trove";

    if (pushState) {
      if (HASH_MODE) {
        var target = "#/app/" + encodeURIComponent(id);
        if (location.hash !== target) location.hash = target;
      } else {
        history.pushState({ detail: id }, "", "#/app/" + encodeURIComponent(id));
      }
    }
  }

  function renderClose() {
    var el = $("#detail");
    if (!el || el.hidden) return;
    el.hidden = true;
    el.setAttribute("aria-hidden", "true");
    el.innerHTML = "";
    el.classList.remove("scrolled");
    lastDetailId = null;
    document.body.classList.remove("no-scroll");
    document.title = "Trove — apps by eman.science";
    window.scrollTo(0, savedScroll);
  }

  function closeDetail() {
    if (HASH_MODE) {
      if (location.hash) location.hash = "";
      else renderClose();
      return;
    }
    if (history.state && history.state.detail) {
      history.back();
      return;
    }
    renderClose();
  }

  /* -------------------------------------------------------
     Install flow + bottom sheet
     ------------------------------------------------------- */
  function triggerDownload(app) {
    if (!app.apk || app.apk === "#") {
      toast("Download not available yet");
      return;
    }
    var a = document.createElement("a");
    a.href = app.apk;
    a.download = app.apk.split("/").pop() || (app.id + ".apk");
    a.rel = "noopener";
    document.body.appendChild(a);
    a.click();
    a.remove();
    toast("Download starting…");
  }

  function sheetHTML(app) {
    return '<h3 id="sheet-title">Install ' + esc(app.name) + "</h3>" +
      '<div class="sheet-app">' +
        iconHTML(app, "app-icon") +
        "<div>" +
          '<div class="sa-name">' + esc(app.name) + " · v" + esc(app.version) + "</div>" +
          '<div class="sa-size">' + esc(app.size) + " · " + esc(app.category) + "</div>" +
        "</div>" +
      "</div>" +
      '<ol class="steps">' +
        '<li><span class="num">1</span><span>Tap <b>Download APK</b> below.</span></li>' +
        '<li><span class="num">2</span><span>If Android asks, allow installs from <b>this site</b> ' +
          "in the prompt or in Settings → Apps → Special access → Install unknown apps.</span></li>" +
        '<li><span class="num">3</span><span>Open the finished file and tap <b>Install</b>.</span></li>' +
      "</ol>" +
      '<div class="sheet-note">This app is downloaded directly from Eman Science — ' +
        "it is not on the Play Store. Android will warn you once; " +
        "that is expected for direct installs.</div>" +
      '<button class="btn block" type="button" data-do-download="' + esc(app.id) + '">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
          'stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 11l5 5 5-5M5 21h14"/></svg>' +
        "Download APK" +
      "</button>";
  }

  function openSheet(app) {
    $("#sheet-body").innerHTML = sheetHTML(app);
    var wrap = $("#sheet");
    wrap.hidden = false;
    document.body.classList.add("no-scroll");
  }

  function closeSheet() {
    var wrap = $("#sheet");
    if (wrap.hidden) return;
    wrap.hidden = true;
    $("#sheet-body").innerHTML = "";
    if ($("#detail").hidden) document.body.classList.remove("no-scroll");
  }

  function startInstall(app) {
    var seen = false;
    try { seen = localStorage.getItem(TIP_KEY) === "1"; } catch (e) {}
    if (seen) {
      triggerDownload(app);
    } else {
      openSheet(app);
    }
  }

  /* -------------------------------------------------------
     Toast
     ------------------------------------------------------- */
  var toastTimer = null;
  function toast(msg) {
    var el = $("#toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "toast";
      el.style.cssText = "position:fixed;left:50%;bottom:26px;transform:translateX(-50%);" +
        "background:#141418;color:#f4f4f5;border:1px solid #27272a;" +
        "padding:11px 20px;border-radius:999px;font-size:0.82rem;" +
        "font-weight:500;z-index:120;box-shadow:0 30px 80px -30px rgba(0,0,0,.8);" +
        "opacity:0;transition:opacity .2s ease,transform .2s ease;pointer-events:none;" +
        "max-width:88vw;text-align:center";
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.style.opacity = "1";
    el.style.transform = "translateX(-50%) translateY(0)";
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      el.style.opacity = "0";
    }, 2400);
  }

  /* -------------------------------------------------------
     Share
     ------------------------------------------------------- */
  function shareApp(app) {
    var url = location.origin + location.pathname + "#/app/" + encodeURIComponent(app.id);
    var data = {
      title: app.name,
      text: app.tagline || app.name,
      url: url
    };
    if (navigator.share) {
      navigator.share(data).catch(function () {});
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(url).then(function () {
        toast("Link copied");
      }, function () {
        toast(url);
      });
      return;
    }
    toast(url);
  }

  /* -------------------------------------------------------
     iOS notice
     ------------------------------------------------------- */
  function renderIosNotice() {
    var isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
                (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    if (!isIOS) return;

    $("#ios-notice").innerHTML =
      '<div class="ios-note">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
          'stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/>' +
          '<path d="M12 8h.01M11 12h1v4h1"/></svg>' +
        "<div><strong>You're on an iPhone.</strong> These apps are built for Android " +
          "and can't be installed on iOS. You can still browse the catalog.</div>" +
        '<button type="button" aria-label="Dismiss">×</button>' +
      "</div>";
  }

  /* -------------------------------------------------------
     Routing (history-based, so the phone back gesture works)
     ------------------------------------------------------- */
  function detailIdFromHash() {
    var m = location.hash.match(/^#\/app\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]) : null;
  }

  function onPopState() {
    var id = detailIdFromHash();
    if (id) openDetail(id, false);
    else renderClose();
  }

  /* -------------------------------------------------------
     Events
     ------------------------------------------------------- */
  function bindEvents() {
    /* If an icon file is missing, reveal the letter tile behind it. */
    window.addEventListener("error", function (e) {
      var t = e.target;
      if (t && t.tagName === "IMG" && t.classList.contains("icon-img")) t.remove();
    }, true);

    document.addEventListener("click", function (e) {
      var el;

      if ((el = e.target.closest("[data-open]"))) {
        openDetail(el.getAttribute("data-open"), true);
        return;
      }

      if ((el = e.target.closest("[data-install]"))) {
        var app = findApp(el.getAttribute("data-install"));
        if (app) startInstall(app);
        return;
      }

      if ((el = e.target.closest("[data-do-download]"))) {
        var dlApp = findApp(el.getAttribute("data-do-download"));
        closeSheet();
        if (dlApp) {
          try { localStorage.setItem(TIP_KEY, "1"); } catch (err) {}
          triggerDownload(dlApp);
        }
        return;
      }

      if ((el = e.target.closest("[data-share]"))) {
        var sApp = findApp(el.getAttribute("data-share"));
        if (sApp) shareApp(sApp);
        return;
      }

      if (e.target.closest("[data-back]")) {
        closeDetail();
        return;
      }

      if ((el = e.target.closest("[data-cat]"))) {
        store.category = el.getAttribute("data-cat");
        renderChips();
        renderHome();
        return;
      }

      if (e.target.closest("[data-sheet-close]")) {
        closeSheet();
        return;
      }

      if (e.target.closest("#ios-notice button")) {
        $("#ios-notice").innerHTML = "";
        return;
      }
    });

    var input = $("#search");
    var clearBtn = $("#search-clear");

    input.addEventListener("input", function () {
      store.query = input.value;
      clearBtn.hidden = !input.value;
      renderHome();
    });

    clearBtn.addEventListener("click", function () {
      input.value = "";
      store.query = "";
      clearBtn.hidden = true;
      renderHome();
      input.focus();
    });

    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape") return;
      if (!$("#sheet").hidden) { closeSheet(); return; }
      if (!$("#detail").hidden) closeDetail();
    });

    var detailEl = $("#detail");
    detailEl.addEventListener("scroll", function () {
      detailEl.classList.toggle("scrolled", detailEl.scrollTop > 12);
    }, { passive: true });

    window.addEventListener("popstate", onPopState);
    if (HASH_MODE) window.addEventListener("hashchange", onPopState);
  }

  /* -------------------------------------------------------
     Boot
     ------------------------------------------------------- */
  function init() {
    var raw = window.STORE_APPS || [];
    store.apps = raw.map(normalize);

    if (!store.apps.length) {
      $("#empty").hidden = false;
      $("#empty").querySelector("h3").textContent = "No apps yet";
      $("#empty").querySelector("p").textContent =
        "Add your first app in data/apps.js";
      return;
    }

    renderChips();
    renderHome();
    renderIosNotice();
    bindEvents();

    var startId = detailIdFromHash();
    if (startId) openDetail(startId, false);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
