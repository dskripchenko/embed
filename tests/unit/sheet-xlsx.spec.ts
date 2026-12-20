// @vitest-environment node
// jsdom's Blob has no stream(), which the xlsx writer needs for deflate.
import { Session, writeXlsx } from '@dskripchenko/sheet'
import { openBytes } from '../../src/plugins/sheet'

describe('what <dsk-sheet> opens', () => {
  it('tells an .xlsx file from text by its first bytes', async () => {
    const s = Session.empty()
    s.setValues(s.workbook.sheets[0]!, 0, 0, [['x', '=1+2']])
    const bytes = await writeXlsx(s.workbook)
    const opened = await openBytes(bytes)
    expect(opened.session.workbook.sheets[0]!.get(0, 0)?.v).toBe('x')
    expect(opened.session.engine.valueAt(opened.session.workbook.sheets[0]!, 0, 1)).toBe(3)
    expect((await openBytes(new TextEncoder().encode('a;b'))).session.workbook.sheets).toHaveLength(1)
  })
})
