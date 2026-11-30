/* =========================================================
   APP CATALOG
   ---------------------------------------------------------
   This is the ONLY file you edit to add or update an app.
   It is plain JavaScript (not JSON) so the store also works
   when you open index.html directly from disk.

   RIGHT NOW THERE IS ONE PLACEHOLDER APP.
   Replace the block below with your first real app, or copy
   it to add more.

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
    id: "test-app",
    name: "Test App",
    tagline: "Placeholder entry — replace this with your first real app.",
    developer: "Eman Science",
    category: "Apps",
    description: [
      "This is a placeholder so the store has something to show. It is not a real app and its download link points at an APK that does not exist yet.",
      "To make it real: change the name, description, version and size, drop your APK into apks/, then point the apk field at it."
    ],
    whatsNew: "• First build",
    version: "1.0",
    updated: "2026-11-30",
    size: "1 MB",
    minAndroid: "8.0",
    package: "science.eman.testapp",
    downloads: "0",
    rating: 0,
    ratingCount: 0,
    icon: "",
    screenshots: [],
    apk: "apks/test-app.apk",
    featured: true,
    tags: ["Placeholder"]
  }

];
