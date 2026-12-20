// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { ElementContext, Host } from '../../src/core/types'
import { attachPanZoom } from '../../src/plugins/panzoom'
import { withFullscreen } from '../../src/plugins/fullscreen'

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100" viewBox="0 0 200 100" style="max-width:100%;height:auto"><rect width="200" height="100"/></svg>'

/** jsdom lays nothing out: the viewport gets a size. */
function sized(el: HTMLElement, width: number, height: number): HTMLElement {
  Object.defineProperty(el, 'clientWidth', { configurable: true, get: () => width })
  Object.defineProperty(el, 'clientHeight', { configurable: true, get: () => height })
  el.getBoundingClientRect = () => ({ left: 0, top: 0, right: width, bottom: height, width, height, x: 0, y: 0, toJSON: () => ({}) })
  return el
}

function setup(content = SVG) {
  const host = document.createElement('div')
  const box = sized(document.createElement('div'), 1200, 532)
  box.className = 'dsk-diagram'
  box.innerHTML = content
  host.append(box)
  document.body.append(host)
  return { host, box }
}

const stage = (box: HTMLElement) => box.querySelector<HTMLElement>(':scope > .dsk-pz__stage')
const key = (k: string) => document.dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true }))
const tick = () => new Promise((r) => setTimeout(r, 0))

afterEach(() => {
  document.body.replaceChildren()
})

describe('pan and zoom', () => {
  it('wraps the picture, fits it, and puts it back exactly as it was', () => {
    const { host, box } = setup()
    const before = box.outerHTML
    const pz = attachPanZoom(host, box, 'en')
    const s = stage(box)!
    expect(s.firstElementChild?.localName).toBe('svg')
    expect(s.style.width).toBe('200px')
    expect(s.style.height).toBe('100px')
    // 1200×532 less 16 px padding around: the height would allow 500/100 = 5, fitting stops at MAX_FIT.
    expect(pz.view.scale).toBeCloseTo(2)
    expect(s.style.transform).toBe(`translate(${pz.view.x}px, ${pz.view.y}px) scale(2)`)
    expect(host.hasAttribute('data-dsk-zoom')).toBe(true)
    const bar = host.querySelector('.dsk-pz-controls')!
    expect(bar.querySelector('output')?.textContent).toBe('200%')
    expect(Array.from(bar.querySelectorAll('button')).map((b) => b.getAttribute('aria-label'))).toEqual(['Zoom out', 'Zoom in', 'Fit to screen', 'Actual size (100%)'])
    pz.destroy()
    expect(box.outerHTML).toBe(before)
    expect(host.querySelector('.dsk-pz-controls')).toBeNull()
    expect(host.hasAttribute('data-dsk-zoom')).toBe(false)
  })

  it('zooms with the buttons, the keys and the wheel, and fits again', () => {
    const { host, box } = setup()
    const pz = attachPanZoom(host, box, 'ru')
    const buttons = host.querySelectorAll<HTMLButtonElement>('.dsk-pz-controls button')
    expect(buttons[0]!.title).toBe('Уменьшить')
    buttons[3]!.click()
    expect(pz.view.scale).toBe(1)
    buttons[1]!.click()
    expect(pz.view.scale).toBeCloseTo(1.25)
    key('-')
    expect(pz.view.scale).toBeCloseTo(1)
    const x = pz.view.x
    key('ArrowRight')
    expect(pz.view.x).toBe(x - 64)
    key('0')
    expect(pz.view.scale).toBeCloseTo(2)
    key('1')
    expect(pz.view.scale).toBe(1)
    // Wheel up over a point zooms in around it; the default (scrolling) is prevented.
    const at = { x: 400, y: 250 }
    const pictureX = (at.x - pz.view.x) / pz.view.scale
    const wheel = new WheelEvent('wheel', { deltaY: -100, clientX: at.x, clientY: at.y, cancelable: true })
    box.dispatchEvent(wheel)
    expect(wheel.defaultPrevented).toBe(true)
    expect(pz.view.scale).toBeGreaterThan(1)
    expect(pz.view.x + pictureX * pz.view.scale).toBeCloseTo(at.x)
    // A double click zooms in twice.
    const s = pz.view.scale
    box.dispatchEvent(new MouseEvent('dblclick', { clientX: 10, clientY: 10, bubbles: true }))
    expect(pz.view.scale).toBeCloseTo(s * 2)
    // Escape is not its business; typing in a field neither.
    const input = document.createElement('input')
    host.append(input)
    input.dispatchEvent(new KeyboardEvent('keydown', { key: '+', bubbles: true }))
    expect(pz.view.scale).toBeCloseTo(s * 2)
    pz.destroy()
    key('+')
    expect(pz.view.scale).toBeCloseTo(s * 2)
  })

  it('takes in a new picture when the content is replaced, and leaves an error alone', async () => {
    const { host, box } = setup()
    const pz = attachPanZoom(host, box, 'en')
    box.innerHTML = SVG.replace('width="200" height="100"', 'width="50" height="50"')
    await tick()
    expect(stage(box)?.style.width).toBe('50px')
    box.innerHTML = '<div class="dsk-error">Broken</div>'
    await tick()
    expect(stage(box)).toBeNull()
    expect(host.querySelector<HTMLElement>('.dsk-pz-controls')!.hidden).toBe(true)
    pz.destroy()
    expect(box.innerHTML).toBe('<div class="dsk-error">Broken</div>')
  })

  it('comes with the full screen of an element that asks for it, and goes with it', () => {
    const { host, box } = setup()
    const before = box.outerHTML
    const emit = vi.fn()
    const ctx = {
      el: host,
      host: { onConfig: () => () => {} } as unknown as Host,
      emit,
      locale: () => 'en',
    } as unknown as ElementContext
    const fs = withFullscreen(ctx, { zoom: box })!
    expect(fs.zoom).toBeNull()
    fs.enter()
    expect(fs.active).toBe(true)
    expect(fs.zoom).not.toBeNull()
    expect(stage(box)).not.toBeNull()
    expect(emit).toHaveBeenCalledWith('fullscreen', { active: true })
    key('Escape')
    expect(fs.active).toBe(false)
    expect(fs.zoom).toBeNull()
    expect(box.outerHTML).toBe(before)
    fs.destroy()
  })
})
