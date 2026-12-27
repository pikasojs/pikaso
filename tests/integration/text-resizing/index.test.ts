import type Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import { dragHandle } from '../../../jest/utils/drag-handle'
import { mockTextSize } from '../../../jest/utils/mock-text-size'

import type { Settings, TextConfig } from '../../../src/types'

type ShapeType = 'text' | 'label'

const CORNERS = ['top-left', 'top-right', 'bottom-left', 'bottom-right']
const SIDES = ['middle-left', 'middle-right']
const FONT_SIZE = 40

// each letter is half as wide as the font size
const WIDTH = ('Pikaso rocks'.length * FONT_SIZE) / 2

describe.each<ShapeType>(['text', 'label'])('Text resizing -> %s', type => {
  beforeAll(() => {
    mockTextSize()
  })

  it('should have handles on the sides and the corners', () => {
    const { transformer } = createShape(type)

    expect(transformer.enabledAnchors().sort()).toEqual(
      [...CORNERS, ...SIDES].sort()
    )
  })

  it('should only have the handles that the board allows', () => {
    const { transformer } = createShape(
      type,
      {},
      {
        selection: {
          transformer: { enabledAnchors: ['top-left', 'bottom-center'] }
        }
      }
    )

    expect(transformer.enabledAnchors()).toEqual(['top-left'])
  })

  it.each([
    ['middle-right', -100, 100],
    ['middle-left', 100, 200]
  ])('should wrap the text with %s', (name, distance, x) => {
    const { shape, transformer } = createShape(type)

    dragHandle(transformer, name, [{ x: distance, y: 0 }])

    expect(shape.textNode.width()).toBeCloseTo(WIDTH - 100)
    expect(shape.textNode.textArr.map(line => line.text)).toEqual([
      'Pikaso',
      'rocks'
    ])
    expect(shape.node.x()).toBeCloseTo(x)
    expect(shape.node.y()).toBeCloseTo(100)
    expect(shape.node.scale()).toEqual({ x: 1, y: 1 })
    expect(shape.textNode.scale()).toEqual({ x: 1, y: 1 })
    expect(shape.textNode.fontSize()).toBe(FONT_SIZE)
  })

  it.each(CORNERS)('should change the font size with %s', name => {
    const { shape, transformer } = createShape(type)
    const direction = {
      x: name.includes('left') ? -1 : 1,
      y: name.includes('top') ? -1 : 1
    }

    dragHandle(
      transformer,
      name,
      [0.5, 1].map(step => ({
        x: WIDTH * step * direction.x,
        y: FONT_SIZE * step * direction.y
      }))
    )

    expect(shape.textNode.fontSize()).toBeCloseTo(FONT_SIZE * 2)
    expect(shape.node.width()).toBeCloseTo(WIDTH * 2)
    expect(shape.textNode.getAttr('width')).toBe(shape.textNode.width())
    expect(shape.textNode.getAttrs().width).toBeUndefined()
    expect(shape.node.scale()).toEqual({ x: 1, y: 1 })
    expect(shape.node.x()).toBeCloseTo(direction.x === 1 ? 100 : 100 - WIDTH)
    expect(shape.node.y()).toBeCloseTo(
      direction.y === 1 ? 100 : 100 - FONT_SIZE
    )
  })

  it.each(SIDES)('should stop at the width of a letter with %s', name => {
    const { shape, transformer } = createShape(type, { padding: 10 })
    const { right } = getEdges(shape.node)
    const direction = name === 'middle-left' ? 1 : -1

    dragHandle(
      transformer,
      name,
      [100, 700].map(x => ({ x: x * direction, y: 0 }))
    )

    expect(shape.textNode.width()).toBeCloseTo(FONT_SIZE + 20)
    expect(shape.node.scale()).toEqual({ x: 1, y: 1 })
    expect(shape.node.rotation()).toBeCloseTo(0)

    const edges = getEdges(shape.node)
    expect(name === 'middle-left' ? edges.right : edges.left).toBeCloseTo(
      name === 'middle-left' ? right : 100
    )
  })

  it('should follow the pointer again after it stopped', () => {
    const { shape, transformer } = createShape(type)

    dragHandle(
      transformer,
      'middle-right',
      [-200, -700, -300, 60].map(x => ({ x, y: 0 }))
    )

    expect(shape.textNode.width()).toBeCloseTo(WIDTH + 60)
    expect(shape.node.x()).toBeCloseTo(100)
  })

  it('should not turn over when a corner passes the opposite one', () => {
    const { shape, transformer } = createShape(type)

    dragHandle(transformer, 'bottom-right', [
      { x: -100, y: -20 },
      { x: -700, y: -400 }
    ])

    expect(shape.node.scale()).toEqual({ x: 1, y: 1 })
    expect(shape.node.rotation()).toBeCloseTo(0)
    expect(shape.node.position()).toEqual({ x: 100, y: 100 })
    expect(shape.textNode.fontSize()).toBeLessThan(FONT_SIZE)
  })

  it('should change all sizes in proportion', () => {
    const attributes = {
      padding: 10,
      letterSpacing: 2,
      stroke: 'red',
      strokeWidth: 3,
      dash: [4, 2],
      shadowBlur: 5,
      shadowOffsetX: 6,
      shadowOffsetY: 7,
      width: 300,
      height: 100,
      lineHeight: 1.2
    }
    const { shape, transformer } = createShape(type, attributes)
    const { width, height } = getEdges(shape.node)

    dragHandle(transformer, 'bottom-right', [{ x: width, y: height }])

    const { textNode } = shape
    expect(textNode.padding()).toBeCloseTo(20)
    expect(textNode.letterSpacing()).toBeCloseTo(4)
    expect(textNode.strokeWidth()).toBeCloseTo(6)
    expect(textNode.dash()[0]).toBeCloseTo(8)
    expect(textNode.shadowBlur()).toBeCloseTo(10)
    expect(textNode.shadowOffsetX()).toBeCloseTo(12)
    expect(textNode.shadowOffsetY()).toBeCloseTo(14)
    expect(textNode.width()).toBeCloseTo(600)
    expect(textNode.height()).toBeCloseTo(200)
    expect(textNode.lineHeight()).toBe(1.2)
  })

  it('should resize a border that has no width', () => {
    const { shape, transformer } = createShape(type, { stroke: 'red' })
    const strokeWidth = shape.textNode.strokeWidth()
    const { width, height } = getEdges(shape.node)

    dragHandle(transformer, 'bottom-right', [{ x: width, y: height }])

    expect(shape.textNode.strokeWidth()).toBeCloseTo(strokeWidth * 2)
  })

  it('should not make the letters smaller than a pixel', () => {
    const { shape, transformer } = createShape(type, { padding: FONT_SIZE })
    const { width, height } = getEdges(shape.node)

    dragHandle(transformer, 'bottom-right', [
      { x: -width * 0.98, y: -height * 0.98 }
    ])

    expect(shape.textNode.fontSize()).toBeGreaterThanOrEqual(1)
  })

  it('should not have handles while it has a filter', () => {
    const { editor, shape, transformer } = createShape(type)
    shape.addFilter({ name: 'Blur', options: { blurRadius: 5 } })
    editor.selection.reselect()

    expect(shape.node.isCached()).toBe(true)
    expect(transformer.enabledAnchors()).toEqual([])
  })

  it('should keep a fitted text in its box', () => {
    const { shape, transformer } = createShape(type, {
      width: 400,
      height: 100,
      maxFontSize: 60
    })
    const fontSize = shape.textNode.fontSize()

    dragHandle(transformer, 'bottom-right', [{ x: 400, y: 100 }])

    expect(shape.textNode.getAttr('maxFontSize')).toBeCloseTo(120)
    expect(shape.textNode.fontSize()).toBeCloseTo(fontSize * 2)

    dragHandle(transformer, 'middle-right', [{ x: -500, y: 0 }])

    expect(shape.textNode.width()).toBeCloseTo(300)
    expect(shape.textNode.fontSize()).toBeLessThan(fontSize * 2)
  })

  it('should keep the opposite edge of a rotated text', () => {
    const { shape, transformer } = createShape(type)
    shape.node.rotation(90)
    shape.select()
    const { bottom } = getEdges(shape.node)

    dragHandle(transformer, 'middle-left', [{ x: 0, y: 100 }])

    expect(shape.textNode.width()).toBeCloseTo(WIDTH - 100)
    expect(shape.node.rotation()).toBeCloseTo(90)
    expect(getEdges(shape.node).bottom).toBeCloseTo(bottom)
  })

  it('should keep the rotation and the scale of a flipped text', () => {
    const { shape, transformer } = createShape(type)
    shape.flipX()
    const { left, right, top } = getEdges(shape.node)
    const attributes = getTransform(shape.node)

    // the handles of a flipped shape are turned around
    dragHandle(transformer, 'middle-right', [{ x: 100, y: 0 }])

    expect(getTransform(shape.node)).toEqual(attributes)
    expect(shape.textNode.width()).toBeCloseTo(WIDTH - 100)
    expect(getEdges(shape.node).right).toBeCloseTo(right)
    expect(getEdges(shape.node).left).toBeCloseTo(left + 100)
    expect(getEdges(shape.node).top).toBeCloseTo(top)
  })

  it.each(CORNERS)(
    'should keep the opposite corner of a flipped text with %s',
    name => {
      const { shape, transformer } = createShape(type)
      shape.flipY()
      const before = getEdges(shape.node)

      dragHandle(transformer, name, [
        {
          x: name.includes('left') ? -WIDTH : WIDTH,
          y: name.includes('top') ? -FONT_SIZE : FONT_SIZE
        }
      ])

      const after = getEdges(shape.node)
      expect(shape.textNode.fontSize()).toBeCloseTo(FONT_SIZE * 2)
      expect(shape.node.scaleY()).toBe(-1)
      expect(name.includes('left') ? after.right : after.left).toBeCloseTo(
        name.includes('left') ? before.right : before.left
      )
      expect(name.includes('top') ? after.bottom : after.top).toBeCloseTo(
        name.includes('top') ? before.bottom : before.top
      )
    }
  )

  it('should keep the scale of an older file', () => {
    const { shape, transformer } = createShape(type)
    shape.node.scale({ x: 2, y: 1.5 })
    shape.select()

    dragHandle(transformer, 'middle-right', [{ x: -200, y: 0 }])

    expect(shape.node.scale()).toEqual({ x: 2, y: 1.5 })
    expect(shape.textNode.width()).toBeCloseTo(WIDTH - 100)
  })

  it('should resize from the center with the alt key', () => {
    const { shape, transformer } = createShape(type)

    dragHandle(
      transformer,
      'middle-right',
      [-20, -40].map(x => ({ x, y: 0 })),
      { altKey: true }
    )

    const { left, right } = getEdges(shape.node)
    expect(left).toBeCloseTo(140)
    expect(right).toBeCloseTo(100 + WIDTH - 40)
  })

  it('should resize from the center with the setting', () => {
    const { shape, transformer } = createShape(
      type,
      {},
      { selection: { transformer: { centeredScaling: true } } }
    )

    dragHandle(transformer, 'middle-right', [{ x: -40, y: 0 }])

    const { left, right } = getEdges(shape.node)
    expect(left).toBeCloseTo(140)
    expect(right).toBeCloseTo(100 + WIDTH - 40)
  })

  it('should not change the size with the rotation handle', () => {
    const { shape, transformer } = createShape(type)

    dragHandle(transformer, 'rotater', [{ x: 200, y: 100 }])

    expect(shape.node.rotation()).not.toBe(0)
    expect(shape.textNode.fontSize()).toBe(FONT_SIZE)
    expect(shape.textNode.getAttrs().width).toBeUndefined()
  })

  it.each(['middle-right', 'bottom-right'])(
    'should undo %s in one step',
    name => {
      const { editor, shape, transformer } = createShape(type, { padding: 10 })
      const json = JSON.stringify(editor.export.toJson())

      dragHandle(transformer, name, [
        { x: 40, y: 20 },
        { x: 80, y: 40 }
      ])
      const resized = JSON.stringify(editor.export.toJson())
      editor.undo()

      expect(resized).not.toBe(json)
      expect(JSON.stringify(editor.export.toJson())).toBe(json)

      editor.redo()

      expect(JSON.stringify(editor.export.toJson())).toBe(resized)
      expect(shape.node.scale()).toEqual({ x: 1, y: 1 })
    }
  )

  it('should have the new size when the selection emits its event', () => {
    const { editor, shape, transformer } = createShape(type)
    const sizes: number[][] = []
    editor.on('selection:transform', () =>
      sizes.push([shape.textNode.fontSize(), shape.node.scaleX()])
    )

    dragHandle(transformer, 'bottom-right', [{ x: WIDTH, y: FONT_SIZE }])

    expect(sizes.length).toBe(1)
    expect(sizes[0][0]).toBeCloseTo(FONT_SIZE * 2)
    expect(sizes[0][1]).toBe(1)
  })

  it('should measure the new size', () => {
    const { editor, transformer } = createShape(type, {}, { measurement: {} })

    dragHandle(transformer, 'middle-right', [{ x: -100, y: 0 }])

    const texts = editor.board.layer
      .find<Konva.Text>('Text')
      .map(node => node.text())
    expect(texts).toContain(`${WIDTH - 100} × ${FONT_SIZE * 2}`)
  })

  it.each([0, 1])(
    'should resize with other shapes at position %s',
    position => {
      const { editor, shape, transformer } = createShape(type)
      const rect = editor.shapes.rect.insert({
        x: 100,
        y: 100 + FONT_SIZE,
        width: WIDTH,
        height: 160
      })
      editor.selection.multi(position === 0 ? [shape, rect] : [rect, shape])

      expect(transformer.enabledAnchors().sort()).toEqual([...CORNERS].sort())

      dragHandle(
        transformer,
        'top-left',
        [0.5, 1].map(step => ({ x: -WIDTH * step, y: -200 * step }))
      )

      expect(shape.textNode.fontSize()).toBeCloseTo(FONT_SIZE * 2)
      expect(shape.node.scale()).toEqual({ x: 1, y: 1 })
      expect(shape.node.x()).toBeCloseTo(100 - WIDTH)
      expect(shape.node.y()).toBeCloseTo(100 - 200)
      expect(rect.node.scaleX()).toBeCloseTo(2)
    }
  )

  it('should scale like a picture if keepScale is false', () => {
    const { editor, shape, transformer } = createShape(type)
    shape.config.keepScale = false
    editor.selection.reselect()

    dragHandle(transformer, 'middle-right', [{ x: WIDTH, y: 0 }])

    expect(shape.node.scaleX()).toBeGreaterThan(1)
    expect(shape.textNode.getAttrs().width).toBeUndefined()
  })

  it('should save keepScale', async () => {
    const { editor, shape } = createShape(type)
    shape.config.keepScale = false

    const copy = shape.duplicate()
    await editor.load(JSON.stringify(editor.export.toJson()))

    expect(copy.config).toMatchObject({ keepScale: false })
    expect(editor.board.shapes.map(({ config }) => config)).toEqual([
      expect.objectContaining({ keepScale: false }),
      expect.objectContaining({ keepScale: false })
    ])
  })

  it('should use the options of the shape', () => {
    const { editor, shape, transformer } = createShape(type)
    const boundBoxFunc = jest.fn((_, box) => ({ ...box, width: 200 }))
    shape.config.transformer = {
      enabledAnchors: ['bottom-center', 'middle-right'],
      boundBoxFunc
    }
    editor.selection.multi([shape])

    dragHandle(transformer, 'middle-right', [{ x: 10, y: 0 }])
    expect(shape.textNode.width()).toBeCloseTo(200)
  })

  it('should keep a limit that the app sets on the transformer', () => {
    const { editor, shape, transformer } = createShape(type)
    const boundBoxFunc = jest.fn((_, box) => ({ ...box, width: 200 }))
    transformer.boundBoxFunc(boundBoxFunc)
    editor.selection.deselectAll()
    shape.select()

    dragHandle(transformer, 'middle-right', [{ x: 10, y: 0 }])

    expect(shape.textNode.width()).toBeCloseTo(200)
    expect(transformer.boundBoxFunc()).toBe(boundBoxFunc)
  })

  it('should only load the options that are saved', async () => {
    const { editor } = createShape(type)
    const json = editor.export.toJson()
    const shapes = json.shapes.map(shape => ({
      ...shape,
      config: { keepScale: false, internal: true }
    }))

    await editor.load(JSON.stringify({ ...json, shapes }))

    expect(editor.board.shapes[0].config).toMatchObject({ keepScale: false })
    expect(editor.board.shapes[0].config.internal).toBeUndefined()
  })

  it('should scale as a whole in a group', () => {
    const { editor, shape, transformer } = createShape(type)
    const { container } = editor.board.groups.attach([shape], 'card')
    editor.selection.multi([container])

    dragHandle(transformer, 'bottom-right', [{ x: WIDTH, y: FONT_SIZE }])

    expect(container.node.scaleX()).toBeGreaterThan(1)
    expect(shape.textNode.fontSize()).toBe(FONT_SIZE)
  })
})

describe('Text resizing', () => {
  beforeAll(() => {
    mockTextSize()
  })

  it('should change the sizes of the tag in proportion', () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: { x: 300, y: 300 },
      tag: {
        cornerRadius: [2, 4, 6, 8],
        pointerDirection: 'left',
        pointerWidth: 20,
        pointerHeight: 10
      },
      text: { text: 'Pikaso', fontSize: FONT_SIZE, padding: 10 }
    })
    label.select()
    const { left, top, width, height } = getEdges(label.node)

    dragHandle(editor.selection.transformer, 'bottom-right', [
      { x: width, y: height }
    ])

    expect(label.tagNode.pointerWidth()).toBeCloseTo(40)
    expect(label.tagNode.pointerHeight()).toBeCloseTo(20)
    expect([label.tagNode.cornerRadius()].flat().map(Math.round)).toEqual([
      4, 8, 12, 16
    ])
    expect(getEdges(label.node).left).toBeCloseTo(left)
    expect(getEdges(label.node).top).toBeCloseTo(top)
    expect(getEdges(label.node).width).toBeCloseTo(width * 2)
  })

  it('should keep a border that does not scale', () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: { x: 100, y: 100 },
      tag: {
        stroke: 'red',
        strokeWidth: 3,
        dash: [4, 2],
        strokeScaleEnabled: false
      },
      text: { text: 'Pikaso rocks', fontSize: FONT_SIZE }
    })
    label.select()
    const { width, height } = getEdges(label.node)

    dragHandle(editor.selection.transformer, 'bottom-right', [
      { x: width, y: height }
    ])

    expect(label.textNode.fontSize()).toBeGreaterThan(FONT_SIZE)
    expect(label.tagNode.strokeWidth()).toBe(3)
    expect(label.tagNode.dash()).toEqual([4, 2])
  })

  it('should keep the edge and the height of a label with a pointer', () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: { x: 300, y: 300 },
      tag: {
        stroke: 'red',
        strokeWidth: 8,
        pointerDirection: 'left',
        pointerWidth: 20,
        pointerHeight: 10
      },
      text: { text: 'Pikaso rocks', fontSize: FONT_SIZE }
    })
    label.select()
    const { right, width } = getEdges(label.node)

    dragHandle(
      editor.selection.transformer,
      'middle-left',
      [25, 50, 100].map(x => ({ x, y: 0 }))
    )

    expect(label.textNode.width()).toBeCloseTo(WIDTH - 100)
    expect(getEdges(label.node).right).toBeCloseTo(right)
    expect(getEdges(label.node).width).toBeCloseTo(width - 100)
    expect(label.node.y()).toBeCloseTo(300)
  })

  it('should keep the mixed scales of a label from an older file', () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: { x: 100, y: 100, scaleX: 1, scaleY: 1.5 },
      tag: { fill: 'gold', scaleX: 1.5 },
      text: { text: 'Pikaso rocks', fontSize: FONT_SIZE, scaleX: 1.5 }
    })
    label.select()

    dragHandle(editor.selection.transformer, 'middle-right', [
      { x: -150, y: 0 }
    ])

    expect(label.textNode.width()).toBeCloseTo(WIDTH - 100)
    expect(label.node.scale()).toEqual({ x: 1, y: 1.5 })
    expect(label.textNode.scale()).toEqual({ x: 1.5, y: 1 })
    expect(label.tagNode.scale()).toEqual({ x: 1.5, y: 1 })
  })

  it('should measure a rectangle while it is resized', () => {
    const editor = createEditor({ measurement: {} })
    editor.shapes.rect
      .insert({ x: 100, y: 100, width: 100, height: 100 })
      .select()

    dragHandle(
      editor.selection.transformer,
      'bottom-right',
      [{ x: 50, y: 20 }],
      { altKey: true }
    )

    const texts = editor.board.layer
      .find<Konva.Text>('Text')
      .map(node => node.text())
    expect(texts).toContain('200 × 140')
  })

  it('should have all handles if a text scales like a picture', () => {
    const { editor, shape, transformer } = createShape('text')
    shape.config.keepScale = false
    editor.selection.reselect()

    expect(transformer.enabledAnchors().sort()).toEqual(
      [...CORNERS, ...SIDES, 'top-center', 'bottom-center'].sort()
    )
  })

  it('should show the handles that all of the shapes have', () => {
    const editor = createEditor()
    const rects = [0, 200].map(x => {
      const rect = editor.shapes.rect.insert({ x, width: 100, height: 100 })
      rect.config.transformer = {}
      return rect
    })
    const { transformer } = editor.selection

    editor.selection.multi(rects)
    expect(transformer.enabledAnchors().length).toBe(8)

    rects[0].config.transformer = { enabledAnchors: ['top-left', 'top-right'] }
    editor.selection.multi(rects)
    expect(transformer.enabledAnchors()).toEqual(['top-left', 'top-right'])
  })
})

/**
 * Creates a selected text or label
 *
 * @param type The type of the shape
 * @param text The attributes of the text
 * @param settings The settings of the editor
 */
function createShape(
  type: ShapeType,
  text: Partial<TextConfig> = {},
  settings?: Partial<Settings>
) {
  const editor = createEditor(settings)
  const position = { x: 100, y: 100 }
  const attributes = { text: 'Pikaso rocks', fontSize: FONT_SIZE, ...text }

  const shape =
    type === 'text'
      ? editor.shapes.text.insert({ ...position, ...attributes })
      : editor.shapes.label.insert({
          container: position,
          tag: { fill: 'gold' },
          text: attributes
        })

  shape.select()

  return { editor, shape, transformer: editor.selection.transformer }
}

/**
 * Returns the edges of the node on the board, with its stroke
 *
 * @param node The node
 */
function getEdges(node: Konva.Node) {
  const { x, y, width, height } = node.getClientRect({ skipShadow: true })

  return {
    left: x,
    right: x + width,
    top: y,
    bottom: y + height,
    width,
    height
  }
}

/**
 * Returns the rotation and the scale of the node
 *
 * @param node The node
 */
function getTransform(node: Konva.Node) {
  return { rotation: node.rotation(), ...node.scale() }
}
