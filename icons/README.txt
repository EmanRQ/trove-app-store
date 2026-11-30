# App icons

Drop each app icon here as a square PNG (512 x 512 is ideal) and point to it
from `data/apps.js`:

```js
icon: "icons/orbit-dash.png",
```

If you leave `icon: ""` the store draws a colored tile with the app's first
letter instead — that looks fine and needs zero files, so you can ship first
and add real icons later.

If a path is wrong the letter tile is used automatically, so nothing breaks.
