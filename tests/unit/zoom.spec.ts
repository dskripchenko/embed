import { describe, expect, it } from 'vitest'
import {
  FIT_PADDING,
  centredView,
  clampScale,
  clampView,
  fitScale,
  MAX_FIT,
  fitView,
  keyAction,
  panBy,
  percent,
  pinchView,
  wheelFactor,
  zoomBy,
  zoomLimits,
  zoomTo,
} from '../../src/plugins/zoom'

const limits = { min: 0.1, max: 10 }
/** Where a point of the picture (in its own coordinates) lands in the viewport. */
const project = (v: { x: number; y: number; scale: number }, p: { x: number; y: number }) => ({ x: v.x + p.x * v.scale, y: v.y + p.y * v.scale })

describe('zoom arithmetic', () => {
  it('fits a picture up or down, centred, with the padding', () => {
    const viewport = { width: 1000, height: 600 }
    // Wide: the width decides.
    const wide = fitView({ width: 2000, height: 500 }, viewport)
    expect(wide.scale).toBeCloseTo((1000 - 2 * FIT_PADDING) / 2000)
    expect(wide.x).toBeCloseTo(FIT_PADDING)
    expect(wide.y).toBeCloseTo((600 - 500 * wide.scale) / 2)
    // Small: scaled up to the height, but no more than MAX_FIT.
    const medium = fitView({ width: 400, height: 400 }, viewport)
    expect(medium.scale).toBeCloseTo((600 - 2 * FIT_PADDING) / 400)
    expect(medium.y).toBeCloseTo(FIT_PADDING)
    const small = fitView({ width: 100, height: 100 }, viewport)
    expect(small.scale).toBe(MAX_FIT)
    expect(small.x).toBeCloseTo((1000 - 100 * MAX_FIT) / 2)
    expect(small.y).toBeCloseTo((600 - 100 * MAX_FIT) / 2)
    // Nothing to fit: as it is.
    expect(fitScale({ width: 0, height: 10 }, viewport)).toBe(1)
    expect(centredView({ width: 100, height: 50 }, { width: 300, height: 150 }, 1)).toEqual({ x: 100, y: 50, scale: 1 })
  })

  it('keeps the scale within limits that depend on the fit', () => {
    expect(clampScale(100, limits)).toBe(10)
    expect(clampScale(0.01, limits)).toBe(0.1)
    expect(clampScale(Number.NaN, limits)).toBe(0.1)
    expect(zoomLimits(0.5)).toEqual({ min: 0.125, max: 8 })
    expect(zoomLimits(3)).toEqual({ min: 0.25, max: 24 })
    expect(zoomLimits(0)).toEqual({ min: 0.25, max: 8 })
  })

  it('zooms around a point, which stays under the pointer', () => {
    const view = { x: 40, y: -20, scale: 1.5 }
    const at = { x: 300, y: 200 }
    const inPicture = { x: (at.x - view.x) / view.scale, y: (at.y - view.y) / view.scale }
    const next = zoomBy(view, 2, at, limits)
    expect(next.scale).toBe(3)
    const p = project(next, inPicture)
    expect(p.x).toBeCloseTo(at.x)
    expect(p.y).toBeCloseTo(at.y)
    // At the limit the scale stops, and the point still stays.
    const capped = zoomTo(view, 50, at, limits)
    expect(capped.scale).toBe(10)
    expect(project(capped, inPicture).x).toBeCloseTo(at.x)
    expect(panBy(view, 5, -5)).toEqual({ x: 45, y: -25, scale: 1.5 })
  })

  it('never lets the picture be dragged out of sight', () => {
    const content = { width: 400, height: 300 }
    const viewport = { width: 800, height: 600 }
    const far = clampView({ x: 5000, y: -5000, scale: 1 }, content, viewport, 48)
    expect(far.x).toBe(800 - 48)
    expect(far.y).toBe(48 - 300)
    // Inside: untouched.
    expect(clampView({ x: 10, y: 10, scale: 2 }, content, viewport)).toEqual({ x: 10, y: 10, scale: 2 })
    // A picture smaller than what must stay visible stays whole.
    const tiny = clampView({ x: -100, y: 900, scale: 1 }, { width: 20, height: 20 }, viewport, 48)
    expect(tiny).toEqual({ x: 0, y: 580, scale: 1 })
  })

  it('turns wheel events into zoom factors', () => {
    // Down zooms out, up zooms in, symmetrically.
    expect(wheelFactor(100)).toBeLessThan(1)
    expect(wheelFactor(-100)).toBeGreaterThan(1)
    expect(wheelFactor(100) * wheelFactor(-100)).toBeCloseTo(1)
    // Lines are pixels too; a huge delta is capped.
    expect(wheelFactor(3, 1)).toBeCloseTo(wheelFactor(48, 0))
    expect(wheelFactor(100000)).toBeCloseTo(wheelFactor(120))
    // A trackpad pinch (ctrl) is more sensitive per pixel.
    expect(wheelFactor(-10, 0, true)).toBeGreaterThan(wheelFactor(-10, 0, false))
    expect(wheelFactor(0)).toBe(1)
  })

  it('pinches: scale by the fingers’ spread, the point between them follows', () => {
    const start = { x: 0, y: 0, scale: 1 }
    const a0 = { x: 100, y: 100 }
    const b0 = { x: 200, y: 100 }
    // Twice as far apart, and the pair moved 50 px right.
    const a1 = { x: 50, y: 100 }
    const b1 = { x: 350, y: 100 }
    const v = pinchView(start, a0, b0, a1, b1, limits)
    expect(v.scale).toBeCloseTo(3)
    // The picture point that was between the fingers (150, 100) is between them again (200, 100).
    const p = project(v, { x: 150, y: 100 })
    expect(p.x).toBeCloseTo(200)
    expect(p.y).toBeCloseTo(100)
    // Fingers on one spot: no scale change.
    expect(pinchView(start, a0, a0, a1, b1, limits).scale).toBe(1)
  })

  it('maps keys to actions', () => {
    expect(keyAction('+')).toEqual({ zoom: 'in' })
    expect(keyAction('=')).toEqual({ zoom: 'in' })
    expect(keyAction('-')).toEqual({ zoom: 'out' })
    expect(keyAction('0')).toEqual({ zoom: 'fit' })
    expect(keyAction('1')).toEqual({ zoom: 'actual' })
    expect(keyAction('ArrowRight')).toEqual({ pan: [-64, 0] })
    expect(keyAction('ArrowUp', true)).toEqual({ pan: [0, 192] })
    expect(keyAction('Escape')).toBeNull()
    expect(keyAction('a')).toBeNull()
  })

  it('shows the zoom in percent', () => {
    expect(percent(1)).toBe('100%')
    expect(percent(0.3333)).toBe('33%')
    expect(percent(2.5)).toBe('250%')
  })
})
