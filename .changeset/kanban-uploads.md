---
"@dskripchenko/embed": minor
---

`<dsk-kanban uploads>`: pictures pasted, dropped or attached into a card's description are stored by the host. Each is a `dsk:upload` event with `{ file, resolve, reject }`; the host stores the `File` and calls `resolve({ url, name? })` or `reject(message)` — the first call counts, and no answer within 60 s is an error. It takes effect with a kit whose `UidKanban` has the `uploadImage` prop; an older kit is given nothing it does not know.
