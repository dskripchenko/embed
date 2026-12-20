---
'@dskripchenko/embed': minor
---

`<dsk-sheet>`: a full-screen button (`fullscreen="false"` removes it), a `width` attribute and a handle in the bottom right corner to drag the table wider and taller. Full screen now takes the page's theme: its background was the token `--uid-surface`, which the kit does not have, so a dark page got a white screen around a dark diagram. It is `--uid-surface-base` now, in `fullscreen.css` and for the tabs of `<dsk-drawio>`.

The focus ring of the kit's controls no longer doubles: the loader's rule for `:focus-visible` claimed zero specificity but tied with a component's own `outline: none`, so a focused tags input had a ring on the field inside the ring of its frame. It is wrapped in `:where()` now.
