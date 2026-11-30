# Put your APK files here

Every `.apk` you want to distribute goes in this folder.

Then point to it from `data/apps.js`:

```js
apk: "apks/orbit-dash.apk",
```

Keep the file name simple — lowercase, no spaces. Good: `orbit-dash.apk`.
Bad: `Orbit Dash (final) v2.apk`.

Size warning: Android browsers will happily download a 500 MB APK, but slow
connections make people give up. If a game is over ~100 MB, consider splitting
the download or trimming assets first.
