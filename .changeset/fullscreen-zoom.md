---
"@dskripchenko/embed": minor
---

Pan and zoom in full screen for static pictures — `<dsk-diagram>` and the page shown in `<dsk-drawio>`. The picture opens fitted to the screen (a small one enlarged at most twice); the wheel, a trackpad pinch or two fingers zoom around the pointer, a drag moves it, a double click zooms in; controls bottom right (−, the zoom in percent, +, "fit", "100%") and the keys `+` `−` `0` `1` and the arrows. Escape still leaves full screen, and the picture comes back as it was. The zoom is a CSS transform on a wrapper, so an SVG stays sharp; the controls follow the theme and are not printed. The full-screen background (and the selected draw.io page tab) now takes the kit's `--uid-surface-base` and turns dark with the dark theme; a draw.io page keeps white paper.
