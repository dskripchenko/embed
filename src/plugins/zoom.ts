/**
 * The arithmetic of pan and zoom (plugins/panzoom.ts): pure functions over a
 * view — the picture's offset in the viewport and its scale, as in
 * `translate(x, y) scale(scale)` with the origin at the top left. No DOM.
 */

export interface View {
  x: number
  y: number
  scale: number
}

export interface Size {
  width: number
  height: number
}

export interface Point {
  x: number
  y: number
}

export interface Limits {
  min: number
  max: number
}

/** One step of the buttons and keys. */
export const ZOOM_STEP = 1.25
/** A double click. */
export const ZOOM_DOUBLE = 2
/** The picture's margin from the viewport's edges when fitted, px. */
export const FIT_PADDING = 16
/** Fitting never blows a small picture up beyond this: a three-box diagram at 500% reads worse, not better. */
export const MAX_FIT = 2
/** How much of the picture stays in the viewport however far it is dragged, px. */
export const KEEP_VISIBLE = 48

export function clampScale(scale: number, limits: Limits): number {
  if (!Number.isFinite(scale)) return limits.min
  return Math.min(limits.max, Math.max(limits.min, scale))
}

/** From a quarter of the smaller of "fitted" and 100% to eight times the larger. */
export function zoomLimits(fitScale: number): Limits {
  const fit = Number.isFinite(fitScale) && fitScale > 0 ? fitScale : 1
  return { min: Math.min(fit, 1) / 4, max: Math.max(fit, 1) * 8 }
}

/** The scale at which the picture fits the viewport, padding included: down as far as needed, up at most to `MAX_FIT`. */
export function fitScale(content: Size, viewport: Size, padding = FIT_PADDING): number {
  if (content.width <= 0 || content.height <= 0) return 1
  const w = Math.max(1, viewport.width - 2 * padding)
  const h = Math.max(1, viewport.height - 2 * padding)
  return Math.min(w / content.width, h / content.height, MAX_FIT)
}

/** The picture at `scale`, centred in the viewport. */
export function centredView(content: Size, viewport: Size, scale: number): View {
  return {
    x: (viewport.width - content.width * scale) / 2,
    y: (viewport.height - content.height * scale) / 2,
    scale,
  }
}

/** The whole picture, as large as fits, centred. */
export function fitView(content: Size, viewport: Size, padding = FIT_PADDING): View {
  return centredView(content, viewport, fitScale(content, viewport, padding))
}

/** The view at another scale, the point `at` (viewport coordinates) staying where it is. */
export function zoomTo(view: View, scale: number, at: Point, limits: Limits): View {
  const next = clampScale(scale, limits)
  const k = next / view.scale
  return { x: at.x - (at.x - view.x) * k, y: at.y - (at.y - view.y) * k, scale: next }
}

export function zoomBy(view: View, factor: number, at: Point, limits: Limits): View {
  return zoomTo(view, view.scale * factor, at, limits)
}

export function panBy(view: View, dx: number, dy: number): View {
  return { x: view.x + dx, y: view.y + dy, scale: view.scale }
}

/** Keeps at least `keep` px of the picture (or all of it, when smaller) in the viewport. */
export function clampView(view: View, content: Size, viewport: Size, keep = KEEP_VISIBLE): View {
  const axis = (offset: number, size: number, room: number): number => {
    const m = Math.min(keep, size, room)
    return Math.min(room - m, Math.max(m - size, offset))
  }
  return {
    x: axis(view.x, content.width * view.scale, viewport.width),
    y: axis(view.y, content.height * view.scale, viewport.height),
    scale: view.scale,
  }
}

/**
 * The zoom factor of one wheel event. A pinch on a trackpad comes as a wheel
 * with `ctrlKey` and small deltas, a mouse wheel's notch as ~100 px; lines
 * and pages are turned into pixels.
 */
export function wheelFactor(deltaY: number, deltaMode = 0, ctrlKey = false): number {
  const px = deltaY * (deltaMode === 1 ? 16 : deltaMode === 2 ? 800 : 1)
  const limit = ctrlKey ? 50 : 120
  const clamped = Math.max(-limit, Math.min(limit, px))
  return Math.exp(-clamped * (ctrlKey ? 0.01 : 0.002))
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y)
const middle = (a: Point, b: Point): Point => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })

/**
 * Two fingers: the view from the one at the gesture's start, scaled by how
 * far the fingers moved apart, the point between them following them.
 */
export function pinchView(start: View, a0: Point, b0: Point, a1: Point, b1: Point, limits: Limits): View {
  const d0 = distance(a0, b0)
  const scale = clampScale(d0 > 0 ? (start.scale * distance(a1, b1)) / d0 : start.scale, limits)
  const m0 = middle(a0, b0)
  const m1 = middle(a1, b1)
  const cx = (m0.x - start.x) / start.scale
  const cy = (m0.y - start.y) / start.scale
  return { x: m1.x - cx * scale, y: m1.y - cy * scale, scale }
}

export type KeyAction = { zoom: 'in' | 'out' | 'fit' | 'actual' } | { pan: [number, number] }

/**
 * A key's action: + and − zoom, 0 fits, 1 is 100%; the arrows move about the
 * picture as scrolling would (→ shows what is to the right), by `step` px,
 * three times that with Shift.
 */
export function keyAction(key: string, shift = false, step = 64): KeyAction | null {
  const d = shift ? step * 3 : step
  switch (key) {
    case '+':
    case '=':
    case 'Add':
      return { zoom: 'in' }
    case '-':
    case '_':
    case '−':
    case 'Subtract':
      return { zoom: 'out' }
    case '0':
      return { zoom: 'fit' }
    case '1':
      return { zoom: 'actual' }
    case 'ArrowLeft':
      return { pan: [d, 0] }
    case 'ArrowRight':
      return { pan: [-d, 0] }
    case 'ArrowUp':
      return { pan: [0, d] }
    case 'ArrowDown':
      return { pan: [0, -d] }
    default:
      return null
  }
}

export function percent(scale: number): string {
  return `${Math.round(scale * 100)}%`
}
