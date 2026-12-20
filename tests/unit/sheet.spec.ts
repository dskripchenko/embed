import { openText, renderers } from '../../src/plugins/sheet'
import { SCHEMAS, readAttributes } from '../../src/core/attrs'

describe('what <dsk-sheet> opens', () => {
  it('reads CSV, JSON and an empty body', () => {
    const csv = openText('Name,Qty\nPens,3\nInk,4')
    const sheet = csv.session.workbook.sheets[0]!
    expect(sheet.get(1, 1)?.v).toBe(3)

    const json = openText(JSON.stringify(csv.session.toJSON()))
    expect(json.session.workbook.sheets[0]!.get(2, 0)?.v).toBe('Ink')

    expect(openText('  \n').session.workbook.sheets).toHaveLength(1)
    expect(openText('\uFEFFa,b').session.workbook.sheets[0]!.get(0, 1)?.v).toBe('b')
  })

  it('refuses text that is not a workbook', () => {
    expect(() => openText('{"version": 7}')).toThrow()
  })
})

describe('the sheet block', () => {
  it('reports broken JSON instead of drawing', () => {
    const r = renderers.sheet!('{ nope', { language: 'sheet', index: 0 })
    expect(r).toHaveProperty('error')
  })

  it('draws a table from CSV', () => {
    const r = renderers.sheet!('a,b\n1,2', { language: 'sheet', index: 0 })
    expect(r).toHaveProperty('mount')
  })
})

describe('<dsk-sheet> attributes', () => {
  it('reads the flags and the server address', () => {
    const el = document.createElement('dsk-sheet')
    el.setAttribute('editable', '')
    el.setAttribute('toolbar', 'false')
    el.setAttribute('sheet-url', '/api/sheets/7')
    el.setAttribute('poll-interval', '2000')
    el.setAttribute('height', '360')
    el.setAttribute('width', '90vw')
    expect(readAttributes(el, SCHEMAS['dsk-sheet']!).props).toMatchObject({ editable: true, toolbar: false, sheetUrl: '/api/sheets/7', pollInterval: 2000, height: '360', width: '90vw' })
  })
})
