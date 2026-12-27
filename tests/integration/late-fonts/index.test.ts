import type Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import { mockLateFont } from '../../../jest/utils/mock-late-font'

import type { Settings, TextConfig } from '../../../src/types'

type ShapeType = 'text' | 'label'

const FONT_SIZE = 40
const TEXT = 'Pikaso rocks'

// each letter is as wide as the font size until the font arrives
const WIDTH = (TEXT.length * FONT_SIZE) / 2

describe.each<ShapeType>(['text', 'label'])('Late fonts -> %s', type => {
  let font: ReturnType<typeof mockLateFont>

  beforeEach(() => {
    font = mockLateFont('Late')
  })

  afterEach(() => {
    Reflect.deleteProperty(document, 'fonts')
  })

  it('should measure the text again when its font arrives', async () => {
    const { shape } = createShape(type)
    expect(shape.textNode.width()).toBe(WIDTH * 2)

    await font.arrive()

    expect(shape.textNode.width()).toBe(WIDTH)
    expect(shape.node.getClientRect().width).toBe(WIDTH)
  })

  it('should measure a styled part again when its font arrives', async () => {
    const { shape } = createShape(type, {
      styles: [{ start: 0, end: 6, fontStyle: 'bold' }]
    })
    expect(shape.textNode.width()).toBe(WIDTH * 2)

    await font.arrive()

    expect(shape.textNode.width()).toBe(WIDTH)
  })

  it('should fit the text again when its font arrives', async () => {
    const { shape } = createShape(type, {
      width: WIDTH,
      height: FONT_SIZE,
      maxFontSize: FONT_SIZE,
      minFontSize: 1,
      wrap: 'none'
    })
    expect(shape.textNode.fontSize()).toBeLessThan(FONT_SIZE)

    await font.arrive()

    expect(shape.textNode.fontSize()).toBe(FONT_SIZE)
  })

  it.each([
    { fontFamily: 'Late' },
    { fontFamily: 'Late', fontStyle: 'bold', text: TEXT }
  ])('should wait once for the font of %j', async attributes => {
    const { shape } = createShape(type, { fontFamily: 'Arial' })
    expect(font.load).not.toHaveBeenCalled()

    shape.textNode.setAttrs(attributes)
    expect(shape.textNode.width()).toBe(WIDTH * 2)
    await font.arrive()

    expect(shape.textNode.width()).toBe(WIDTH)
    expect(font.load).toHaveBeenCalledTimes(1)
  })

  it('should wait for the file that has the new letters', () => {
    const { shape } = createShape(type)

    shape.textNode.text('Привет')

    expect(font.load.mock.calls.map(([, text]) => text)).toEqual([
      TEXT,
      'Привет'
    ])
  })

  it.each([{ fontStyle: 'bold' }, { fontVariant: 'small-caps' }])(
    'should wait for the file that has the letters of %j',
    attributes => {
      const { shape } = createShape(type)

      shape.textNode.setAttrs(attributes)

      expect(font.load.mock.calls.map(([name]) => name)).toEqual([
        expect.stringContaining('normal normal'),
        expect.stringContaining(Object.values(attributes)[0])
      ])
    }
  )

  it('should not wait if only the size changes', () => {
    const { shape } = createShape(type)

    shape.textNode.setAttrs({ fontSize: 50, width: 300 })

    expect(font.load).toHaveBeenCalledTimes(1)
  })

  it('should not wait for a font again that did not become ready', async () => {
    createShape(type)
    font.check.mockReturnValue(false)

    await font.arrive()

    expect(font.load).toHaveBeenCalledTimes(1)
  })

  it('should keep the text if its font cannot be loaded', async () => {
    const { editor, shape } = createShape(type)

    await font.fail()

    expect(editor.board.activeShapes).toEqual([shape])
    expect(shape.textNode.width()).toBe(WIDTH * 2)
  })

  it('should not be a step of the history', async () => {
    const { editor, shape } = createShape(type)
    const steps = editor.history.getList().length

    await font.arrive()
    expect(editor.history.getList().length).toBe(steps)

    editor.undo()
    expect(shape.isDeleted).toBe(true)

    editor.redo()
    expect(shape.isDeleted).toBe(false)
    expect(shape.textNode.width()).toBe(WIDTH)
  })

  it('should update the handles of the selection', async () => {
    const { editor, shape } = createShape(type)
    const onChange = jest.fn()
    shape.select()
    editor.on('selection:change', onChange)

    await font.arrive()

    expect(editor.selection.transformer.width()).toBe(WIDTH)
    expect(onChange).not.toHaveBeenCalled()
  })

  it('should measure the selection again', async () => {
    const { editor, shape } = createShape(type, {}, { measurement: {} })
    shape.select()

    await font.arrive()

    expect(getMeasurement(editor)).toBe(`${WIDTH} × ${FONT_SIZE}`)
  })

  it('should not show the size while the text is edited', async () => {
    const { editor, shape } = createShape(type, {}, { measurement: {} })
    shape.select()
    shape.startEditing()

    await font.arrive()

    expect(shape.isEditing).toBe(true)
    expect(editor.selection.transformer.visible()).toBe(false)
    expect(getMeasurement(editor)).toBeUndefined()
  })

  it.each(['shape', 'board', 'stage', 'editor'])(
    'should ignore the font if the %s is gone',
    async owner => {
      const { editor, shape } = createShape(type, {}, { measurement: {} })
      shape.select()

      if (owner === 'shape') {
        shape.destroy()
      } else if (owner === 'board') {
        editor.reset()
      } else if (owner === 'stage') {
        editor.board.stage.destroy()
      } else {
        editor.destroy()
      }

      const onError = jest.fn()
      process.on('unhandledRejection', onError)
      await font.arrive()
      process.off('unhandledRejection', onError)

      expect(onError).not.toHaveBeenCalled()
    }
  )
})

function createShape(
  type: ShapeType,
  text: Partial<TextConfig> = {},
  settings?: Partial<Settings>
) {
  const editor = createEditor(settings)
  const position = { x: 100, y: 100 }
  const attributes = {
    text: TEXT,
    fontSize: FONT_SIZE,
    fontFamily: 'Late',
    ...text
  }

  const shape =
    type === 'text'
      ? editor.shapes.text.insert({ ...position, ...attributes })
      : editor.shapes.label.insert({
          container: position,
          tag: { fill: 'gold' },
          text: attributes
        })

  return { editor, shape }
}

function getMeasurement(editor: ReturnType<typeof createEditor>) {
  return editor.board.layer
    .find<Konva.Text>('Text')
    .find(node => node.isVisible() && node.text().includes('×'))
    ?.text()
}
