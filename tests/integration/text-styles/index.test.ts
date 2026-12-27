import type Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import { mockLateFont } from '../../../jest/utils/mock-late-font'
import { mockTextSize } from '../../../jest/utils/mock-text-size'

import type {
  JsonData,
  Settings,
  TextConfig,
  TextPart
} from '../../../src/types'

type ShapeType = 'text' | 'label'

const FONT_SIZE = 20
const TEXT = 'Open house'
const OPEN = { start: 0, end: 4 }

// each letter is half as wide as the font size, and a bold letter is as wide
const WIDTH = (TEXT.length * FONT_SIZE) / 2
const BOLD_WIDTH = WIDTH + (4 * FONT_SIZE) / 2

describe.each<ShapeType>(['text', 'label'])('Text styles -> %s', type => {
  beforeEach(() => mockTextSize())

  it('should make room for a bold part', () => {
    const { shape } = createShape(type)

    shape.toggleStyle('bold', OPEN)

    expect(shape.textNode.width()).toBe(BOLD_WIDTH)
    expect(shape.node.getClientRect().width).toBe(BOLD_WIDTH)
    expect(getStyles(shape)).toEqual([{ ...OPEN, fontStyle: 'bold' }])
  })

  it('should wrap a text whose bold part does not fit', () => {
    const { shape } = createShape(type, { width: WIDTH })
    expect(shape.textNode.height()).toBe(FONT_SIZE)

    shape.toggleStyle('bold', OPEN)

    expect(shape.textNode.height()).toBe(FONT_SIZE * 2)
  })

  it('should fit a text whose bold part does not fit', () => {
    const { shape } = createShape(type, {
      width: WIDTH,
      height: FONT_SIZE,
      maxFontSize: FONT_SIZE,
      minFontSize: 1,
      wrap: 'none'
    })
    expect(shape.textNode.fontSize()).toBe(FONT_SIZE)

    shape.toggleStyle('bold', OPEN)

    expect(shape.textNode.fontSize()).toBeCloseTo(
      (FONT_SIZE * WIDTH) / BOLD_WIDTH,
      1
    )
  })

  it('should not break a bold word to fit the text', () => {
    const { shape } = createShape(type, {
      text: 'An open-house',
      width: 100,
      height: 200,
      maxFontSize: 50,
      minFontSize: 1
    })

    shape.updateStyle({ fontStyle: 'bold' }, { start: 8, end: 13 })

    // the five bold letters of `house` are the widest word
    expect(shape.textNode.fontSize()).toBeCloseTo(100 / 5, 1)
  })

  it('should move the handles with the text', () => {
    const { editor, shape } = createShape(type)
    shape.select()

    shape.toggleStyle('bold', OPEN)

    expect(editor.board.selection.transformer.width()).toBe(BOLD_WIDTH)
  })

  it('should show the new size next to the selection', () => {
    const { editor, shape } = createShape(type, {}, { measurement: {} })
    shape.select()

    shape.toggleStyle('bold', OPEN)

    expect(getMeasurement(editor)).toBe(`${BOLD_WIDTH} × ${FONT_SIZE}`)
  })

  it('should change the style of the whole text', () => {
    const { shape } = createShape(type)
    shape.updateStyle({ fill: 'red' }, OPEN)

    shape.toggleStyle('bold')
    shape.toggleStyle('italic')
    shape.updateStyle({ fill: 'blue' })

    expect(shape.textNode.fontStyle()).toBe('italic bold')
    expect(shape.textNode.fill()).toBe('blue')
    expect(getStyles(shape)).toBeUndefined()
  })

  it('should change a style as one step of the history', () => {
    const { editor, shape } = createShape(type)
    const steps = editor.history.getList().length

    shape.toggleStyle('bold', OPEN)
    expect(editor.history.getList()).toHaveLength(steps + 1)

    editor.history.undo()
    expect(getStyles(shape)).toBeUndefined()
    expect(shape.textNode.width()).toBe(WIDTH)

    editor.history.redo()
    expect(getStyles(shape)).toEqual([{ ...OPEN, fontStyle: 'bold' }])
    expect(shape.textNode.width()).toBe(BOLD_WIDTH)
  })

  it('should not add a step if the part has the style already', () => {
    const { editor, shape } = createShape(type)
    shape.updateStyle({ fill: 'red' }, OPEN)
    const steps = editor.history.getList().length

    shape.updateStyle({ fill: 'red' }, OPEN)

    expect(editor.history.getList()).toHaveLength(steps)
  })

  it('should keep the parts while the text stays the same', () => {
    const { shape } = createShape(type)
    shape.toggleStyle('bold', OPEN)

    updateText(shape, { text: TEXT, fill: 'red' })

    expect(getStyles(shape)).toEqual([{ ...OPEN, fontStyle: 'bold' }])
  })

  it('should drop the parts of a replaced text', () => {
    const { editor, shape } = createShape(type)
    shape.toggleStyle('bold', OPEN)

    updateText(shape, { text: 'Sold' })
    expect(getStyles(shape)).toBeUndefined()

    editor.history.undo()
    expect(shape.textNode.text()).toBe(TEXT)
    expect(getStyles(shape)).toEqual([{ ...OPEN, fontStyle: 'bold' }])
  })

  it('should replace the text together with its parts', () => {
    const { shape } = createShape(type)
    const styles = [{ start: 0, end: 2, fill: 'red' }]

    updateText(shape, { text: 'Sold', styles })

    expect(getStyles(shape)).toEqual(styles)
  })

  it('should drop the parts of a filled template and keep its style', async () => {
    const { editor, shape } = createShape(type, { fontStyle: 'italic' })
    shape.toggleStyle('bold', OPEN)

    await editor.fillTemplate({ headline: 'Sold' })

    expect(getStyles(shape)).toBeUndefined()
    expect(shape.textNode.fontStyle()).toBe('italic')
  })

  it('should fill a box that has no room for the old bold part', async () => {
    const { editor, shape } = createShape(type, {
      width: BOLD_WIDTH,
      height: FONT_SIZE,
      maxFontSize: FONT_SIZE,
      minFontSize: FONT_SIZE,
      wrap: 'none'
    })
    shape.toggleStyle('bold', OPEN)
    const text = 'x'.repeat((BOLD_WIDTH * 2) / FONT_SIZE)

    await editor.fillTemplate({ headline: text })

    expect(shape.textNode.text()).toBe(text)
  })

  it('should save and load the parts', async () => {
    const { editor, shape } = createShape(type)
    shape.toggleStyle('bold', OPEN)
    const json = editor.export.toJson()

    await editor.load(json)

    const [loaded] = editor.board.activeShapes
    expect(loaded).not.toBe(shape)
    expect(getStyles(loaded as typeof shape)).toEqual([
      { ...OPEN, fontStyle: 'bold' }
    ])
    expect((loaded as typeof shape).textNode.width()).toBe(BOLD_WIDTH)
    expect(editor.export.toJson()).toEqual(json)
  })

  it.each([
    ['no list', 'bold'],
    ['a part without a position', [{ fontStyle: 'bold' }]],
    ['a position that is not a number', [{ start: 0, end: '4' }]],
    ['a style that is not a text', [{ ...OPEN, fill: 5 }]],
    ['an empty part', [null]]
  ])('should not load a JSON with %s', async (_name, styles) => {
    const { editor } = createShape(type, { styles: [{ ...OPEN }] })
    const json: JsonData = JSON.parse(
      JSON.stringify(editor.export.toJson()).replace(
        JSON.stringify([OPEN]),
        JSON.stringify(styles)
      )
    )

    await expect(editor.load(json)).rejects.toThrow(
      `${type === 'label' ? 'The text of shape' : 'Shape'} 1 of the JSON has invalid styles`
    )
  })

  it('should wait for the font of a part', () => {
    const font = mockLateFont('Late')
    createShape(type, {
      fontFamily: 'Late',
      styles: [{ ...OPEN, fontStyle: 'bold' }]
    })

    expect(font.load.mock.calls).toEqual([
      [`normal normal ${FONT_SIZE}px Late`, TEXT],
      [`bold normal ${FONT_SIZE}px Late`, 'Open']
    ])

    Reflect.deleteProperty(document, 'fonts')
  })

  it('should wait for the font of a new part', () => {
    const font = mockLateFont('Late')
    font.check.mockImplementation(name => !name.startsWith('bold'))
    const { shape } = createShape(type, { fontFamily: 'Late' })
    expect(font.load).not.toHaveBeenCalled()

    shape.toggleStyle('bold', OPEN)

    expect(font.load).toHaveBeenCalledWith(
      `bold normal ${FONT_SIZE}px Late`,
      'Open'
    )

    Reflect.deleteProperty(document, 'fonts')
  })

  it('should draw a text with a filter again', () => {
    const { shape } = createShape(type)
    shape.addFilter({ name: 'Grayscale' })
    const cache = jest.spyOn(shape.node, 'cache')

    shape.toggleStyle('bold', OPEN)

    expect(cache).toHaveBeenCalled()
  })

  it('should copy the parts', () => {
    const { shape } = createShape(type)
    shape.toggleStyle('bold', OPEN)

    const copy = shape.duplicate()
    copy.toggleStyle('bold', OPEN)

    expect(getStyles(copy)).toBeUndefined()
    expect(getStyles(shape)).toEqual([{ ...OPEN, fontStyle: 'bold' }])
  })
})

describe('Text styles -> duplicate', () => {
  it('should not copy the parts to another text', () => {
    const text = createEditor().shapes.text.insert({
      text: TEXT,
      styles: [{ ...OPEN, fontStyle: 'bold' }]
    })

    expect(getStyles(text.duplicate({ text: 'Sold' }))).toBeUndefined()
    expect(getStyles(text.duplicate({ x: 5 }))).toHaveLength(1)
  })
})

function createShape(
  type: ShapeType,
  config: TextConfig = {},
  settings?: Partial<Settings>
) {
  const editor = createEditor(settings)
  const text = { text: TEXT, fontSize: FONT_SIZE, ...config }

  const shape =
    type === 'label'
      ? editor.shapes.label.insert({
          container: { id: 'headline' },
          tag: {},
          text
        })
      : editor.shapes.text.insert({ id: 'headline', ...text })

  return { editor, shape }
}

function updateText(
  shape: ReturnType<typeof createShape>['shape'],
  attributes: TextConfig
) {
  if (shape.type === 'label' && 'updateText' in shape) {
    shape.updateText(attributes)
    return
  }

  shape.update(attributes)
}

function getStyles(shape: ReturnType<typeof createShape>['shape']) {
  return shape.textNode.getAttr('styles') as TextPart[] | undefined
}

function getMeasurement(editor: ReturnType<typeof createEditor>) {
  return editor.board.layer
    .find<Konva.Text>('Text')
    .find(node => node.isVisible() && node.text().includes('×'))
    ?.text()
}
