/**
 * Pan and zoom of a static picture (an SVG or an image) in full screen: the
 * picture is fitted to the screen, the wheel or a pinch zooms around the
 * pointer, a drag moves it, a double click zooms in; buttons −, +, "fit" and
 * "100%" with the zoom shown, and keys + − 0 1 and the arrows. The picture is
 * moved into a stage that gets a CSS transform (the SVG itself is untouched
 * and stays vector-sharp); detaching puts it back as it was.
 *
 * Widgets that zoom by themselves (flows, boards, the BPMN/DMN canvases) do
 * not use this.
 */
import type { Locale } from '../core/types'
import {
  FIT_PADDING,
  ZOOM_DOUBLE,
  ZOOM_STEP,
  clampView,
  fitScale,
  fitView,
  keyAction,
  panBy,
  percent,
  pinchView,
  wheelFactor,
  zoomBy,
  zoomLimits,
  zoomTo,
  type Limits,
  type Point,
  type Size,
  type View,
} from './zoom'

type Labels = { toolbar: string; zoomIn: string; zoomOut: string; fit: string; actual: string }

export const ZOOM_LABELS: Record<'en' | 'ru', Labels> = {
  en: { toolbar: 'Zoom', zoomIn: 'Zoom in', zoomOut: 'Zoom out', fit: 'Fit to screen', actual: 'Actual size (100%)' },
  ru: { toolbar: 'Масштаб', zoomIn: 'Увеличить', zoomOut: 'Уменьшить', fit: 'Вписать в экран', actual: 'Исходный размер (100%)' },
}

const svg = (body: string) =>
  `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
const ICONS = {
  zoomOut: svg('<path d="M5 12h14"/>'),
  zoomIn: svg('<path d="M12 5v14M5 12h14"/>'),
  // A picture inside a frame — not the full-screen button's corner brackets.
  fit: svg('<rect x="2.5" y="4.5" width="19" height="15" rx="2"/><rect x="7" y="9" width="10" height="6" rx="1"/>'),
  // 1:1
  actual: svg('<path d="M4.5 9.5 6.5 8v8M15.5 9.5 17.5 8v8"/><path d="M11 10.5h.01M11 14.5h.01" stroke-width="2.5"/>'),
}

export interface PanZoom {
  readonly view: View
  fit(): void
  /** 100%, around the viewport's centre. */
  actual(): void
  zoomIn(): void
  zoomOut(): void
  relabel(locale: Locale): void
  /** Puts the picture back where it was, as it was. */
  destroy(): void
}

const EDITABLE = 'input, textarea, select, [contenteditable=""], [contenteditable="true"]'

/** The picture's own size: its width/height attributes, else its viewBox, else as laid out. */
function naturalSize(content: Element): Size {
  if (content instanceof HTMLImageElement) return { width: content.naturalWidth || content.width, height: content.naturalHeight || content.height }
  const attr = (name: string): number => {
    const v = content.getAttribute(name)
    return v && /^\s*[\d.]+(px)?\s*$/.test(v) ? parseFloat(v) : 0
  }
  let width = attr('width')
  let height = attr('height')
  if (!(width > 0 && height > 0)) {
    const box = (content.getAttribute('viewBox') ?? '').trim().split(/[\s,]+/).map(Number)
    if (box.length === 4 && box[2]! > 0 && box[3]! > 0) {
      width = box[2]!
      height = box[3]!
    } else {
      const r = content.getBoundingClientRect()
      width = r.width
      height = r.height
    }
  }
  return { width, height }
}

/**
 * Pan and zoom for what `viewport` holds; the controls go into `host` (the
 * element in full screen). Nothing happens while the viewport holds no SVG or
 * image (an error message, say); when its content is replaced (another page,
 * a new render) the new picture is taken in and fitted.
 */
export function attachPanZoom(host: HTMLElement, viewport: HTMLElement, locale: Locale): PanZoom {
  const doc = viewport.ownerDocument
  let labels = ZOOM_LABELS[locale === 'ru' ? 'ru' : 'en']
  let view: View = { x: 0, y: 0, scale: 1 }
  let size: Size = { width: 0, height: 0 }
  let limits: Limits = { min: 0.05, max: 16 }
  /** Still fitted: a resize fits again. */
  let fitted = true
  let stage: HTMLDivElement | null = null

  // Controls.
  const bar = doc.createElement('div')
  bar.className = 'dsk-pz-controls'
  bar.setAttribute('role', 'toolbar')
  const button = (icon: string, run: () => void) => {
    const b = doc.createElement('button')
    b.type = 'button'
    b.className = 'dsk-pz-controls__button'
    b.innerHTML = icon
    b.addEventListener('click', (e) => {
      e.stopPropagation()
      run()
    })
    return b
  }
  const outButton = button(ICONS.zoomOut, () => zoomOut())
  const level = doc.createElement('output')
  level.className = 'dsk-pz-controls__level'
  const inButton = button(ICONS.zoomIn, () => zoomIn())
  const fitButton = button(ICONS.fit, () => fit())
  const actualButton = button(ICONS.actual, () => actual())
  bar.append(outButton, level, inButton, fitButton, actualButton)
  // Nothing on the bar starts a drag or reaches the widget.
  bar.addEventListener('pointerdown', (e) => e.stopPropagation())
  bar.addEventListener('dblclick', (e) => e.stopPropagation())

  function label(): void {
    bar.setAttribute('aria-label', labels.toolbar)
    for (const [b, text] of [
      [outButton, labels.zoomOut],
      [inButton, labels.zoomIn],
      [fitButton, labels.fit],
      [actualButton, labels.actual],
    ] as const) {
      b.title = text
      b.setAttribute('aria-label', text)
    }
  }

  const viewportSize = (): Size => ({ width: viewport.clientWidth, height: viewport.clientHeight })
  const centre = (): Point => ({ x: viewport.clientWidth / 2, y: viewport.clientHeight / 2 })

  function apply(next: View): void {
    view = clampView(next, size, viewportSize())
    if (stage) stage.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.scale})`
    level.value = percent(view.scale)
    level.textContent = percent(view.scale)
    outButton.disabled = view.scale <= limits.min + 1e-9
    inButton.disabled = view.scale >= limits.max - 1e-9
  }

  function set(next: View): void {
    fitted = false
    apply(next)
  }

  function fit(): void {
    if (!stage) return
    const vs = viewportSize()
    limits = zoomLimits(fitScale(size, vs, FIT_PADDING))
    fitted = true
    apply(fitView(size, vs, FIT_PADDING))
  }
  const actual = () => stage && set(zoomTo(view, 1, centre(), limits))
  const zoomIn = () => stage && set(zoomBy(view, ZOOM_STEP, centre(), limits))
  const zoomOut = () => stage && set(zoomBy(view, 1 / ZOOM_STEP, centre(), limits))

  // Wrapping and unwrapping the picture.
  function unwrap(): void {
    if (!stage) return
    if (stage.parentNode === viewport) {
      while (stage.firstChild) viewport.insertBefore(stage.firstChild, stage)
      stage.remove()
    }
    stage = null
  }

  function wrap(): void {
    const content = Array.from(viewport.children).find((c) => c.localName === 'svg' || c.localName === 'img')
    if (!content) {
      bar.hidden = true
      viewport.classList.remove('dsk-pz')
      return
    }
    size = naturalSize(content)
    stage = doc.createElement('div')
    stage.className = 'dsk-pz__stage'
    stage.style.width = `${size.width}px`
    stage.style.height = `${size.height}px`
    while (viewport.firstChild) stage.appendChild(viewport.firstChild)
    viewport.appendChild(stage)
    viewport.classList.add('dsk-pz')
    bar.hidden = false
    fit()
  }

  // The content replaced under us (box.innerHTML = …): take the new picture in.
  const mutations =
    typeof MutationObserver === 'function'
      ? new MutationObserver(() => {
          if (stage && stage.parentNode === viewport && viewport.childNodes.length === 1) return
          if (stage && stage.parentNode !== viewport) stage = null
          mutations?.disconnect()
          unwrap()
          wrap()
          mutations?.observe(viewport, { childList: true })
        })
      : null

  const resizes =
    typeof ResizeObserver === 'function'
      ? new ResizeObserver(() => {
          if (!stage) return
          if (fitted) fit()
          else apply(view)
        })
      : null

  // Pointer: one pointer drags, two pinch.
  const pointers = new Map<number, Point>()
  let gesture: { view: View; points: Point[] } | null = null
  let moved = false

  const local = (e: { clientX: number; clientY: number }): Point => {
    const r = viewport.getBoundingClientRect()
    return { x: e.clientX - r.left, y: e.clientY - r.top }
  }
  const restart = () => {
    gesture = { view, points: Array.from(pointers.values()).slice(0, 2) }
  }

  const onPointerDown = (e: PointerEvent) => {
    if (!stage || (e.pointerType === 'mouse' && e.button !== 0)) return
    pointers.set(e.pointerId, local(e))
    if (pointers.size === 1) moved = false
    restart()
    try {
      viewport.setPointerCapture(e.pointerId)
    } catch {
      // A synthetic pointer: no capture.
    }
    viewport.classList.add('dsk-pz--grabbing')
  }
  const onPointerMove = (e: PointerEvent) => {
    if (!pointers.has(e.pointerId) || !gesture) return
    pointers.set(e.pointerId, local(e))
    const now = Array.from(pointers.values()).slice(0, 2)
    const [a0, b0] = gesture.points
    if (now.length >= 2 && a0 && b0) {
      set(pinchView(gesture.view, a0, b0, now[0]!, now[1]!, limits))
      moved = true
    } else if (a0 && now[0]) {
      const dx = now[0].x - a0.x
      const dy = now[0].y - a0.y
      if (!moved && Math.hypot(dx, dy) < 3) return
      moved = true
      set(panBy(gesture.view, dx, dy))
    }
  }
  const onPointerUp = (e: PointerEvent) => {
    if (!pointers.delete(e.pointerId)) return
    if (pointers.size > 0) restart()
    else {
      gesture = null
      viewport.classList.remove('dsk-pz--grabbing')
    }
  }
  // A drag is not a click on what is under the pointer (a link in the diagram).
  const onClick = (e: MouseEvent) => {
    if (!moved) return
    moved = false
    e.preventDefault()
    e.stopPropagation()
  }
  const onWheel = (e: WheelEvent) => {
    if (!stage) return
    e.preventDefault()
    // A sideways swipe on a trackpad moves; everything else zooms (there is nothing to scroll).
    if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      set(panBy(view, -e.deltaX, 0))
      return
    }
    set(zoomBy(view, wheelFactor(e.deltaY, e.deltaMode, e.ctrlKey), local(e), limits))
  }
  const onDoubleClick = (e: MouseEvent) => {
    if (!stage) return
    e.preventDefault()
    set(zoomBy(view, ZOOM_DOUBLE, local(e), limits))
  }
  const onDragStart = (e: Event) => e.preventDefault()
  const onKey = (e: KeyboardEvent) => {
    if (!stage || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return
    const target = e.target as Element | null
    if (target && typeof target.closest === 'function' && target.closest(EDITABLE)) return
    const action = keyAction(e.key, e.shiftKey)
    if (!action) return
    e.preventDefault()
    if ('pan' in action) set(panBy(view, action.pan[0], action.pan[1]))
    else if (action.zoom === 'fit') fit()
    else if (action.zoom === 'actual') actual()
    else if (action.zoom === 'in') zoomIn()
    else zoomOut()
  }

  viewport.addEventListener('pointerdown', onPointerDown)
  viewport.addEventListener('pointermove', onPointerMove)
  viewport.addEventListener('pointerup', onPointerUp)
  viewport.addEventListener('pointercancel', onPointerUp)
  viewport.addEventListener('click', onClick, true)
  viewport.addEventListener('wheel', onWheel, { passive: false })
  viewport.addEventListener('dblclick', onDoubleClick)
  viewport.addEventListener('dragstart', onDragStart)
  doc.addEventListener('keydown', onKey)

  label()
  host.setAttribute('data-dsk-zoom', '')
  host.appendChild(bar)
  wrap()
  mutations?.observe(viewport, { childList: true })
  resizes?.observe(viewport)

  return {
    get view() {
      return view
    },
    fit,
    actual: () => void actual(),
    zoomIn: () => void zoomIn(),
    zoomOut: () => void zoomOut(),
    relabel(next) {
      labels = ZOOM_LABELS[next === 'ru' ? 'ru' : 'en']
      label()
    },
    destroy() {
      mutations?.disconnect()
      resizes?.disconnect()
      viewport.removeEventListener('pointerdown', onPointerDown)
      viewport.removeEventListener('pointermove', onPointerMove)
      viewport.removeEventListener('pointerup', onPointerUp)
      viewport.removeEventListener('pointercancel', onPointerUp)
      viewport.removeEventListener('click', onClick, true)
      viewport.removeEventListener('wheel', onWheel)
      viewport.removeEventListener('dblclick', onDoubleClick)
      viewport.removeEventListener('dragstart', onDragStart)
      doc.removeEventListener('keydown', onKey)
      unwrap()
      viewport.classList.remove('dsk-pz', 'dsk-pz--grabbing')
      if (viewport.getAttribute('class') === '') viewport.removeAttribute('class')
      host.removeAttribute('data-dsk-zoom')
      bar.remove()
    },
  }
}
