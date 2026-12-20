# @dskripchenko/embed

## 1.24.2

### Patch Changes

- 8a0ab59: Dependencies: `@dskripchenko/markdown-editor` 0.9.0 → 0.11.1, `@dskripchenko/syntax` 0.4.1 → 0.6.1, `@dskripchenko/wysiwyg` 0.13.0 → 0.16.2.

## 1.24.1

### Patch Changes

- 6f77ef9: `@dskripchenko/diagrams` 1.5.1: a Structurizr group is drawn as a frame with its name around its elements, and a deployment view takes its environment by identifier.

## 1.24.0

### Minor Changes

- df7eb2b: `<dsk-diagram view="…">` draws one view of a Structurizr workspace, by its key or title (the first view when omitted). The diagrams package is 1.5.0, which reads the whole workspace: hierarchical identifiers, dynamic, deployment, filtered and custom views, `include` and `exclude` expressions, colours and shapes from `styles`, and the relationships Structurizr implies. A source with a one-line `{ … }` block is now an error, as it is in Structurizr (the styles in it used to be dropped silently).
  
  The "fit" button of the zoom controls in full screen, and in the flow, BPMN and DMN editors, has its own icon (a locator) and no longer repeats the corner brackets of the full-screen button beside it. Pinned: `@dskripchenko/bpmn` 0.4.3, `@dskripchenko/flow` 1.5.3, `@dskripchenko/drawio` 0.1.1, `@dskripchenko/math` 0.1.1, `@dskripchenko/openapi` 1.3.2.

### Patch Changes

- 0541a8d: The full-screen button is in the bottom right corner of every widget (it was top right for diagrams and draw.io, top left for flows, boards and BPMN/DMN, bottom right for references and the sheet). The board's map and zoom and the BPMN and DMN zoom move aside for it, and so does the picture zoom in full screen. In full screen the button stays on the screen when a long reference is scrolled.

## 1.23.0

### Minor Changes

- 43a858a: Pan and zoom in full screen for static pictures — `<dsk-diagram>` and the page shown in `<dsk-drawio>`. The picture opens fitted to the screen (a small one enlarged at most twice); the wheel, a trackpad pinch or two fingers zoom around the pointer, a drag moves it, a double click zooms in; controls bottom right (−, the zoom in percent, +, "fit", "100%") and the keys `+` `−` `0` `1` and the arrows. Escape still leaves full screen, and the picture comes back as it was. The zoom is a CSS transform on a wrapper, so an SVG stays sharp; the controls follow the theme and are not printed. The full-screen background (and the selected draw.io page tab) now takes the kit's `--uid-surface-base` and turns dark with the dark theme; a draw.io page keeps white paper.
- 43a858a: `<dsk-kanban uploads>`: pictures pasted, dropped or attached into a card's description are stored by the host. Each is a `dsk:upload` event with `{ file, resolve, reject }`; the host stores the `File` and calls `resolve({ url, name? })` or `reject(message)` — the first call counts, and no answer within 60 s is an error. It takes effect with a kit whose `UidKanban` has the `uploadImage` prop; an older kit is given nothing it does not know.
- 43a858a: The kit is `@dskripchenko/ui` 1.68.0 and the board is `@dskripchenko/board` 0.4.0. `<dsk-calendar>` events take a colour (`{color: pink}` or `{color: #3a7}`, a row of swatches in the builder). `<dsk-kanban>` has lanes, links in cards turn into anchors, and pictures pasted or dropped into a card description go through `uploads`. `<dsk-board>` shows quick-connect dots on a selected object: a click adds a connected copy, Ctrl+Z reverts it.
- 4a626b2: `<dsk-sheet>`: a full-screen button (`fullscreen="false"` removes it), a `width` attribute and a handle in the bottom right corner to drag the table wider and taller. Full screen now takes the page's theme: its background was the token `--uid-surface`, which the kit does not have, so a dark page got a white screen around a dark diagram. It is `--uid-surface-base` now, in `fullscreen.css` and for the tabs of `<dsk-drawio>`.
  
  The focus ring of the kit's controls no longer doubles: the loader's rule for `:focus-visible` claimed zero specificity but tied with a component's own `outline: none`, so a focused tags input had a ring on the field inside the ring of its frame. It is wrapped in `:where()` now.

## 1.22.0

### Minor Changes

- cf4c5c1: `<dsk-sheet>` and ```` ```sheet ```` blocks: spreadsheets through `@dskripchenko/sheet` (formulas, number formats, conditional formats, validation, charts). A read-only view, an editor (`editable`, with `name` for a form and `toXlsx()` / `toCsv()`), or a workbook edited by several people at once (`sheet-url`). `src` opens an `.xlsx` file, a workbook as JSON, or CSV; what it is is read from the bytes. New plugin and bundle `sheet`.

## 1.21.1

### Patch Changes

- c37f658: Built with Vite 8.4.4 (was 8.3.5); the published files and their exports are unchanged. CI now also runs on Node 26 and checks the package with publint and arethetypeswrong.

## 1.21.0

### Minor Changes

- 7ecc4ad: The kit 1.47.2 inside: in `<dsk-markdown>` and `<dsk-markdown-editor>` a link or picture destination in angle brackets, as CommonMark allows — `[text](<my notes/plan.md>)` — is the address inside the brackets, spaces and all. Before, the brackets went into the address and a destination with a space was no link at all. The loader's light-theme fallback is written without the kit's comments; with the kit's newer tokens the loader's budget is 10.5 KB gzipped (was 10 KB).

## 1.20.0

### Minor Changes

- 286e9f1: `<dsk-markdown-editor>` edits task lists (`- [ ]` / `- [x]`) as lists with boxes to tick — a click ticks a box, `[ ] ` or `[x] ` typed at the start of an item makes a task — instead of keeping them as a block of Markdown: `@dskripchenko/markdown-editor` 0.9.0 and `@dskripchenko/wysiwyg` 0.13.0.

## 1.19.0

### Minor Changes

- 478380a: The kit 1.29.0 inside: in `<dsk-markdown>` an embedded picture `![[picture.png|300]]` (or `|300x200`) takes that size, and every embedded picture carries its name in `data-embed` (class `uid-markdown__embed-image`) for a host to find the file by name; an embed of a note or a video gets `data-size`.

## 1.18.0

### Minor Changes

- 14fa60f: `![[note]]` embeds in `<dsk-markdown>` (for the page to fill) and kept through `<dsk-markdown-editor>`'s visual mode. Runtime: ui 1.28.0, wysiwyg 0.12.0, markdown-editor 0.8.1.

## 1.17.0

### Minor Changes

- 50a7bc5: `#tags` and a document's properties (its YAML front matter, as a table) in `<dsk-markdown>`; tags kept through `<dsk-markdown-editor>`'s visual mode, the front matter as written. Runtime: ui 1.27.0, wysiwyg 0.11.0, markdown-editor 0.8.0, syntax 0.4.1.

## 1.16.0

### Minor Changes

- 613832b: TeX math and `==highlights==`: `<dsk-markdown>` draws `$…$`, `$$…$$` and ```math as MathML, `<dsk-markdown-editor>` shows formulas in the visual mode and highlights them in the source. `@dskripchenko/math` 0.1.0 joins the runtime's import map. Runtime: ui 1.26.1, wysiwyg 0.10.1, markdown-editor 0.7.0, syntax 0.4.0. The attribute schemas are written in short forms (the loader stays under 10 KB).

## 1.15.0

### Minor Changes

- 0507446: `<dsk-markdown-editor>` takes a `saveImage` function property: pictures pasted, dropped or chosen with the image button are saved by the page and written as Markdown. Runtime: markdown-editor 0.6.0.

## 1.14.0

### Minor Changes

- ea8bd77: `<dsk-markdown-editor>` takes a `linkSuggest` function property: suggestions for `[[` links. Runtime: ui 1.25.0 (`[[wikilinks]]` in the preview), wysiwyg 0.9.0, markdown-editor 0.5.0, syntax 0.3.4.

## 1.13.1

### Patch Changes

- 16a26b3: Runtime: `@dskripchenko/syntax` 0.3.3 — Markdown highlighted more fully (links in parts, badges, quotes, references, tables, inline HTML, front matter) in code blocks and the Markdown editor's source.

## 1.13.0

### Minor Changes

- 0e2b9b0: Runtime: `@dskripchenko/markdown-editor` 0.4.0 — the Markdown mode of `<dsk-markdown-editor>` is highlighted; `@dskripchenko/wysiwyg` 0.8.1 and `@dskripchenko/ui` 1.24.1 — a document edited in the visual mode keeps its wrapped lines and its tight lists when written back (a wrapped list item no longer becomes a loose list with blank lines).

## 1.12.0

### Minor Changes

- e580ab3: Runtime: `@dskripchenko/ui` 1.24.0, `@dskripchenko/wysiwyg` 0.8.0, `@dskripchenko/openapi` 1.3.1, `@dskripchenko/markdown-editor` 0.3.1 — code in documents, the editor and API sources is highlighted by `@dskripchenko/syntax` 0.3.2: some 35 languages and formats instead of 17. The import map gains `@dskripchenko/syntax` (the kit and the editor import it); a page that writes its own map adds that entry. The bundles grow by about 8 KB gzipped.

## 1.11.0

### Minor Changes

- 31c49d7: `<dsk-markdown-editor toolbar-target="#bar" mode-switch="false">`: the visual mode's toolbar in the page's own element, and no mode buttons when the page switches modes itself through `mode` (markdown-editor 0.3, wysiwyg 0.7).

## 1.10.2

### Patch Changes

- 21bec70: Print forms a page prepared itself (`await DskEmbed.print.prepare()`) stay through `beforeprint` / `afterprint`: a print to PDF fires those events too, and the automatic handling took the forms away and rebuilt them too late, so the live widgets were printed.

## 1.10.1

### Patch Changes

- 66dbcd5: `DskEmbed.print.prepare()` waits (up to ten seconds) for the widgets in its scope that are still drawing — an element loading, a markdown block not mounted yet — before it builds the print forms, so it can be called the moment the content is on the page. The printer is set up when any plugin with Vue loads, not only with the first print form.

## 1.10.0

### Minor Changes

- 9a4791a: Print: every element on paper as a document. `DskEmbed.print.prepare(root?)` puts each widget's static print form in its place and resolves with the function that takes them away; the browser's own print does both through `beforeprint`/`afterprint`. BPMN/DMN print the whole diagram (DMN with its decision tables), draw.io every page with its name, flows and boards whole (elements and blocks), the OpenAPI reference and operation their static print views, video its poster, address and chapters, audio its playlist; full-screen buttons and the kit's controls stay off paper, scroll boxes give way. Uses @dskripchenko/openapi 1.3 and @dskripchenko/ui 1.23.1.

## 1.9.0

### Minor Changes

- 70a370f: `<dsk-markdown-editor>`: editing over Markdown (@dskripchenko/markdown-editor 0.2.1) — a visual mode with every registered block renderer live, the Markdown itself, and the two side by side; the value is Markdown, relative pictures from `image-base` saved back relative; `mode`, `modes`, bound inputs, `focus()`, `insert()`, `dsk:modechange`. Part of the editor plugin.

## 1.8.0

### Minor Changes

- 862c151: Markdown: a ```video or ```audio block's relative paths — `src`, sources, tracks, `poster`, `thumbnails` — resolve against the markdown's `image-base`, as its images do. A block takes `preload: none | metadata | auto`. Task lists (`- [ ]` / `- [x]`) render as checkboxes. Runtime: @dskripchenko/ui 1.22.0, @dskripchenko/diagrams 1.3.4 (edge labels and lines no longer cover frame titles).

## 1.7.0

### Minor Changes

- 6656bb8: The kit 1.21 and the editor 0.6. Boards and calendars: a column's real total and WIP mark, assignee and due date on cards, per-event editability and resizing in the month grid. `<dsk-editor>` in Markdown mode writes Markdown that converts back to the same document (code spans, escapes, link titles, nested lists, table alignment).

## 1.6.0

### Minor Changes

- 12996b1: The kanban and the calendar now come from the kit (`UidKanban`, `UidEventCalendar` in @dskripchenko/ui 1.20), the markup format and behaviour unchanged; their plugins shrink to about 1.5 KB. Their classes follow the kit: `uid-kanban__…` and `uid-event-calendar__…` instead of `dsk-kanban__…` and `dsk-cal__…` — update custom CSS that targeted the old ones. Diagrams 1.3.3: edges pass nodes without cutting their corners, frame titles are drawn above the edges.

## 1.5.3

### Patch Changes

- 3636ada: Diagrams 1.3.2: edges between clusters no longer loop around the frames.

## 1.5.2

### Patch Changes

- 9977f1e: Diagrams 1.3.1 and BPMN 0.4.1: left-to-right DOT/Mermaid clusters follow one another, Structurizr `autolayout` follows the relationships, Wardley labels stay inside the map, DMN auto-layout detours no longer run under neighbouring inputs.

## 1.5.1

### Patch Changes

- 33e1d06: `<dsk-calendar>`: the markup's `view:` and `date:` settings apply once the markup has loaded (from `src` or the element's body) — they were read before it arrived, so the calendar opened on today's month. The `view` / `date` attributes still win, and a reader who has already moved stays where they are.

## 1.5.0

### Minor Changes

- f10ef05: `<dsk-kanban>` and `<dsk-calendar>`, with ```` ```kanban ```` and ```` ```calendar ```` blocks. Both are written as markup in the element's body (or `src`): a kanban board — columns with WIP limits, swimlanes, cards with tags, priority, assignee, due date and a description; a calendar — dates, ranges, times and repeats in words (an RRULE subset, or `{rrule: …}`), shown by day, week, month, year or as an agenda. With `editable`, cards and events are dragged, edited in a panel (the calendar's event builder puts repeats together from choices; one occurrence of a series can be changed on its own), and the markup has a source tab; each edit rewrites only its own lines and is reported as `dsk:change` with the new source. `locked` / `lockable` and `dsk:lock` give a lock the host keeps. Elements now mark themselves `data-dsk`, and the base styles select them by it. Runtime: @dskripchenko/ui 1.18.1.

## 1.4.1

### Patch Changes

- 51df863: Runtime: @dskripchenko/board 0.3.0 — workshop templates (event storming, customer journey map, user story map, retrospective) in the board editor's Templates button.

## 1.4.0 — 2026-10-31

### Added
- **More diagram syntaxes**: `<dsk-diagram>` and blocks draw PlantUML
  (```` ```plantuml ````, ```` ```puml ````), Graphviz DOT (```` ```dot ````,
  ```` ```graphviz ````), D2, DBML, Structurizr DSL and Wardley maps
  (@dskripchenko/diagrams 1.3.0); `syntax` names the syntax when it is not
  recognised from the source.
- **`<dsk-bpmn>` and `<dsk-dmn>`** (new `bpmn` plugin, @dskripchenko/bpmn
  0.4.0): BPMN 2.0 processes and DMN decisions as laid out in their modeler —
  a view with pan, zoom, highlight and clicks, or with `editable` the editor
  (`name` keeps the XML in a form field). ```` ```bpmn ```` and
  ```` ```dmn ```` blocks draw the diagram (and DMN decision tables).
- **`<dsk-drawio>`** (new `drawio` plugin, @dskripchenko/drawio 0.1.0):
  draw.io files — compressed or plain pages, `.drawio.svg` — with page tabs;
  ```` ```drawio ```` blocks. No Vue.
- **`<dsk-asyncapi>`** and ```` ```asyncapi ```` blocks: AsyncAPI 2.x / 3.0
  references (@dskripchenko/openapi 1.2.0).
- Per-plugin bundles `bundles/bpmn.js` and `bundles/drawio.js`.
- The new elements in the base styles: block boxes, hidden source before the
  upgrade, loading placeholders, full screen (BPMN / DMN fill the screen,
  AsyncAPI follows `--dsk-openapi-height`), and draw.io page tabs.

### Changed
- Runtime: @dskripchenko/ui 1.17.0, diagrams 1.3.0, flow 1.2.0 (EPC, DFD
  and IDEF0 notations), openapi 1.2.0; bpmn 0.4.0 and drawio 0.1.0 added to
  the import map.

## 1.3.0 — 2026-10-30

### Added
- **Per-plugin bundles** — `dist/bundles/<plugin>.js` (`media`, `diagram`,
  `openapi`, `flow`, `markdown`, `editor`, `board`): one plugin with Vue and
  the kit, defining only its elements and block languages. Several on a page
  share one `DskEmbed`: a bundle loaded later adds its plugins, and blocks of
  its languages in markdown and the editor start to draw.
- `DskEmbed.extend(plugins)` and `DskEmbed.plugins()`.

### Changed
- The bundles put each stylesheet in once by its own id (`tokens`,
  `themes`, `kit`, `openapi`, `flow`, `editor`, `board`) instead of one
  combined `kit` style.

## 1.2.0 — 2026-10-29

### Added
- **Full screen** for `<dsk-diagram>`, `<dsk-flow>`, `<dsk-board>` and
  `<dsk-openapi>`: a button on hover puts the element full screen (the
  Fullscreen API, or the whole window where it is not available); Escape or
  the button leaves. Flows and boards fit their content to the new size.
  `fullscreen="false"` hides the button; `enterFullscreen()`,
  `exitFullscreen()`, `fullscreen`, `dsk:fullscreen` `{ active }`.

## 1.1.0 — 2026-10-29

### Added
- **`<dsk-board>`** — an infinite whiteboard from
  [`@dskripchenko/board`](https://github.com/dskripchenko/board): a
  read-only view (`src`, the element's JSON, or the `board` property), an
  editor (`editable`, with a form input through `name`), or a shared board
  several people edit at once (`board-url`, the board's HTTP contract;
  `provider` for any other transport) with cursors, names and the board
  lock (`lockable`); `poll-interval` polls instead of long polling. Methods `fit`, `select`, `toPng`, `toSvg`, `undo`,
  `redo`; events `dsk:change`, `dsk:select`, `dsk:load`.
- **```board blocks** in markdown, the editor and `renderBlocks`: a
  read-only board from its JSON.

## 1.0.6 — 2026-10-28

### Added
- **`<dsk-openapi mode="editor">`** — the whole spec in openapi's visual
  editor: a tree of the document (info, servers, tags, security, paths and
  operations, schemas) and a form for the chosen part, with Source and
  Preview views; `view` picks the one to open with. Edits come out as
  `dsk:change` `{ source }` and through `value`. Block mode's constructor
  builds compact requests only; this is the constructor for a whole document.

## 1.0.5 — 2026-10-28

### Fixed
- **Ids of their own in every element.** Each element renders as its own Vue
  root, and `useId()` numbered from zero in each: two `<dsk-flow>` on a page
  shared one grid pattern id, so the second canvas drew the first one's grid
  and panning one moved the dots of both; arrow markers and form labels
  (`for` / `aria-*`) collided the same way. Each element's ids now carry a
  prefix of their own.

## 1.0.4 — 2026-10-28

### Fixed
- **An embedded OpenAPI reference no longer pulls the page while it scrolls**
  (openapi 1.1.3). In a box on a longer page whose top had scrolled past the
  window, the reference's navigation followed each section by scrolling the
  page back to its link, and scrolling jerked back and forth. The navigation
  and the search hits now scroll only their own list.

## 1.0.3 — 2026-10-26

### Changed
- **No icon library in the import map.** openapi 1.1.2, flow 1.1.1 and
  wysiwyg 0.5.3 bundle their icons, as the kit does since 1.16: the loader no
  longer maps `lucide-vue-next` (nor `@dskripchenko/ui/icons`) and the
  `dist/vendor/lucide-vue-next.js` file is gone. The build fails if a package
  imports icons at run time again.
- openapi 1.1.2: PDF of an operation on iPhone/iPad prints the operation, not
  the whole page; print margins hold when a dialog drops `@page`.

## 1.0.2 — 2026-10-26

### Changed
- `<dsk-flow>` runs `@dskripchenko/flow` 1.1.0: the `parallel` (regions and
  join), `timer`, `wait` and `any` node types, edge triggers (`trigger:
  'timer' | 'event'`) and the `unknown` / `compensated` statuses. The loader's
  import map, the fat bundle and the vendored icons follow.

## 1.0.1 — 2026-10-26

### Fixed
- `<dsk-editor>`: typing after a slash item chosen with Enter (or a block
  change from the toolbar) goes into the new block, not the previous
  paragraph — the loader's import map and the fat bundle now carry
  `@dskripchenko/wysiwyg` 0.5.2.

## 1.0.0 — 2026-10-26

First release.

- **Loader** `dist/embed.js` (≈ 9 KB gzipped): a classic script that writes
  the import map of the shared runtime — Vue 3.5.44, `@dskripchenko/ui`
  1.16.0, `wysiwyg` 0.5.1, `diagrams` 1.1.0, `openapi` 1.1.1, `flow` 1.0.2,
  pinned — composes with a page's own import map, defines the elements and
  `window.DskEmbed`, and fetches each plugin when its first element appears.
- **Fat bundle** `dist/embed.bundle.js` (≈ 563 KB gzipped): the same elements
  and API with everything inside, no import map.
- **Elements**: `<dsk-video>`, `<dsk-audio>`, `<dsk-diagram>`,
  `<dsk-openapi>` (reference, operation, block), `<dsk-flow>` (view with
  `poll-url` / `toggle-url` / `subgraph-url` conventions, or the editor),
  `<dsk-markdown>`, `<dsk-editor>` (form-ready: `name`, `input`, `input` /
  `change` events). Light DOM, attributes ↔ properties, `loading="lazy"`.
- **Blocks**: a page-wide registry (`DskEmbed.blocks.register`) with the
  live-block contract of the kit and the editor; built-in `mermaid`,
  `openapi`, `flow`, `video`, `audio`; `DskEmbed.renderBlocks(root)` makes
  stored HTML live, idempotently.
- **Configuration**: theme (`light`, `dark`, `system`, or the page's
  `data-theme`) and locale (`en`, `ru`, or the page's `lang`) for every
  element from one place; one Vue app context for every mount.
- **Events**: bubbling `dsk:*` DOM events and `DskEmbed.on/once/off/emit`;
  `openapi-target` and `media-target` wire a process to an API reference and
  a video declaratively.
- The kit's locale is provided app-wide (`provideAppLocale`); the editor's
  toolbar follows it. Video chapters come from the kit (`chapters`,
  `seekToChapter`), with `playChapter()` and `dsk:chapter` /
  `dsk:chapterchange` on top. Flow toggles persist through `persistToggle`
  and report `{ ok }` in `dsk:toggle`. `<dsk-openapi proxy>` sends try-it
  through the host (`proxySend`); a fixed `height` also sizes the
  reference's sticky navigation (`--oa-viewport-h`).
- The icons the packages import from `lucide-vue-next` (76, now only
  openapi, flow and the editor's toolbar) are served as one file; pages
  with players or markdown alone no longer fetch them.
- `scripts/mirror.mjs` for self-hosting in the CDN's layout;
  `dist/importmap.json` for pages that write their own map.
