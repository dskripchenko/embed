/**
 * Uploads the host does: a widget asks for a file to be stored with a
 * `dsk:upload` event and waits for the answer the host gives through the
 * event's own callbacks — host-agnostic, in the style of `dsk:change` and
 * `dsk:lock`.
 *
 * `detail`: `{ file, resolve({ url, name? }), reject(message) }`. Whoever
 * handles it calls one of the two (the first call counts); nobody answering
 * within the timeout (60 s) is an error.
 */

export interface UploadResult {
  url: string
  name?: string
}

export interface UploadRequest {
  file: File
  resolve(result: UploadResult): void
  reject(message?: string | Error): void
}

export const UPLOAD_TIMEOUT = 60_000

export function requestUpload(emit: (name: string, detail: UploadRequest) => void, file: File, timeout = UPLOAD_TIMEOUT): Promise<UploadResult> {
  return new Promise<UploadResult>((resolve, reject) => {
    let settled = false
    const finish = (fn: () => void) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      fn()
    }
    const timer = setTimeout(() => finish(() => reject(new Error(`Nobody stored ${file.name}: no answer to dsk:upload within ${Math.round(timeout / 1000)} s`))), timeout)
    const detail: UploadRequest = {
      file,
      resolve(result) {
        finish(() => {
          const url = result && typeof result === 'object' ? result.url : undefined
          if (typeof url !== 'string' || url === '') {
            reject(new Error('dsk:upload was resolved without a url'))
            return
          }
          resolve(typeof result.name === 'string' ? { url, name: result.name } : { url })
        })
      },
      reject(message) {
        finish(() => reject(new Error(typeof message === 'string' && message !== '' ? message : message instanceof Error ? message.message : `${file.name} was not stored`)))
      },
    }
    try {
      emit('upload', detail)
    } catch (error) {
      finish(() => reject(error instanceof Error ? error : new Error(String(error))))
    }
  })
}

/** Whether a component declares a prop (an older kit without it gets nothing it does not know). */
export function acceptsProp(component: unknown, name: string): boolean {
  const props = (component as { props?: unknown } | null)?.props
  if (Array.isArray(props)) return props.includes(name)
  return !!props && typeof props === 'object' && name in props
}
