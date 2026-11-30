/* =========================================================
   Trove — Dev Panel
   A local catalog editor. It never uploads anything: it writes
   a draft to this browser's localStorage and exports a fresh
   data/apps.js for you to drop into the project.
   ========================================================= */
(function () {
  "use strict";

  var DRAFT_KEY = "trove:draft:v1";
  var TINTS = [
    "rgba(124,58,237,.34)",
    "rgba(167,139,250,.30)",
    "rgba(99,102,241,.32)",
    "rgba(168,85,247,.32)",
    "rgba(139,92,246,.32)",
    "rgba(79,70,229,.34)"
  ];

  var state = { apps: [], selected: null };
  var fileApps = [];
  var saveTimer = null;

  /* -------------------------------------------------------
     Helpers
     ------------------------------------------------------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function q(s) {
    return '"' + String(s == null ? "" : s)
      .replace(/\\/g, "\\\\")
      .replace(/"/g, '\\"')
      .replace(/\r/g, "")
      .replace(/\n/g, "\\n")
      .replace(/\t/g, "\\t") + '"';
  }

  function slug(s) {
    return String(s || "").toLowerCase().trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  }

  function hashNum(s) {
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
    return h;
  }

  function tintFor(id) { return TINTS[hashNum(String(id || "x")) % TINTS.length]; }

  function today() { return new Date().toISOString().slice(0, 10); }

  function uid() { return "k" + Math.random().toString(36).slice(2, 9); }

  function fmtSize(bytes) {
    if (bytes >= 1073741824) return (bytes / 1073741824).toFixed(2) + " GB";
    if (bytes >= 1048576) return Math.max(1, Math.round(bytes / 1048576)) + " MB";
    return Math.max(1, Math.round(bytes / 1024)) + " KB";
  }

  function titleCase(s) {
    return String(s).replace(/[-_]+/g, " ").replace(/\b\w/g, function (c) { return c.toUpperCase(); });
  }

  /* -------------------------------------------------------
     Model
     ------------------------------------------------------- */
  function emptyApp() {
    return {
      _k: uid(),
      id: "", name: "", tagline: "",
      developer: "Eman Science",
      category: "",
      description: [],
      whatsNew: "",
      version: "1.0",
      updated: today(),
      size: "",
      minAndroid: "",
      package: "",
      downloads: "",
      rating: 0,
      ratingCount: 0,
      icon: "",
      screenshots: [],
      apk: "",
      featured: false,
      tags: []
    };
  }

  function normalize(a) {
    var d = a.description;
    if (typeof d === "string") d = d.split(/\n{2,}/);

    return {
      _k: a._k || uid(),
      id: a.id || "",
      name: a.name || "",
      tagline: a.tagline || "",
      developer: a.developer || "Eman Science",
      category: a.category || "",
      description: Array.isArray(d) ? d.filter(Boolean) : [],
      whatsNew: a.whatsNew || "",
      version: a.version || "",
      updated: a.updated || "",
      size: a.size || "",
      minAndroid: a.minAndroid || "",
      package: a.package || "",
      downloads: a.downloads != null ? String(a.downloads) : "",
      rating: typeof a.rating === "number" ? a.rating : 0,
      ratingCount: typeof a.ratingCount === "number" ? a.ratingCount : 0,
      icon: a.icon || "",
      screenshots: Array.isArray(a.screenshots) ? a.screenshots.filter(Boolean) : [],
      apk: a.apk || "",
      featured: !!a.featured,
      tags: Array.isArray(a.tags) ? a.tags.filter(Boolean) : []
    };
  }

  function current() {
    for (var i = 0; i < state.apps.length; i++) {
      if (state.apps[i]._k === state.selected) return state.apps[i];
    }
    return null;
  }

  /* -------------------------------------------------------
     Validation
     ------------------------------------------------------- */
  function validateApp(a) {
    var errs = [];
    if (!a.name.trim()) errs.push("Name is required");
    if (!a.id.trim()) {
      errs.push("ID is required");
    } else if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(a.id)) {
      errs.push("ID must be lowercase letters, numbers and single dashes");
    }
    if (!a.category.trim()) errs.push("Category is required");
    if (!a.version.trim()) errs.push("Version is required");
    if (!a.updated) errs.push("Updated date is required");
    if (!a.size.trim()) errs.push("Size is required");
    if (!a.apk.trim()) {
      errs.push("APK path is required");
    } else if (!/\.apk$/i.test(a.apk.trim())) {
      errs.push("APK path must end in .apk");
    }
    if (a.rating < 0 || a.rating > 5) errs.push("Rating must be between 0 and 5");
    return errs;
  }

  function duplicateIds() {
    var seen = {}, dupes = {};
    state.apps.forEach(function (a) {
      if (!a.id) return;
      if (seen[a.id]) dupes[a.id] = true;
      seen[a.id] = true;
    });
    return Object.keys(dupes);
  }

  function allErrors() {
    var list = [];
    var dupes = duplicateIds();
    state.apps.forEach(function (a) {
      validateApp(a).forEach(function (e) {
        list.push((a.name || "Untitled") + ": " + e);
      });
      if (dupes.indexOf(a.id) !== -1) {
        list.push((a.name || "Untitled") + ": duplicate ID \"" + a.id + "\"");
      }
    });
    return list;
  }

  /* -------------------------------------------------------
     Draft persistence
     ------------------------------------------------------- */
  function saveDraft() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try {
        localStorage.setItem(DRAFT_KEY, JSON.stringify({
          savedAt: Date.now(),
          apps: state.apps
        }));
        var t = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
        $("#save-state").textContent = "draft saved " + t;
        $("#save-state").classList.add("is-dirty");
      } catch (e) {
        $("#save-state").textContent = "could not save draft";
      }
    }, 250);
  }

  function readDraft() {
    try {
      var raw = localStorage.getItem(DRAFT_KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.apps)) return null;
      return parsed.apps.map(normalize);
    } catch (e) {
      return null;
    }
  }

  /* -------------------------------------------------------
     Rendering: sidebar
     ------------------------------------------------------- */
  function renderList() {
    $("#app-count").textContent = state.apps.length;

    $("#app-list").innerHTML = state.apps.map(function (a) {
      var initial = esc((a.name || "?").charAt(0).toUpperCase());
      var meta = [a.category || "no category", a.version ? "v" + a.version : "no version"].join(" · ");
      return '<li>' +
        '<button class="adm-item' + (a._k === state.selected ? " is-active" : "") + '" data-k="' + a._k + '" type="button">' +
          '<span class="mini tile" style="--tint:' + tintFor(a.id || a._k) + '">' +
            '<span class="letter">' + initial + "</span>" +
          "</span>" +
          '<span class="txt">' +
            '<span class="nm">' + esc(a.name || "Untitled app") + "</span>" +
            '<span class="mt">' + esc(meta) + "</span>" +
          "</span>" +
        "</button>" +
      "</li>";
    }).join("");

    var cats = [];
    state.apps.forEach(function (a) {
      if (a.category && cats.indexOf(a.category) === -1) cats.push(a.category);
    });
    $("#cat-list").innerHTML = cats.map(function (c) {
      return '<option value="' + esc(c) + '"></option>';
    }).join("");
  }

  function renderHealth() {
    var missingApk = state.apps.filter(function (a) { return !a.apk.trim(); }).length;
    var missingIcon = state.apps.filter(function (a) { return !a.icon.trim(); }).length;
    var dupes = duplicateIds().length;
    var cats = {};
    state.apps.forEach(function (a) { if (a.category) cats[a.category] = 1; });

    function row(label, value, bad) {
      return '<div class="row"><span>' + label + '</span><b class="' + (bad ? "bad" : "") + '">' + value + "</b></div>";
    }

    $("#health").innerHTML =
      row("apps", state.apps.length, false) +
      row("categories", Object.keys(cats).length, false) +
      row("no APK", missingApk, missingApk > 0) +
      row("letter tiles", missingIcon, false) +
      row("duplicate IDs", dupes, dupes > 0);
  }

  function renderIssues() {
    var errs = allErrors();
    var box = $("#issues");

    if (!errs.length) {
      box.hidden = true;
      box.innerHTML = "";
    } else {
      box.hidden = false;
      box.innerHTML = "<strong>" + errs.length + " issue" + (errs.length === 1 ? "" : "s") +
        " to fix before export</strong><ul>" +
        errs.map(function (e) { return "<li>" + esc(e) + "</li>"; }).join("") +
        "</ul>";
    }

    var btn = $("#btn-export");
    btn.disabled = errs.length > 0;
    btn.title = errs.length ? "Fix the issues below first" : "";
    $("#actionbar-note").textContent = errs.length
      ? "Fix the issues below to enable export."
      : "All changes are saved in this browser.";
  }

  function renderChrome() {
    var a = current();
    renderList();
    renderHealth();
    renderIssues();

    if (!a) return;
    $("#ed-title").textContent = a.name || "Untitled app";
    $("#ed-sub").textContent = "#/app/" + (a.id || "…");
    $("#ed-sub").textContent += "  ·  " + (a.category || "no category");
  }

  /* -------------------------------------------------------
     Rendering: preview
     ------------------------------------------------------- */
  function iconMarkup(a, cls) {
    var initial = esc((a.name || "?").charAt(0).toUpperCase());
    var tint = tintFor(a.id || a._k);
    return '<div class="' + cls + ' tile" style="--tint:' + tint + '">' +
      '<span class="letter">' + initial + "</span>" +
      (a.icon ? '<img class="icon-img" src="' + esc(a.icon) + '" alt="">' : "") +
      "</div>";
  }

  function renderPreview() {
    var a = current();
    if (!a) return;

    var rating = (a.rating || 0).toFixed(1);
    var size = a.size || "—";

    $("#preview").innerHTML =
      '<article class="hero">' +
        '<div class="hero-glow" aria-hidden="true"></div>' +
        '<div class="hero-top">' +
          iconMarkup(a, "hero-icon") +
          '<div class="hero-copy">' +
            '<div class="hero-eyebrow">Featured</div>' +
            '<h1 class="hero-name">' + esc(a.name || "Untitled app") + "</h1>" +
            '<div class="hero-dev">' + esc(a.developer || "Eman Science") + " · " + esc(a.category || "Apps") + "</div>" +
          "</div>" +
        "</div>" +
        '<p class="hero-tagline">' + esc(a.tagline || "No tagline yet.") + "</p>" +
        '<div class="hero-actions">' +
          '<span class="btn">Install</span>' +
          '<span class="btn ghost">Details</span>' +
          '<div class="hero-meta">' +
            "<span>★ " + rating + "</span>" +
            "<span>" + esc(size) + "</span>" +
            "<span>v" + esc(a.version || "1.0") + "</span>" +
          "</div>" +
        "</div>" +
      "</article>" +

      '<div class="app-row">' +
        '<span class="row-hit">' +
          iconMarkup(a, "app-icon") +
          '<span class="ri-copy">' +
            '<span class="ri-name">' + esc(a.name || "Untitled app") + "</span>" +
            '<span class="ri-dev">' + esc(a.developer || "Eman Science") + "</span>" +
            '<span class="ri-meta">' +
              '<span class="star">★ ' + rating + "</span>" +
              '<span class="dot"></span><span>' + esc(size) + "</span>" +
              '<span class="dot"></span><span>' + esc(a.category || "Apps") + "</span>" +
            "</span>" +
          "</span>" +
        "</span>" +
        '<span class="btn">Install</span>' +
      "</div>";
  }

  /* -------------------------------------------------------
     Form
     ------------------------------------------------------- */
  function fillForm(a) {
    $("#f-name").value = a.name;
    $("#f-id").value = a.id;
    $("#f-tagline").value = a.tagline;
    $("#f-developer").value = a.developer;
    $("#f-category").value = a.category;
    $("#f-version").value = a.version;
    $("#f-updated").value = a.updated;
    $("#f-size").value = a.size;
    $("#f-minandroid").value = a.minAndroid;
    $("#f-apk").value = a.apk;
    $("#f-icon").value = a.icon;
    $("#f-description").value = a.description.join("\n\n");
    $("#f-whatsnew").value = a.whatsNew;
    $("#f-rating").value = a.rating || "";
    $("#f-ratingcount").value = a.ratingCount || "";
    $("#f-downloads").value = a.downloads;
    $("#f-package").value = a.package;
    $("#f-tags").value = a.tags.join(", ");
    $("#f-screenshots").value = a.screenshots.join("\n");
    $("#f-featured").checked = a.featured;
  }

  function readForm(a) {
    a.name = $("#f-name").value;
    a.id = $("#f-id").value.trim();
    a.tagline = $("#f-tagline").value;
    a.developer = $("#f-developer").value;
    a.category = $("#f-category").value.trim();
    a.version = $("#f-version").value.trim();
    a.updated = $("#f-updated").value;
    a.size = $("#f-size").value.trim();
    a.minAndroid = $("#f-minandroid").value.trim();
    a.apk = $("#f-apk").value.trim();
    a.icon = $("#f-icon").value.trim();
    a.description = $("#f-description").value
      .split(/\n{2,}/)
      .map(function (p) { return p.trim(); })
      .filter(Boolean);
    a.whatsNew = $("#f-whatsnew").value.trim();
    a.rating = Math.min(5, Math.max(0, parseFloat($("#f-rating").value) || 0));
    a.ratingCount = Math.max(0, parseInt($("#f-ratingcount").value, 10) || 0);
    a.downloads = $("#f-downloads").value.trim();
    a.package = $("#f-package").value.trim();
    a.tags = $("#f-tags").value
      .split(",")
      .map(function (t) { return t.trim(); })
      .filter(Boolean);
    a.screenshots = $("#f-screenshots").value
      .split("\n")
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
    a.featured = $("#f-featured").checked;
  }

  function onFormInput() {
    var a = current();
    if (!a) return;
    readForm(a);
    renderChrome();
    renderPreview();
    saveDraft();
  }

  /* -------------------------------------------------------
     Selection / actions
     ------------------------------------------------------- */
  function select(k, scroll) {
    state.selected = k;
    var a = current();
    if (!a) { showEmpty(); return; }

    $("#editor").hidden = false;
    $("#empty-state").hidden = true;
    fillForm(a);
    renderChrome();
    renderPreview();

    if (scroll !== false && window.innerWidth < 980) {
      $("#editor").scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }

  function showEmpty() {
    $("#editor").hidden = true;
    $("#empty-state").hidden = false;
    renderList();
  }

  function addApp() {
    var a = emptyApp();
    a._k = uid();
    state.apps.push(a);
    saveDraft();
    select(a._k);
    $("#f-name").focus();
  }

  function duplicateApp() {
    var a = current();
    if (!a) return;
    var copy = normalize(JSON.parse(JSON.stringify(a)));
    copy._k = uid();
    copy.id = (a.id || "app") + "-copy";
    copy.name = (a.name || "Untitled") + " copy";
    copy.featured = false;

    var idx = state.apps.indexOf(a);
    state.apps.splice(idx + 1, 0, copy);
    saveDraft();
    select(copy._k);
  }

  function deleteApp() {
    var a = current();
    if (!a) return;
    if (!window.confirm('Delete "' + (a.name || "Untitled app") + '"? This cannot be undone.')) return;

    var idx = state.apps.indexOf(a);
    state.apps.splice(idx, 1);
    saveDraft();

    if (state.apps.length) {
      select(state.apps[Math.min(idx, state.apps.length - 1)]._k);
    } else {
      state.selected = null;
      showEmpty();
      renderHealth();
      renderIssues();
    }
  }

  function move(delta) {
    var a = current();
    if (!a) return;
    var idx = state.apps.indexOf(a);
    var next = idx + delta;
    if (next < 0 || next >= state.apps.length) return;
    state.apps.splice(idx, 1);
    state.apps.splice(next, 0, a);
    saveDraft();
    renderList();
  }

  /* -------------------------------------------------------
     Export
     ------------------------------------------------------- */
  function appBlock(a) {
    var lines = [];

    lines.push("    id: " + q(a.id) + ",");
    lines.push("    name: " + q(a.name) + ",");
    if (a.tagline) lines.push("    tagline: " + q(a.tagline) + ",");
    lines.push("    developer: " + q(a.developer || "Eman Science") + ",");
    lines.push("    category: " + q(a.category) + ",");

    if (a.description.length) {
      lines.push("    description: [");
      a.description.forEach(function (p, i) {
        lines.push("      " + q(p) + (i < a.description.length - 1 ? "," : ""));
      });
      lines.push("    ],");
    }

    if (a.whatsNew) lines.push("    whatsNew: " + q(a.whatsNew) + ",");
    lines.push("    version: " + q(a.version) + ",");
    lines.push("    updated: " + q(a.updated) + ",");
    lines.push("    size: " + q(a.size) + ",");
    if (a.minAndroid) lines.push("    minAndroid: " + q(a.minAndroid) + ",");
    if (a.package) lines.push("    package: " + q(a.package) + ",");
    if (a.downloads) lines.push("    downloads: " + q(a.downloads) + ",");
    if (a.rating) lines.push("    rating: " + a.rating + ",");
    if (a.ratingCount) lines.push("    ratingCount: " + a.ratingCount + ",");
    lines.push("    icon: " + q(a.icon) + ",");
    lines.push("    screenshots: [" + a.screenshots.map(q).join(", ") + "],");
    lines.push("    apk: " + q(a.apk) + ",");
    if (a.featured) lines.push("    featured: true,");
    if (a.tags.length) lines.push("    tags: [" + a.tags.map(q).join(", ") + "],");

    lines[lines.length - 1] = lines[lines.length - 1].replace(/,$/, "");
    return "  {\n" + lines.join("\n") + "\n  }";
  }

  function serialize() {
    var stamp = new Date().toISOString().slice(0, 16).replace("T", " ");
    var head =
      "/* =========================================================\n" +
      "   APP CATALOG\n" +
      "   ---------------------------------------------------------\n" +
      "   Generated by admin.html on " + stamp + "\n" +
      "   This is the ONLY file you edit to add or update an app.\n" +
      "   ========================================================= */\n\n" +
      "window.STORE_APPS = [\n\n";

    return head + state.apps.map(appBlock).join(",\n\n") + "\n\n];\n";
  }

  function openExport() {
    if (allErrors().length) return;
    $("#export-code").textContent = serialize();
    $("#export-meta").textContent = state.apps.length + " app" + (state.apps.length === 1 ? "" : "s");
    $("#export-dialog").showModal();
  }

  function download() {
    var blob = new Blob([serialize()], { type: "text/javascript;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "apps.js";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1500);
  }

  /* -------------------------------------------------------
     Import / reset
     ------------------------------------------------------- */
  function importText(text) {
    var arr;
    try {
      /* The file assigns window.STORE_APPS, so give it a sandbox global. */
      var sandbox = {};
      var fn = new Function("window", text + "\nreturn window.STORE_APPS;");
      arr = fn(sandbox);
    } catch (e) {
      window.alert("Could not parse that file:\n" + e.message);
      return;
    }
    if (!Array.isArray(arr)) {
      window.alert("That file does not define window.STORE_APPS.");
      return;
    }
    state.apps = arr.map(normalize);
    state.selected = state.apps.length ? state.apps[0]._k : null;
    saveDraft();
    if (state.selected) select(state.selected);
    else showEmpty();
  }

  function resetToFile() {
    if (!window.confirm("Discard the local draft and reload the apps currently in data/apps.js?")) return;
    try { localStorage.removeItem(DRAFT_KEY); } catch (e) {}
    state.apps = fileApps.map(function (a) { return normalize(JSON.parse(JSON.stringify(a))); });
    state.selected = state.apps.length ? state.apps[0]._k : null;
    $("#save-state").textContent = "nothing is uploaded";
    $("#save-state").classList.remove("is-dirty");
    if (state.selected) select(state.selected);
    else showEmpty();
  }

  /* -------------------------------------------------------
     Drag & drop
     ------------------------------------------------------- */
  function setupDrop(wrapId, onFile) {
    var wrap = $(wrapId);
    if (!wrap) return;

    ["dragenter", "dragover"].forEach(function (ev) {
      wrap.addEventListener(ev, function (e) {
        e.preventDefault();
        e.stopPropagation();
        wrap.classList.add("is-over");
      });
    });

    ["dragleave", "dragend", "drop"].forEach(function (ev) {
      wrap.addEventListener(ev, function (e) {
        e.preventDefault();
        e.stopPropagation();
        if (ev !== "drop") wrap.classList.remove("is-over");
      });
    });

    wrap.addEventListener("drop", function (e) {
      wrap.classList.remove("is-over");
      var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
      if (!f) return;
      onFile(f);
    });
  }

  function handleApkDrop(file) {
    if (!/\.apk$/i.test(file.name)) {
      window.alert("That is not an .apk file.");
      return;
    }
    $("#f-apk").value = "apks/" + file.name;
    $("#f-size").value = fmtSize(file.size);

    if (!$("#f-name").value.trim()) {
      $("#f-name").value = titleCase(file.name.replace(/\.apk$/i, ""));
    }
    if (!$("#f-id").value.trim()) {
      $("#f-id").value = slug(file.name.replace(/\.apk$/i, ""));
    }
    if (!$("#f-package").value.trim()) {
      $("#f-package").value = "science.eman." + ($("#f-id").value || "app").replace(/-/g, "");
    }
    onFormInput();
  }

  function handleIconDrop(file) {
    if (!/\.(png|jpe?g|webp|svg)$/i.test(file.name)) {
      window.alert("Drop a png, jpg, webp or svg.");
      return;
    }
    $("#f-icon").value = "icons/" + file.name;
    onFormInput();
  }

  /* -------------------------------------------------------
     Wiring
     ------------------------------------------------------- */
  function bind() {
    $("#app-list").addEventListener("click", function (e) {
      var btn = e.target.closest("[data-k]");
      if (btn) select(btn.getAttribute("data-k"));
    });

    $("#btn-new").addEventListener("click", addApp);
    $("#btn-new-2").addEventListener("click", addApp);
    $("#btn-duplicate").addEventListener("click", duplicateApp);
    $("#btn-delete").addEventListener("click", deleteApp);
    $("#btn-move-up").addEventListener("click", function () { move(-1); });
    $("#btn-move-down").addEventListener("click", function () { move(1); });

    $("#editor").addEventListener("input", onFormInput);
    $("#editor").addEventListener("change", onFormInput);

    $("#btn-export").addEventListener("click", openExport);
    $("#btn-close-dialog").addEventListener("click", function () { $("#export-dialog").close(); });
    $("#btn-download").addEventListener("click", download);

    $("#btn-copy").addEventListener("click", function () {
      var text = $("#export-code").textContent;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          $("#btn-copy").textContent = "Copied";
          setTimeout(function () { $("#btn-copy").textContent = "Copy"; }, 1600);
        }, function () {
          window.alert("Copy failed — use Download instead.");
        });
      } else {
        window.alert("Clipboard is not available — use Download instead.");
      }
    });

    $("#btn-import").addEventListener("click", function () { $("#file-import").click(); });
    $("#file-import").addEventListener("change", function (e) {
      var f = e.target.files && e.target.files[0];
      if (!f) return;
      var reader = new FileReader();
      reader.onload = function () { importText(String(reader.result)); };
      reader.readAsText(f);
      e.target.value = "";
    });

    $("#btn-reset").addEventListener("click", resetToFile);

    $("#export-dialog").addEventListener("click", function (e) {
      if (e.target === this) this.close();
    });

    setupDrop("#drop-apk", handleApkDrop);
    setupDrop("#drop-icon", handleIconDrop);
  }

  /* -------------------------------------------------------
     Boot
     ------------------------------------------------------- */
  function boot() {
    fileApps = (window.STORE_APPS || []).map(normalize);

    var draft = readDraft();
    if (draft) {
      state.apps = draft;
      $("#save-state").textContent = "restored local draft";
      $("#save-state").classList.add("is-dirty");
    } else {
      state.apps = fileApps.map(function (a) { return normalize(JSON.parse(JSON.stringify(a))); });
    }

    state.selected = state.apps.length ? state.apps[0]._k : null;

    bind();
    renderList();
    renderHealth();
    renderIssues();

    if (state.selected) select(state.selected, false);
    else showEmpty();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
