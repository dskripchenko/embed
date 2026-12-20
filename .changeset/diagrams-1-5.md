---
'@dskripchenko/embed': minor
---

`<dsk-diagram view="…">` draws one view of a Structurizr workspace, by its key or title (the first view when omitted). The diagrams package is 1.5.0, which reads the whole workspace: hierarchical identifiers, dynamic, deployment, filtered and custom views, `include` and `exclude` expressions, colours and shapes from `styles`, and the relationships Structurizr implies. A source with a one-line `{ … }` block is now an error, as it is in Structurizr (the styles in it used to be dropped silently).

The "fit" button of the zoom controls in full screen, and in the flow, BPMN and DMN editors, has its own icon (a locator) and no longer repeats the corner brackets of the full-screen button beside it. Pinned: `@dskripchenko/bpmn` 0.4.3, `@dskripchenko/flow` 1.5.3, `@dskripchenko/drawio` 0.1.1, `@dskripchenko/math` 0.1.1, `@dskripchenko/openapi` 1.3.2.
