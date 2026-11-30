/* =========================================================
   APP CATALOG
   ---------------------------------------------------------
   This is the ONLY file you edit to add or update an app.
   It is plain JavaScript (not JSON) so the store also works
   when you open index.html directly from disk.

   ADDING A NEW APP
   1. Copy one block below and change the values.
   2. Drop your APK in  apks/  and point "apk" at it.
   3. Drop the icon in  icons/  and point "icon" at it
      (leave "icon": "" to get an automatic letter tile).
   4. Save and refresh.

   REQUIRED : id, name, category, size, version, updated, apk
   OPTIONAL : everything else
   ========================================================= */

window.STORE_APPS = [

  {
    id: "orbit-dash",
    name: "Orbit Dash",
    tagline: "A one-thumb gravity runner set in a collapsing star system.",
    developer: "Eman Science",
    category: "Games",
    description: [
      "Orbit Dash is an arcade runner where you slingshot a probe between collapsing orbits. Tap to jump, hold to lock onto a gravity well, and chain perfect landings to keep your combo alive.",
      "Every run reshuffles the system, so no two attempts play the same. Beat your own record or chase the daily seed against the leaderboard."
    ],
    whatsNew: "• New sector: Crimson Belt\n• Fixed a rare crash on pause/resume\n• Smoother 120 Hz animation",
    version: "1.4.2",
    updated: "2026-11-18",
    size: "38 MB",
    minAndroid: "8.0",
    package: "science.eman.orbitdash",
    downloads: "2K+",
    rating: 4.7,
    ratingCount: 214,
    icon: "",
    screenshots: [],
    apk: "apks/orbit-dash.apk",
    featured: true,
    tags: ["Arcade", "Runner", "Offline", "No ads"]
  },

  {
    id: "pixel-notes",
    name: "Pixel Notes",
    tagline: "Fast, offline notes with markdown and instant search.",
    developer: "Eman Science",
    category: "Productivity",
    description: [
      "Pixel Notes opens in under a second and saves as you type. Write in plain text or markdown, tag notes, and find anything instantly — even with thousands of entries.",
      "Everything stays on your device. No account, no sync server, no tracking."
    ],
    whatsNew: "• Markdown preview improvements\n• Export notes as .md\n• New quick-capture widget",
    version: "2.0.1",
    updated: "2026-11-09",
    size: "12 MB",
    minAndroid: "7.0",
    package: "science.eman.pixelnotes",
    downloads: "5K+",
    rating: 4.5,
    ratingCount: 489,
    icon: "",
    screenshots: [],
    apk: "apks/pixel-notes.apk",
    featured: false,
    tags: ["Notes", "Markdown", "Offline", "Privacy"]
  },

  {
    id: "qr-toolkit",
    name: "QR Toolkit",
    tagline: "Scan, generate and batch-export QR codes without ads.",
    developer: "Eman Science",
    category: "Tools",
    description: [
      "A clean QR utility with no ads and no watermarks. Scan from camera or image, generate codes for links, text, Wi-Fi and contact cards, then export as PNG or SVG.",
      "Works fully offline — nothing you scan ever leaves your phone."
    ],
    whatsNew: "• Batch export to SVG\n• Wi-Fi QR generator\n• Better low-light scanning",
    version: "1.1.0",
    updated: "2026-11-21",
    size: "9 MB",
    minAndroid: "8.0",
    package: "science.eman.qrtoolkit",
    downloads: "3K+",
    rating: 4.8,
    ratingCount: 321,
    icon: "",
    screenshots: [],
    apk: "apks/qr-toolkit.apk",
    featured: false,
    tags: ["Utility", "QR", "Offline", "No ads"]
  },

  {
    id: "skyfall-runner",
    name: "Skyfall Runner",
    tagline: "Endless rooftop parkour at terminal velocity.",
    developer: "Eman Science",
    category: "Games",
    description: [
      "Leap between rooftops as a city collapses beneath you. Wall-run, slide and grapple across handcrafted districts that get faster the longer you survive.",
      "Designed for short sessions: one run is usually under three minutes."
    ],
    whatsNew: "• Added grapple mechanic\n• Rebalanced difficulty curve\n• New soundtrack track",
    version: "0.9.7",
    updated: "2026-11-02",
    size: "64 MB",
    minAndroid: "9.0",
    package: "science.eman.skyfall",
    downloads: "800+",
    rating: 4.2,
    ratingCount: 96,
    icon: "",
    screenshots: [],
    apk: "apks/skyfall-runner.apk",
    featured: false,
    tags: ["Parkour", "Endless", "3D"]
  },

  {
    id: "focus-timer",
    name: "Focus Timer",
    tagline: "Pomodoro that respects your attention and your battery.",
    developer: "Eman Science",
    category: "Productivity",
    description: [
      "A minimal focus timer built around 25/5 cycles. Set a task, start the clock, and the app fades into the background — no popups, no nagging.",
      "Daily and weekly stats show where your focus actually went."
    ],
    whatsNew: "• Weekly focus report\n• Custom cycle lengths\n• Fixed notification timing",
    version: "1.6.3",
    updated: "2026-10-28",
    size: "7 MB",
    minAndroid: "7.0",
    package: "science.eman.focustimer",
    downloads: "1K+",
    rating: 4.6,
    ratingCount: 158,
    icon: "",
    screenshots: [],
    apk: "apks/focus-timer.apk",
    featured: false,
    tags: ["Pomodoro", "Focus", "Minimal"]
  },

  {
    id: "tally-counter",
    name: "Tally Counter",
    tagline: "Tap to count anything. Huge buttons, zero clutter.",
    developer: "Eman Science",
    category: "Tools",
    description: [
      "A no-frills counter for stock, reps, laps or anything you need to tally. Giant tap targets, haptic feedback, and named counters you can reset with a long press.",
      "Keeps counting even if your screen turns off."
    ],
    whatsNew: "• Multiple counters on one screen\n• Haptic intensity setting\n• Bug fixes",
    version: "1.0.4",
    updated: "2026-10-15",
    size: "5 MB",
    minAndroid: "7.0",
    package: "science.eman.tally",
    downloads: "900+",
    rating: 4.4,
    ratingCount: 73,
    icon: "",
    screenshots: [],
    apk: "apks/tally-counter.apk",
    featured: false,
    tags: ["Utility", "Counter", "Minimal"]
  }

];
