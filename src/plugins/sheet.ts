/**
 * `<dsk-sheet>` and ```sheet blocks, through @dskripchenko/sheet: a
 * spreadsheet — formulas, number formats, conditional formats, validation,
 * charts — as a read-only view, an editor (`editable`), or a workbook edited
 * by several people at once (`sheet-url`).
 *
 * Sources, first that is set: `sheet-url` (the server: collaboration), `src`
 * (GET → an .xlsx file, a workbook as JSON, or CSV; what it is is read from
 * the bytes), the element's text (JSON or CSV).
 *
 * `sheet-url` is the base of the HTTP contract of @dskripchenko/sheet:
 * `GET {base}/snapshot`, `POST {base}/batches`, `GET {base}/batches?after=N`
 * (long polling), `POST {base}/presence`.
 */
import { h, shallowRef } from 'vue'
import { Session, csvToWorkbook, httpProvider, readXlsx, sheetToDelimited, writeXlsx, type SheetProvider } from '@dskripchenko/sheet'
import { SheetEditor, SheetView } from '@dskripchenko/sheet/vue'
import { cssLength } from '../core/attrs'
import type { BlockRenderer, ElementContext, ElementInstance, Host } from '../core/types'
import { errorText, mountElementView, mountView, setupRuntime, state, hc } from './runtime'

export function setup(host: Host): void {
  setupRuntime(host)
}

const bytesCache = new Map<string, Promise<Uint8Array>>()

/** Fetches a file once per URL (a failed fetch is retried next time). */
function fetchBytes(url: string): Promise<Uint8Array> {
  let p = bytesCache.get(url)
  if (!p) {
    p = fetch(url, { credentials: 'same-origin' }).then(async (r) => {
      if (!r.ok) throw new Error(`${url}: HTTP ${r.status}`)
      return new Uint8Array(await r.arrayBuffer())
    })
    p.catch(() => bytesCache.delete(url))
    bytesCache.set(url, p)
  }
  return p
}

export interface Opened {
  session: Session
  /** What the file had that a workbook cannot hold. */
  warnings: string[]
}

/** A workbook from the bytes of an .xlsx file, from JSON, or from CSV — told apart by what they start with. */
export async function openBytes(bytes: Uint8Array): Promise<Opened> {
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) {
    const result = await readXlsx(bytes)
    return { session: new Session(result.workbook, { trustCached: true }), warnings: [...new Set(result.warnings.map(String))] }
  }
  return openText(new TextDecoder().decode(bytes))
}

export function openText(text: string): Opened {
  const body = text.replace(/^\uFEFF/, '')
  if (body.trim() === '') return { session: Session.empty(), warnings: [] }
  if (/^\s*\{/.test(body)) return { session: Session.fromJSON(JSON.parse(body)), warnings: [] }
  return { session: new Session(csvToWorkbook(body)), warnings: [] }
}

const BARE_ROW = 21
/** A height that shows a small table whole, and a big one as far as a page reasonably goes. */
function blockHeight(session: Session): number {
  const used = session.workbook.sheets[0]?.usedRange()
  const rows = used ? used.r2 + 1 : 1
  return Math.max(160, Math.min(440, rows * BARE_ROW + 110))
}

export function mountElement(ctx: ElementContext): ElementInstance {
  const model = shallowRef<Session | null>(null)
  const failure = shallowRef<string | null>(null)
  let provider: SheetProvider | null = null
  let providerKey = ''
  // With a server the editor owns the session and reports it with `ready`.
  let live: Session | null = null
  let input: HTMLInputElement | null = null
  let loadedFrom = ''
  let timer: ReturnType<typeof setTimeout> | undefined

  const session = (): Session | null => live ?? model.value
  const json = (): string => {
    const s = session()
    return s ? JSON.stringify(s.toJSON()) : ''
  }

  function syncInput(): void {
    const name = ctx.props().name
    if (typeof name !== 'string' || name === '') return
    if (!input) {
      input = document.createElement('input')
      input.type = 'hidden'
      ctx.el.appendChild(input)
    }
    input.name = name
    input.value = json()
  }

  /** The shared workbook: one provider per `sheet-url`, replaced when it changes. */
  function providerFor(base: string, interval: unknown): SheetProvider {
    // poll-interval: plain polling every N ms instead of long polling (for
    // servers that cannot hold a request open).
    const every = typeof interval === 'number' && interval > 0 ? Math.max(250, interval) : 0
    const key = `${base}|${every}`
    if (provider && providerKey === key) return provider
    provider?.close?.()
    provider = httpProvider(every ? { base, wait: 0, interval: every } : { base })
    providerKey = key
    return provider
  }

  async function load(): Promise<void> {
    const props = ctx.props()
    if (typeof props.sheetUrl === 'string' && props.sheetUrl !== '') {
      failure.value = null
      return
    }
    const key = typeof props.src === 'string' && props.src !== '' ? `src:${props.src}` : `source:${ctx.source()}`
    if (key === loadedFrom) return
    loadedFrom = key
    try {
      const opened = typeof props.src === 'string' && props.src !== '' ? await openBytes(await fetchBytes(props.src)) : openText(ctx.source())
      if (key !== loadedFrom) return
      live = null
      model.value = opened.session
      failure.value = null
      syncInput()
      ctx.emit('load', { sheets: opened.session.workbook.sheets.length, warnings: opened.warnings })
    } catch (error) {
      loadedFrom = ''
      failure.value = errorText(error)
      ctx.emit('error', { message: failure.value })
    }
  }

  function changed(): void {
    clearTimeout(timer)
    timer = setTimeout(() => {
      syncInput()
      const s = session()
      if (s) ctx.emit('change', { workbook: s.toJSON() })
    }, 300)
  }

  const v = mountElementView(ctx, (view) => {
    const props = view.props
    if (failure.value) return h('div', { class: 'dsk-error', role: 'alert' }, failure.value)
    const shared = typeof props.sheetUrl === 'string' && props.sheetUrl !== ''
    // The page may size it per breakpoint: `dsk-sheet { --dsk-sheet-height: 520px }`.
    const height = `var(--dsk-sheet-height, ${cssLength(props.height, '480px')})`
    if (!shared && !model.value) return h('div', { class: 'dsk-sheet-frame', style: { height } })
    const editing = shared || props.editable === true
    const common = {
      locale: view.locale,
      tabs: props.tabs !== false,
      formulaBar: props.formulaBar !== false,
      ...(props.labels && typeof props.labels === 'object' ? { labels: props.labels } : {}),
      style: { height: '100%' },
    }
    const user = typeof props.userName === 'string' && props.userName !== '' ? { id: typeof props.userId === 'string' ? props.userId : undefined, name: props.userName, color: typeof props.userColor === 'string' ? props.userColor : undefined } : undefined
    return h('div', { class: 'dsk-sheet-frame', style: { height } }, [
      editing
        ? hc(SheetEditor, {
            ...common,
            readOnly: props.locked === true,
            toolbar: props.toolbar !== false,
            statusBar: props.statusBar !== false,
            ...(typeof props.fileName === 'string' && props.fileName !== '' ? { fileName: props.fileName } : {}),
            ...(typeof props.currency === 'string' && props.currency !== '' ? { currency: props.currency } : {}),
            ...(shared ? { provider: props.provider && typeof props.provider === 'object' ? props.provider : providerFor(props.sheetUrl as string, props.pollInterval), user } : { session: model.value }),
            onReady: (s: Session) => {
              live = shared ? s : null
            },
            onChange: changed,
            onError: (error: Error) => ctx.emit('error', { message: error.message }),
          })
        : hc(SheetView, { ...common, session: model.value }),
    ])
  })

  void load()

  return {
    update() {
      v.refresh()
      void load()
    },
    destroy() {
      clearTimeout(timer)
      provider?.close?.()
      v.unmount()
      input?.remove()
    },
    api: {
      get value() {
        return json()
      },
      get workbook() {
        return session()?.toJSON()
      },
      toXlsx(): Promise<Uint8Array> {
        const s = session()
        if (!s) throw new Error('there is no workbook yet')
        return writeXlsx(s.workbook)
      },
      toCsv(sheetName?: string): string {
        const s = session()
        if (!s) throw new Error('there is no workbook yet')
        const sheet = (sheetName ? s.workbook.sheet(sheetName) : undefined) ?? s.workbook.sheets[0]!
        return sheetToDelimited(s.workbook, sheet)
      },
    },
  }
}

export const renderers: Record<string, BlockRenderer> = {
  sheet(code) {
    let opened: Opened
    try {
      opened = openText(code)
    } catch (error) {
      return { error: errorText(error) }
    }
    return {
      mount(el) {
        const view = shallowRef(opened.session)
        el.style.height = `${blockHeight(opened.session)}px`
        const mounted = mountView(el, () => h('div', { class: 'dsk-sheet-frame', style: { height: '100%' } }, [hc(SheetView, { session: view.value, locale: state.locale, style: { height: '100%' } })]))
        return {
          update(next) {
            try {
              const again = openText(next)
              view.value = again.session
              el.style.height = `${blockHeight(again.session)}px`
            } catch {
              /* the last good table stays while the text is being typed */
            }
          },
          destroy: () => mounted.unmount(),
        }
      },
    }
  },
}
