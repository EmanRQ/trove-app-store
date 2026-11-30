# Trove — app store for eman.science

A self-hosted, Play Store–style download page for your own Android apps.
No accounts, no Google fees, no build tools. Plain HTML, CSS and JavaScript.

Clients open a link, browse your apps, tap **Install**, and the APK downloads
straight to their phone.

---

## Name & logo

The store is called **Trove** — "every app I make, in one place."

| File | What it is |
|---|---|
| `assets/logo.svg` | Primary mark: a bold **T** in the eman.science violet gradient (transparent background, 200×130) |
| `assets/icon.svg` | Square app icon: violet gradient tile with a white T (64×64) — used as the favicon |

The mark is drawn with the same 18-unit rounded strokes and the same gradient
stops (`#6d28d9 → #8b5cf6 → #a78bfa`) as the parent `eman.science` "ER" logo,
so the two read as a family.

**To rename the store**, change it in four places:
`index.html` (`<title>`, `.brand` text, `.site-foot`), `assets/app.js`
(the two `document.title` lines), and this README. Nothing else references it.

---

## What's in here

```
My Playstore/
├── index.html            the storefront
├── admin.html            dev panel — catalog editor + apps.js exporter
├── assets/
│   ├── logo.svg          the T mark (header)
│   ├── icon.svg          square icon (favicon)
│   ├── style.css         store styling
│   ├── app.js            search, categories, detail pages, install flow
│   ├── admin.css         dev panel styling
│   └── admin.js          dev panel logic
├── data/
│   └── apps.js           ← YOUR CATALOG. edit only this file.
├── apks/                 put .apk files here
├── icons/                put app icons here (optional)
└── screenshots/          put screenshots here (optional)
```

Everything uses **relative paths**, so the folder works whether it lives at
`eman.science/store/`, `eman.science/apps/`, or a subdomain root.

---

## Theme

Colours are copied from the main eman.science stylesheet
(`/assets/app.css` — "Obsidian & Cyber Violet"), so the store looks like a
section of the same site rather than a separate product.

| Token | Value | Used for |
|---|---|---|
| `--bg` | `#09090b` | page background |
| `--surface` | `#141418` | cards, hero, sheet |
| `--surface-2` | `#18181d` | icon tiles, chips |
| `--border` | `#27272a` | hairlines |
| `--fg` | `#f4f4f5` | headings, primary text |
| `--fg-dim` | `#a1a1aa` | body text |
| `--fg-mute` | `#8a8a94` | mono labels, meta |
| `--accent` | `#7c3aed` | buttons, focus ring |
| `--accent-hi` | `#a78bfa` | hover, links, active chips |
| `--grad` | `linear-gradient(100deg,#7c3aed,#a78bfa)` | app-name text |

It is **dark-only on purpose** — the parent site has no light mode. All tokens
live at the top of `assets/style.css`; change them there, not in components.

If the parent palette ever changes, update the token block in
`assets/style.css` to match and nothing else needs touching.

---

## Test it locally

Double-click `index.html`. That alone works — the catalog is loaded as a
script, not fetched, so there is no CORS problem on `file://`.

For a more accurate test (and to try APK downloads), serve the folder:

```powershell
cd "C:\Users\Eman\Desktop\My Playstore"
py -m http.server 8099
```

Then open <http://localhost:8099>.

> `python` is not on PATH on this machine — use `py`.

---

## Add or update an app

Open `data/apps.js` and edit the array. One entry looks like this:

```js
{
  id: "orbit-dash",                     // unique, no spaces
  name: "Orbit Dash",
  tagline: "One line that sells the app.",
  developer: "Eman Science",
  category: "Games",                    // becomes a filter chip
  description: [
    "First paragraph.",
    "Second paragraph."
  ],
  whatsNew: "• Something new\n• Bug fixes",
  version: "1.4.2",
  updated: "2026-11-18",                // YYYY-MM-DD
  size: "38 MB",
  minAndroid: "8.0",
  package: "science.eman.orbitdash",
  downloads: "2K+",
  rating: 4.7,
  ratingCount: 214,
  icon: "",                             // "" = auto letter tile
  screenshots: [],
  apk: "apks/orbit-dash.apk",
  featured: true,                       // shows in the big banner
  tags: ["Arcade", "Offline"]
}
```

Only `id`, `name`, `category`, `size`, `version`, `updated` and `apk` really
matter. Everything else has a sensible default.

**To publish a new version:** overwrite the `.apk` file, then bump `version`
and `updated`. That's it.

---

## Dev panel — `admin.html`

There is a catalog editor at **`admin.html`**. Open it the same way you open
the store (double-click, or `http://localhost:8099/admin.html`).

It is a **local generator, not a remote admin**. It has no backend and no login,
because it has nothing to log in to: it never writes to the server. It edits the
catalog in your browser and hands you a finished `data/apps.js` to drop in.

**What it does**

- add, edit, duplicate, delete and reorder apps
- live preview of the hero banner and list row as you type
- validation: required fields, ID format, duplicate IDs, `.apk` paths, rating range
- **drag an `.apk` onto the APK field** — it fills the path and reads the real
  file size, and suggests an ID/package from the filename
- **drag a `.png` onto the icon field** — fills the icon path
- `Import apps.js…` to load an existing file and edit it
- autosaves a draft to this browser's `localStorage`, so a refresh loses nothing
- `Generate apps.js` shows the file, with Copy and Download

**Workflow**

1. Edit in the panel.
2. `Generate apps.js` → **Download**.
3. Replace `data/apps.js` in the project with the downloaded file.
4. Put the APK in `apks/` and the icon in `icons/` on the server.
5. Reload the store.

**Notes**

- The draft lives in *your* browser. On another machine the panel opens with the
  apps from `data/apps.js` instead — that is expected.
- `Discard local draft` throws the draft away and reloads the file.
- Export is blocked while any app has a validation error, so you cannot generate
  a broken catalog.
- If you do deploy `admin.html`, it is harmless (it cannot change anything), but
  it carries `<meta name="robots" content="noindex">`. Nothing on the public
  store links to it.

---

## How the install flow behaves

1. First time someone taps **Install**, a sheet explains the Android
   "install from unknown sources" prompt.
2. They tap **Download APK** — the file downloads.
3. They open it and tap **Install**.

After the first time, the sheet is skipped and the download starts immediately
(remembered in `localStorage`).

The home page also detects iPhone visitors and tells them the apps are
Android-only, instead of letting them tap a download that cannot work.

---

## iPhone reality check

iOS does **not** allow `.ipa` downloads from a website. If clients with
iPhones matter, the options are TestFlight (needs a $99/yr Apple Developer
account) or shipping the app as a PWA. This folder only handles Android.

---

## Going live (for the web session)

Copy the whole folder to the server, e.g.:

```
/home/eman/sites/eman.science/store/
```

Then it is live at `https://eman.science/store/`.

Two server-side notes:

- Serve `.apk` with the correct MIME type or browsers may try to render it.
  In nginx:
  ```nginx
  types { application/vnd.android.package-archive apk; }
  ```
- If APKs are large, make sure the upload/proxy limit is above the file size
  (`client_max_body_size` in nginx, or the Cloudflare Tunnel limits).

---

## Things this deliberately does not do

- **No ratings from real users.** `rating` / `ratingCount` are static numbers
  you set. There is no backend to collect reviews.
- **No install tracking.** It cannot know if someone actually installed the app.
- **No auto-update.** Android will not check back for a newer APK — users have
  to revisit the page. An in-app update check is a separate job.
- **No code signing checks.** A new APK must be signed with the **same key** as
  the previous version, or Android refuses to update over it.

---

*Fork of nothing, dependency of nothing. Edit `data/apps.js`, refresh.*
