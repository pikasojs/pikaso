import Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import fixture from '../../../jest/fixtures/json-exported.json'
import designs from '../../../jest/fixtures/json-v3.json'

import Pikaso from '../../../src'
import { ShapeModel } from '../../../src/shape/ShapeModel'
import { omit } from '../../../src/utils/omit'

import type { Board } from '../../../src/Board'
import type { BaseShapes, JsonData, Settings } from '../../../src/types'

describe('JSON', () => {
  it('should be the same after loading it', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('800x600', { size: 'cover' })
    const rect = editor.shapes.rect.insert({ x: 1.23456, width: 10, height: 5 })
    const circle = editor.shapes.circle.insert({ x: 100, radius: 50 })
    editor.shapes.pencil.insert({ points: [0, 0, 10, 10], strokeWidth: 40 })
    editor.shapes.line.insert({ points: [0, 0, 10, 10] })
    editor.shapes.text.insert({ text: 'Text', x: 10 })
    editor.shapes.label.insert({ container: { x: 5 }, text: { text: 'Label' } })
    await editor.shapes.image.insert('400x300', { x: 20 })
    editor.board.groups.attach([rect, circle], 'group')
    circle.addFilter([{ name: 'Sepia' }, { css: 'blur(2px)' }])
    editor.shapes.rect.insert({ width: 20, height: 20 }).delete()

    const json = JSON.stringify(editor.export.toJson())
    await editor.load(json)

    expect(JSON.stringify(editor.export.toJson())).toBe(json)
  })

  it('should not depend on the selection and the deleted shapes', async () => {
    const editor = createEditor()
    const circles = ['first', 'deleted', 'last'].map(name =>
      editor.shapes.circle.insert({ radius: 50, name })
    )
    circles[1].delete()
    circles[0].select()
    circles[0].node.moveToTop()

    const json = editor.export.toJson()
    await editor.load(json)

    expect(
      json.shapes.map(({ attrs, zIndex }) => [attrs.name, zIndex])
    ).toEqual([
      ['first', 3],
      ['last', 2]
    ])
    expect(editor.export.toJson()).toEqual(json)
  })

  it('should keep the attributes that a drawer sets by default', async () => {
    const editor = createEditor()
    const { shapes } = editor
    shapes.pencil.insert({ points: [0, 0, 10, 10], strokeWidth: 40 })
    shapes.triangle.insert({ radius: 0 })
    editor.board.stage.rotation(20)
    await shapes.image.insert('400x300', { rotation: 0 })

    await editor.load(editor.export.toJson())

    const [line, triangle, image] = editor.board.shapes
    expect((line.node as Konva.Line).hitStrokeWidth()).toBe('auto')
    expect((triangle.node as Konva.RegularPolygon).radius()).toBe(0)
    expect(image.node.rotation()).toBe(0)
  })

  it('should keep the type of the shapes', async () => {
    const editor = createEditor()
    const { shapes } = editor
    shapes.triangle.insert({ radius: 50 })
    shapes.polygon.insert({ radius: 50, sides: 3 })
    shapes.pencil.insert({ points: [0, 0, 10, 10] })
    shapes.arrow.insert({ points: [0, 0, 10, 10] })
    shapes.ellipse.insert({ radiusX: 10, radiusY: 5 })
    shapes.svg.insert({ data: 'M0 0L10 10' })

    await editor.load(editor.export.toJson())

    expect(editor.board.shapes.map(({ type }) => type)).toEqual([
      'triangle',
      'polygon',
      'line',
      'arrow',
      'ellipse',
      'svg'
    ])
  })

  it('should not fix the size of a text', async () => {
    const editor = createEditor()
    editor.shapes.text.insert({ text: '$950', fontSize: 40 })
    editor.shapes.text.insert({ text: '$950', fontSize: 40, width: 300 })

    await editor.load(editor.export.toJson())

    const [automatic, fixed] = editor.board.shapes
    expect(automatic.node.attrs).not.toHaveProperty('width')
    expect(automatic.node.attrs).not.toHaveProperty('height')
    expect(fixed.node.attrs.width).toBe(300)
    expect(fixed.node.attrs).not.toHaveProperty('height')
  })

  it('should keep the shapes that are not selectable', async () => {
    const editor = createEditor()
    editor.shapes.circle.insert({ radius: 50 })
    editor.shapes.circle.insert({ radius: 50 }).isSelectable = false

    const json = editor.export.toJson()
    await editor.load(json)

    expect(json.shapes.map(({ selectable }) => selectable)).toEqual([
      undefined,
      false
    ])
    const [selectable, locked] = editor.board.shapes
    expect([selectable.isSelectable, locked.isSelectable]).toEqual([
      true,
      false
    ])
    expect(locked.node.draggable()).toBe(false)
  })

  it('should not lock the shapes of a board that is not interactive', async () => {
    const viewer = createEditor({ selection: { interactive: false } })
    viewer.shapes.circle.insert({ radius: 50 })
    const editor = createEditor()

    await editor.load(viewer.export.toJson())

    expect(editor.board.shapes[0].isSelectable).toBe(true)
  })

  it('should keep the options of a label', async () => {
    const editor = createEditor()
    const label = { container: {}, text: { text: 'Label' } }
    editor.shapes.label.insert(label)
    editor.shapes.label.insert({
      ...label,
      config: { keepScale: false, transformer: { rotateEnabled: false } }
    })
    const configs = editor.board.shapes.map(shape => shape.config)

    const json = editor.export.toJson()
    await editor.load(json)

    expect(json.shapes.map(({ config }) => config)).toEqual([
      undefined,
      { keepScale: false, transformer: { rotateEnabled: false } }
    ])
    expect(editor.board.shapes.map(shape => shape.config)).toEqual(configs)
  })

  it('should embed an image that is used several times once', async () => {
    const editor = createEditor()
    const file = new File(['image'], 'image.png', { type: 'image/png' })
    await editor.loadFromFile(file)
    await editor.shapes.image.insert(file)
    await editor.shapes.image.insert(file)
    await editor.shapes.image.insert('400x300')

    const { images, background, shapes } = editor.export.toJson()

    expect(images).toEqual([expect.stringMatching(/^data:image\/png;base64,/)])
    expect(background.image.attrs.url).toBe(0)
    expect(shapes.map(({ attrs }) => attrs.url)).toEqual([
      0,
      0,
      'http://localhost/400x300'
    ])
  })

  it.each<[string, () => CanvasImageSource]>([
    ['a canvas', () => createCanvas()],
    [
      'a blob url',
      () =>
        Object.assign(new Image(10, 10), {
          onload: () => undefined,
          src: 'blob:http://localhost/1'
        })
    ]
  ])('should embed the image of %s', async (_, createImage) => {
    const editor = createEditor()
    await editor.shapes.image.insert(new Konva.Image({ image: createImage() }))

    const { images, shapes } = editor.export.toJson()

    expect(images).toEqual([expect.stringMatching(/^data:image\/png/)])
    expect(shapes[0].attrs.url).toBe(0)
  })

  it('should throw if an image is too large to embed', async () => {
    const editor = createEditor()
    await editor.shapes.image.insert(new Konva.Image({ image: createCanvas() }))
    jest
      .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
      .mockReturnValueOnce('data:,')

    expect(() => editor.export.toJson()).toThrow(
      'An image of 10 × 10 pixels could not be added to the JSON'
    )
  })

  it('should load the url that replaces an embedded image', async () => {
    const editor = createEditor()
    await editor.shapes.image.insert(new Konva.Image({ image: createCanvas() }))
    const json = editor.export.toJson()

    await editor.load({ ...json, images: ['photos/400x300'] })

    expect(editor.export.toJson().images).toEqual([])
    expect(editor.export.toJson().shapes[0].attrs.url).toBe('photos/400x300')
  })

  it('should resolve the urls of the embedded images and the patterns', async () => {
    const editor = createEditor()
    const json = editor.export.toJson()
    json.images = ['data:image/png;base64,00', 'photos/1.jpg']
    json.shapes = [
      { className: 'Image', attrs: { url: 0 } },
      { className: 'Image', attrs: { url: 1 } },
      { className: 'Rect', attrs: { fillPatternImage: 'photos/2.jpg' } },
      { className: 'Rect', attrs: { url: 'https://example.com' } }
    ]
    const resolveImage = jest.fn(() => '400x300')

    await editor.load(json, { resolveImage })

    expect(resolveImage.mock.calls).toEqual([
      ['photos/1.jpg'],
      ['photos/2.jpg']
    ])
    expect(editor.board.shapes[3].node.attrs.url).toBe('https://example.com')
  })

  it('should keep the image patterns', async () => {
    const editor = createEditor()
    const fillPatternImage = createCanvas() as unknown as HTMLImageElement
    editor.shapes.rect.insert({ width: 10, height: 10, fillPatternImage })
    editor.shapes.label.insert({
      container: {},
      tag: { fillPatternImage },
      text: { text: 'Label' }
    })

    const json = editor.export.toJson()
    await editor.load(json)

    expect(json.images?.length).toBe(1)
    const [rect, label] = editor.board.shapes
    expect(rect.node.attrs.fillPatternImage).toBeInstanceOf(HTMLImageElement)
    expect((label.node as Konva.Label).getTag().fillPatternImage()).toBe(
      rect.node.attrs.fillPatternImage
    )
  })

  it('should keep the shapes of groups with the same name apart', async () => {
    const editor = createEditor()
    const names = ['first', 'second']
    names.forEach(name => {
      const { container } = editor.board.groups.create('group')
      const { node } = editor.shapes.circle.insert({ radius: 50, name })
      container.node.add(node)
    })

    await editor.load(editor.export.toJson())

    const groups = editor.board.shapes.filter(({ type }) => type === 'group')
    expect(
      groups.map(({ node }) =>
        (node as Konva.Group).getChildren().map(child => child.name())
      )
    ).toEqual([['first'], ['second']])
  })

  it('should keep the attributes of a background without an image', async () => {
    const editor = createEditor()
    editor.board.background.fill('red')
    editor.board.background.image.update({ rotation: 20 })

    await editor.load(editor.export.toJson())

    expect(editor.board.background.image.node.rotation()).toBe(20)
  })

  it('should keep a selectable background', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('400x300')
    editor.board.background.image.isSelectable = true
    editor.shapes.circle.insert({ radius: 50 })

    const json = editor.export.toJson()
    await editor.load(json)

    expect(json.shapes.length).toBe(1)
    const { background, shapes } = editor.board
    expect(background.image.isSelectable).toBe(true)
    expect(background.overlay.isSelectable).toBe(false)
    expect(shapes).toContain(background.image)
    expect(shapes.length).toBe(2)
  })

  it('should keep a shape behind the background', async () => {
    const editor = createEditor()
    editor.shapes.circle.insert({ radius: 50 }).node.moveToBottom()
    editor.shapes.circle.insert({ radius: 50 })

    await editor.load(editor.export.toJson())

    const { background, shapes } = editor.board
    const [behind, above] = shapes
    expect(behind.node.zIndex()).toBeLessThan(background.image.node.zIndex())
    expect(above.node.zIndex()).toBeGreaterThan(
      background.overlay.node.zIndex()
    )
  })

  describe('Custom shapes', () => {
    it('should load a registered shape', async () => {
      const editor = createBadgeEditor()
      editor.shapes.badge.insert({ width: 30, height: 20, fill: 'red' })

      await editor.load(editor.export.toJson())

      const [shape] = editor.board.shapes
      expect(shape).toBeInstanceOf(BadgeModel)
      expect(shape.node.attrs).toMatchObject({ width: 30, fill: 'red' })
    })

    it('should reject a shape that is not registered', async () => {
      const editor = createBadgeEditor()
      editor.shapes.badge.insert({ width: 30, height: 20 })

      await expect(createEditor().load(editor.export.toJson())).rejects.toThrow(
        'The shape type "badge" is not registered'
      )
    })

    it('should reject a shape that is created later', async () => {
      const editor = createBadgeEditor(async () => undefined)
      const json = createEditor().export.toJson()
      json.shapes = [{ type: 'badge', className: 'Rect', attrs: {} }]

      await expect(editor.load(json)).rejects.toThrow(
        'The shape type "badge" cannot be loaded because its insert() does not return a shape'
      )
    })
  })

  describe('Versions', () => {
    it('should not need the type of a built-in shape', async () => {
      const editor = createEditor()
      const json = editor.export.toJson()
      json.shapes = [{ className: 'Circle', attrs: { radius: 50 } }]

      await editor.load(json)

      expect(editor.board.shapes.map(({ type }) => type)).toEqual(['circle'])
    })

    it('should reject a newer version', async () => {
      const json = { ...createEditor().export.toJson(), version: 5 }

      await expect(createEditor().load(json)).rejects.toThrow(
        'The JSON was exported by a newer version of Pikaso'
      )
    })

    it.each<[string, Partial<JsonData['shapes'][0]>, string]>([
      [
        'a shape of an unknown type',
        { className: 'Star' },
        'Shape 1 of the JSON has no type'
      ],
      [
        'a group that is not a name',
        { group: {} as string },
        'Shape 1 of the JSON has an unknown group'
      ],
      [
        'an invalid order',
        { zIndex: 'top' as unknown as number },
        'Shape 1 of the JSON has an invalid zIndex'
      ],
      [
        'an invalid selectable',
        { selectable: 'no' as unknown as boolean },
        'Shape 1 of the JSON has an invalid selectable'
      ],
      ['a group that contains itself', { group: 0, type: 'group' }, 'itself'],
      [
        'a group that is not in the list',
        { group: 4 },
        'Shape 1 of the JSON has an unknown group'
      ],
      [
        'an unknown filter',
        { filters: ['Glow'] },
        'Shape 1 of the JSON has an unknown filter: Glow'
      ],
      [
        'an image that is not in the list',
        { className: 'Image', attrs: { url: 3 } },
        'Shape 1 of the JSON has no url'
      ]
    ])('should reject %s', async (_, shape, message) => {
      const json = createEditor().export.toJson()
      json.shapes = [{ className: 'Rect', attrs: {}, ...shape }]

      await expect(createEditor().load(json)).rejects.toThrow(message)
    })

    it('should ignore what it does not know in a file of v3', async () => {
      const editor = createEditor()
      const { version, images, ...json } = editor.export.toJson()
      json.shapes = [
        { className: 'Star', attrs: {} },
        {
          className: 'Circle',
          attrs: { radius: 10 },
          filters: ['Glow', 'Sepia']
        }
      ]

      await editor.load(json)

      expect([version, images]).toEqual([4, []])
      expect(editor.board.shapes.map(({ type }) => type)).toEqual(['circle'])
      expect(editor.board.shapes[0].filters).toEqual([{ name: 'Sepia' }])
    })

    it.each(Object.entries(designs))(
      'should convert the design of v3: %s',
      async (_, design) => {
        const editor = createEditor()

        await editor.load(JSON.stringify(design))
        const json = editor.export.toJson()
        await editor.load(json)

        expect(json.shapes.map(({ className }) => className)).toEqual(
          design.shapes.map(({ className }) => className)
        )
        expect(JSON.stringify(editor.export.toJson())).toBe(
          JSON.stringify(json)
        )
      }
    )

    it('should keep the attributes of a file of v3', async () => {
      const editor = createEditor()

      await editor.load(JSON.stringify(fixture))

      const { shapes } = editor.export.toJson()
      expect(shapes.map(({ className }) => className)).toEqual(
        fixture.shapes.map(({ className }) => className)
      )
      fixture.shapes.forEach(({ attrs }, index) => {
        // Konva measures the size of a line and an arrow
        const attributes = omit(attrs, ['width', 'height'])

        expect(shapes[index].attrs).toMatchObject(attributes)
      })
    })
  })
})

class BadgeModel extends ShapeModel<Konva.Rect, Konva.RectConfig> {
  public get type() {
    return 'badge'
  }
}

interface BadgeShapes extends BaseShapes {
  badge: { insert: (config: Konva.RectConfig) => unknown }
}

/**
 * Creates an editor with a custom shape
 */
function createBadgeEditor(insert?: () => unknown) {
  const settings: Partial<Settings> = {
    container: document.createElement('div'),
    width: 400,
    height: 300
  }

  return new Pikaso<BadgeShapes>(settings, (board: Board) => ({
    badge: {
      insert:
        insert ?? (config => new BadgeModel(board, new Konva.Rect(config), {}))
    }
  }))
}

function createCanvas() {
  return Object.assign(document.createElement('canvas'), {
    width: 10,
    height: 10
  })
}
