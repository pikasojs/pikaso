import Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import fixture from '../../../jest/fixtures/json-exported.json'

import { CircleDrawer } from '../../../src/shape/drawers/CircleDrawer'

import type Pikaso from '../../../src'
import type { JsonData } from '../../../src/types'

describe('Import', () => {
  it('should import json file', async () => {
    const editor = createEditor()

    await editor.load(JSON.stringify(fixture) as any)

    expect(editor.board.activeShapes.length).toBe(14)
  })

  it('should restore the background', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('400x300')
    editor.board.background.fill('red')
    editor.board.background.image.addFilter({ name: 'Invert' })

    await editor.load(JSON.stringify(editor.export.toJson()))

    const { image, overlay } = editor.board.background
    expect(overlay.node.fill()).toBe('red')
    expect(image.node.filters()).toEqual([Konva.Filters.Invert])
  })

  it('should restore the filters of a shape', async () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    circle.addFilter([
      { name: 'Sepia' },
      { customFn: () => undefined },
      { name: 'Invert' }
    ])

    await editor.load(JSON.stringify(editor.export.toJson()))
    const [shape] = editor.board.shapes

    expect(shape.node.filters()).toEqual([
      Konva.Filters.Sepia,
      Konva.Filters.Invert
    ])
    expect(shape.filters).toEqual([{ name: 'Sepia' }, { name: 'Invert' }])
  })

  it('should keep the order of the shapes', async () => {
    const editor = createEditor()
    await editor.shapes.image.insert('slow/400x300', { name: 'first' })
    editor.shapes.circle.insert({ radius: 50, name: 'second' })
    await editor.shapes.image.insert('400x300', { name: 'third' })
    editor.shapes.circle.insert({ radius: 50, name: 'fourth' })

    await editor.load(JSON.stringify(editor.export.toJson()))

    const names = editor.board.layer.children
      .map(node => node.name())
      .filter(name => name.length > 0)
    expect(names).toEqual(['first', 'second', 'third', 'fourth'])
  })

  it('should restore the groups and their shapes', async () => {
    const editor = createEditor()
    const list = [100, 200, 300].map(x =>
      editor.shapes.circle.insert({ x, radius: 50, name: 'group' })
    )
    editor.board.groups.attach(list.slice(0, 2), 'group')

    await editor.load(JSON.stringify(editor.export.toJson()))

    const positions = editor.board.groups
      .find('group')
      ?.children.map(shape => shape.x())
    expect(positions).toEqual([100, 200])
    expect(editor.board.shapes.length).toBe(4)
  })

  it('should restore the hidden shapes', async () => {
    const editor = createEditor()
    editor.shapes.circle.insert({ radius: 50, name: 'visible' })
    editor.shapes.circle.insert({ radius: 50, name: 'hidden' }).hide()
    editor.shapes.circle.insert({ radius: 50, name: 'deleted' }).delete()

    await editor.load(JSON.stringify(editor.export.toJson()))

    const { shapes } = editor.board
    expect(shapes.map(({ name }) => name)).toEqual(['visible', 'hidden'])
    expect(shapes.map(({ isVisible }) => isVisible)).toEqual([true, false])
  })

  it('should restore a hidden group', async () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    editor.board.groups.attach([circle], 'group').container.hide()

    await editor.load(JSON.stringify(editor.export.toJson()))

    const { container, children } = editor.board.groups.find('group')!
    expect(editor.board.groups.list.length).toBe(1)
    expect(children.length).toBe(1)
    expect(children[0].isVisible).toBe(false)

    container.show()
    expect(children[0].isVisible).toBe(true)
  })

  it('should not restore the shapes of a deleted group', async () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    editor.board.groups.attach([circle], 'group').container.delete()

    await editor.load(JSON.stringify(editor.export.toJson()))

    expect(editor.board.shapes).toEqual([])
  })

  it('should restore a label that was being edited', async () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: { x: 100, y: 100 },
      text: { text: 'Label' }
    })
    label.textNode.fire('dblclick', {}, true)
    expect(label.isEditing).toBe(true)

    await editor.load(JSON.stringify(editor.export.toJson()))

    const [shape] = editor.board.shapes
    expect(shape.type).toBe('label')
    expect(shape.isVisible).toBe(true)
  })

  it.each<[string, string, string]>([
    ['text that is not JSON', '{', 'JSON'],
    ['an empty object', '{}', 'The stage of the JSON has no attributes'],
    ['null', 'null', 'The stage of the JSON has no attributes'],
    [
      'no background',
      getJson(json => ({ ...json, background: undefined })),
      'The background image of the JSON has no attributes'
    ],
    [
      'no shapes',
      getJson(json => ({ ...json, shapes: undefined })),
      'The JSON has no list of shapes'
    ],
    [
      'a label without a text',
      getJson(json => ({
        ...json,
        shapes: [{ className: 'Label', attrs: {}, children: [] }]
      })),
      'The tag of shape 1 of the JSON has no attributes'
    ],
    [
      'an image without a url',
      getJson(json => ({
        ...json,
        shapes: [{ className: 'Image', attrs: {} }]
      })),
      'Shape 1 of the JSON has no url'
    ],
    [
      'an invalid size',
      getJson(json => ({
        ...json,
        shapes: [{ className: 'Rect', attrs: { width: 'wide' } }]
      })),
      'Shape 1 of the JSON has an invalid width'
    ],
    [
      'a label with a font size that is not a number',
      getJson(json => ({
        ...json,
        shapes: [
          {
            className: 'Label',
            attrs: {},
            children: [
              { className: 'Tag', attrs: {} },
              { className: 'Text', attrs: { text: 'Text', maxFontSize: 'big' } }
            ]
          }
        ]
      })),
      'The text of shape 1 of the JSON has an invalid maxFontSize'
    ],
    [
      'an image that is missing',
      getJson(json => ({
        ...json,
        shapes: [{ className: 'Image', attrs: { url: 'missing.png' } }]
      })),
      'The image could not be loaded: missing.png'
    ]
  ])('should keep the board when loading %s', async (_, json, message) => {
    const { editor, circle } = createWorkspace()
    const { board, history } = editor
    const content = board.stage.content
    const listener = jest.fn()
    editor.on('*', listener)

    await expect(editor.load(json)).rejects.toThrow(message)

    expect(listener).not.toHaveBeenCalled()
    expect(editor.board).toBe(board)
    expect(editor.history).toBe(history)
    expect([...board.container!.children]).toEqual([content])
    expect(editor.selection.list).toEqual([circle])
    editor.undo()
    expect(circle.x()).toBe(100)
  })

  it('should bring the board back when a shape cannot be created', async () => {
    const { editor, circle } = createWorkspace()
    const { board, history } = editor
    const content = board.stage.content
    const listener = jest.fn()
    const json = editor.export.toJson()
    editor.on('*', listener)
    jest.spyOn(CircleDrawer.prototype, 'insert').mockImplementationOnce(() => {
      throw new Error('failed')
    })

    await expect(editor.load(json)).rejects.toThrow('failed')

    expect(listener).not.toHaveBeenCalled()
    expect(editor.board).toBe(board)
    expect(editor.history).toBe(history)
    expect([...board.container!.children]).toEqual([content])
    expect(editor.selection.list).toEqual([circle])
    editor.undo()
    expect(circle.x()).toBe(100)
  })

  it('should not change the board before everything is loaded', async () => {
    const { editor, circle } = createWorkspace()
    const loading = editor.load(
      getJson(json => ({
        ...json,
        shapes: [{ className: 'Image', attrs: { url: 'slow/400x300' } }]
      }))
    )

    expect(editor.board.shapes).toEqual([circle])
    await loading
    expect(editor.board.shapes.map(({ type }) => type)).toEqual(['image'])
  })

  it.each<[string, (editor: Pikaso) => unknown]>([
    ['another JSON is loaded', editor => editor.load(getJson())],
    ['the editor is reset', editor => editor.reset()],
    ['the editor is destroyed', editor => editor.destroy()]
  ])('should reject when %s before it finishes', async (_, action) => {
    const editor = createEditor()
    const loading = editor.load(JSON.stringify(fixture))

    action(editor)

    await expect(loading).rejects.toThrow('The JSON is not loaded')
    expect(editor.board.shapes).toEqual([])
  })

  it.each<[string, (editor: Pikaso) => unknown]>([
    ['another JSON is loaded', editor => editor.load(getJson())],
    ['the editor is reset', editor => editor.reset()],
    ['the editor is destroyed', editor => editor.destroy()]
  ])('should not add a JSON to the board when %s', async (_, action) => {
    const editor = createEditor()
    const adding = editor.import.json(JSON.stringify(fixture))
    const listener = jest.fn()
    editor.on('shape:create', listener)

    action(editor)

    await expect(adding).rejects.toThrow('The JSON is not loaded')
    expect(listener).not.toHaveBeenCalled()
  })

  it('should load while an image is being cropped', async () => {
    const editor = createEditor()
    const image = await editor.shapes.image.insert('400x300')
    image.startCropping()

    await editor.load(editor.export.toJson())

    expect(editor.board.shapes.map(({ type }) => type)).toEqual(['image'])
  })

  it('should emit the events after the board is ready', async () => {
    const editor = createEditor()
    editor.shapes.circle.insert({ radius: 50 })
    editor.shapes.circle.insert({ radius: 50 })
    const json = editor.export.toJson()
    const events: [string | undefined, number][] = []
    editor.on('*', ({ name }) => {
      events.push([name, editor.board.shapes.length])
    })

    await editor.load(json)

    expect(events).toEqual([
      ['shape:create', 2],
      ['shape:create', 2],
      ['history:create', 2],
      ['history:reset', 2]
    ])
  })

  it('should not change the given object', async () => {
    const json = JSON.parse(getJson())
    json.shapes = [
      { className: 'Line', attrs: { points: [0, 0, 10, 10], x: null } }
    ]
    const copy = JSON.stringify(json)
    const editor = createEditor()

    await editor.load(json)
    ;(editor.board.shapes[0].node as Konva.Line).points().push(20, 20)

    expect(JSON.stringify(json)).toBe(copy)
  })

  it('should not let the JSON change the container', async () => {
    const editor = createEditor()
    const container = editor.board.stage.container()

    await editor.load(
      getJson(json => ({
        ...json,
        stage: { ...json.stage, attrs: { container: 'other' } }
      }))
    )

    expect(editor.board.stage.container()).toBe(container)
  })

  it('should resolve each url once and keep the original one', async () => {
    const editor = createEditor()
    const json = JSON.parse(getJson())
    const url = 'photos/1.jpg'
    json.background.image.attrs.url = url
    json.shapes = [1, 2].map(() => ({ className: 'Image', attrs: { url } }))
    const resolveImage = jest.fn(async () => '400x300?signature=1')

    await editor.load(json, { resolveImage })

    const image = editor.board.shapes[0].node as Konva.Image
    expect(resolveImage.mock.calls).toEqual([[url]])
    expect((image.image() as HTMLImageElement).src).toContain('signature')
    const { background, shapes } = editor.export.toJson()
    expect(background.image.attrs.url).toBe(url)
    expect(shapes.map(({ attrs }) => attrs.url)).toEqual([url, url])
  })

  it('should keep the board when a url is not allowed', async () => {
    const { editor, circle } = createWorkspace()

    await expect(
      editor.load(JSON.stringify(fixture), {
        resolveImage: () => {
          throw new Error('Not allowed')
        }
      })
    ).rejects.toThrow('Not allowed')

    expect(editor.board.shapes).toEqual([circle])
  })

  it('should name the original url of an image that is missing', async () => {
    const json: JsonData = JSON.parse(getJson())
    json.shapes = [{ className: 'Image', attrs: { url: 'photos/1.jpg' } }]

    await expect(
      createEditor().load(json, {
        resolveImage: () => 'missing.png?signature=1'
      })
    ).rejects.toThrow(/^The image could not be loaded: photos\/1\.jpg$/)
  })

  it('should add a JSON object to the current board as one step', async () => {
    const { editor, circle } = createWorkspace()
    const json: JsonData = JSON.parse(getJson())
    json.shapes = [1, 2].map(() => ({ className: 'Circle', attrs: {} }))

    await editor.import.json(json)
    expect(editor.board.activeShapes.length).toBe(3)

    editor.undo()
    expect(editor.board.activeShapes).toEqual([circle])
  })

  it('should keep the background image if the added JSON has none', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('400x300', { x: 20 })
    const { node } = editor.board.background.image
    const image = node.image()

    await editor.import.json(getJson())

    expect(image).toBeDefined()
    expect(node.image()).toBe(image)
    expect(node.x()).toBe(20)
  })
})

/**
 * Creates an editor with a selected circle that has been moved
 */
function createWorkspace() {
  const editor = createEditor()
  const circle = editor.shapes.circle.insert({ x: 100, radius: 50 })

  circle.update({ x: 200 })
  circle.select()

  return { editor, circle }
}

/**
 * Returns the JSON of an empty board
 */
function getJson(change: (json: JsonData) => unknown = json => json) {
  return JSON.stringify(change(createEditor().export.toJson()))
}
