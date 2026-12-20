// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { createBus } from '../../src/core/bus'
import type { ElementContext, Host } from '../../src/core/types'
import { acceptsProp, requestUpload, type UploadRequest } from '../../src/plugins/upload'

// A kit whose UidKanban has `uploadImage` (not published yet): it keeps the props it got.
const seen: { props: Record<string, unknown> | null } = { props: null }
vi.mock('@dskripchenko/ui', async (original) => {
  const kit = await original<Record<string, unknown>>()
  const UidKanban = defineComponent({
    props: ['source', 'editable', 'locked', 'lockable', 'uploadImage'],
    setup(props) {
      return () => {
        seen.props = { ...props }
        return h('div', { class: 'fake-kanban' })
      }
    },
  })
  return { ...kit, UidKanban }
})

const file = (name = 'shot.png') => new File(['x'], name, { type: 'image/png' })

/** An element and its `ctx.emit`, through the real bus: `dsk:<name>` bubbling from the element. */
function element() {
  const el = document.createElement('dsk-kanban')
  document.body.append(el)
  const bus = createBus(document)
  const emit = (name: string, detail?: unknown) => {
    bus.emit(name, detail, el)
  }
  return { el, emit }
}

afterEach(() => {
  vi.useRealTimers()
  document.body.replaceChildren()
})

describe('dsk:upload', () => {
  it('round-trips: the host stores the file and resolves with its address', async () => {
    const { el, emit } = element()
    const heard: UploadRequest[] = []
    // A host listening anywhere above, as for dsk:change.
    document.addEventListener('dsk:upload', (e) => {
      const detail = (e as CustomEvent<UploadRequest>).detail
      heard.push(detail)
      setTimeout(() => detail.resolve({ url: `/files/${detail.file.name}`, name: 'Screenshot' }), 5)
    }, { once: true })
    const f = file()
    await expect(requestUpload(emit, f)).resolves.toEqual({ url: '/files/shot.png', name: 'Screenshot' })
    expect(heard).toHaveLength(1)
    expect(heard[0]!.file).toBe(f)
    expect(el.isConnected).toBe(true)
  })

  it('passes the host’s refusal on, and only the first answer counts', async () => {
    const { el, emit } = element()
    el.addEventListener('dsk:upload', (e) => {
      const d = (e as CustomEvent<UploadRequest>).detail
      d.reject('Too large')
      d.resolve({ url: '/late' })
    }, { once: true })
    await expect(requestUpload(emit, file())).rejects.toThrow('Too large')
    el.addEventListener('dsk:upload', (e) => (e as CustomEvent<UploadRequest>).detail.reject(), { once: true })
    await expect(requestUpload(emit, file('a.png'))).rejects.toThrow('a.png was not stored')
    el.addEventListener('dsk:upload', (e) => (e as CustomEvent<UploadRequest>).detail.resolve({} as never), { once: true })
    await expect(requestUpload(emit, file())).rejects.toThrow('without a url')
  })

  it('fails when nobody answers in time', async () => {
    vi.useFakeTimers()
    const { emit } = element()
    const p = requestUpload(emit, file(), 60_000)
    const failed = expect(p).rejects.toThrow('no answer to dsk:upload within 60 s')
    await vi.advanceTimersByTimeAsync(60_000)
    await failed
  })

  it('tells a component that declares a prop from one that does not', () => {
    expect(acceptsProp({ props: { uploadImage: Function } }, 'uploadImage')).toBe(true)
    expect(acceptsProp({ props: ['source', 'uploadImage'] }, 'uploadImage')).toBe(true)
    expect(acceptsProp({ props: { source: String } }, 'uploadImage')).toBe(false)
    expect(acceptsProp({}, 'uploadImage')).toBe(false)
    expect(acceptsProp(null, 'uploadImage')).toBe(false)
  })
})

describe('<dsk-kanban uploads>', () => {
  async function mount(props: Record<string, unknown>) {
    const { setupRuntime } = await import('../../src/plugins/runtime')
    const { mountElement } = await import('../../src/plugins/kanban')
    const host = {
      config: () => ({ locale: 'en', resolvedTheme: 'light' }),
      onConfig: () => () => {},
      blocks: { all: () => ({}), subscribe: () => () => {} },
    } as unknown as Host
    setupRuntime(host)
    const { el, emit } = element()
    const container = document.createElement('div')
    el.append(container)
    const ctx = {
      el,
      tag: 'dsk-kanban',
      host,
      container,
      props: () => props,
      source: () => '## To do\n- A card',
      children: () => ({ sources: [], tracks: [] }),
      emit,
      locale: () => 'en',
    } as unknown as ElementContext
    const instance = mountElement(ctx)
    await nextTick()
    return { el, instance }
  }

  it('hands the kit an uploadImage that goes through dsk:upload', async () => {
    seen.props = null
    const { el, instance } = await mount({ editable: true, uploads: true })
    const uploadImage = (seen.props as Record<string, unknown> | null)?.uploadImage as (f: File) => Promise<unknown>
    expect(typeof uploadImage).toBe('function')
    el.addEventListener('dsk:upload', (e) => (e as CustomEvent<UploadRequest>).detail.resolve({ url: 'https://files.example/1.png' }), { once: true })
    await expect(uploadImage(file())).resolves.toEqual({ url: 'https://files.example/1.png' })
    instance.destroy()
  })

  it('hands nothing without `uploads`', async () => {
    seen.props = null
    const { instance } = await mount({ editable: true })
    const got = seen.props as Record<string, unknown> | null
    expect(got).not.toBeNull()
    expect(got!.uploadImage).toBeUndefined()
    instance.destroy()
  })
})
