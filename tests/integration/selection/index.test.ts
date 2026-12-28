import { createEditor } from '../../../jest/utils/create-editor'
import { dragHandle } from '../../../jest/utils/drag-handle'
import { dragPointer } from '../../../jest/utils/drag-pointer'

import type { ShapeModel } from '../../../src/shape/ShapeModel'

describe('Selection', () => {
  const shapeConfig = {
    x: 100,
    y: 100,
    radius: 50
  }

  it('should select the shape', () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)

    circle.select()
    expect(editor.board.activeShapes.length).toBe(1)
  })

  it('should deselect the shape', () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)

    circle.select()
    expect(editor.board.selection.list.length).toBe(1)

    circle.deselect()
    expect(editor.board.selection.list.length).toBe(0)
  })

  it('should delete the selected shape', () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)

    circle.select()
    editor.selection.delete()

    expect(circle.isDeleted).toBe(true)
  })

  it('should select multiple shapes', () => {
    const editor = createEditor()

    new Array(2).fill(null).forEach(() => {
      editor.shapes.circle.insert(shapeConfig)
    })

    editor.board.selection.selectAll()

    expect(editor.board.selection.list.length).toBe(2)
  })

  it('should deselect all shapes', () => {
    const editor = createEditor()

    new Array(2).fill(null).forEach(() => {
      editor.shapes.circle.insert(shapeConfig)
    })

    editor.board.selection.selectAll()
    expect(editor.board.selection.list.length).toBe(2)

    editor.board.selection.deselectAll()
    expect(editor.board.selection.list.length).toBe(0)
  })

  it('should reselect all shapes', () => {
    const editor = createEditor()

    new Array(2).fill(null).forEach(() => {
      editor.shapes.circle.insert(shapeConfig)
    })

    editor.board.selection.selectAll()
    expect(editor.board.selection.list.length).toBe(2)

    editor.board.selection.reselect()
    expect(editor.board.selection.list.length).toBe(2)
  })

  it('should add a shape to the selection list', () => {
    const editor = createEditor()

    const circle1 = editor.shapes.circle.insert(shapeConfig)
    const circle2 = editor.shapes.circle.insert(shapeConfig)

    circle1.select()
    expect(editor.board.selection.list.length).toBe(1)

    editor.board.selection.add(circle2)
    expect(editor.board.selection.list.length).toBe(2)
  })

  it('should toggle selection', () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)

    circle.select()
    expect(editor.board.selection.list.length).toBe(1)

    editor.board.selection.toggle(circle)
    expect(editor.board.selection.list.length).toBe(0)

    editor.board.selection.toggle(circle)
    expect(editor.board.selection.list.length).toBe(1)
  })

  it('should move the selections horizontally', async () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.select()

    await editor.board.selection.moveX(-10)
    expect(circle.node.attrs.x).toBe(shapeConfig.x - 10)
  })

  it('should move the selections vertically', async () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.select()

    await editor.board.selection.moveY(10)
    expect(circle.node.attrs.y).toBe(shapeConfig.y + 10)
  })

  it('should add filter to the selected shapes', async () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.select()

    editor.board.selection.addFilter({
      name: 'Invert'
    })

    expect(circle.node.filters().length).toBe(1)
  })

  it('should remove filter from the selected shapes', async () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.select()

    editor.board.selection.addFilter({
      name: 'Invert'
    })
    expect(circle.node.filters().length).toBe(1)

    editor.board.selection.removeFilter({ name: 'Invert' })
    expect(circle.node.filters().length).toBe(0)
  })

  it('should get transformer', () => {
    const editor = createEditor()

    const transformer = editor.selection.getTransformer()

    expect(transformer.className).toBe('Transformer')
  })

  it('should find and select shapes', () => {
    const editor = createEditor()

    const circle = editor.shapes.circle.insert(shapeConfig)

    editor.selection.find(item => item.node.className === 'Circle')
    expect(editor.selection.list.length).toBe(1)

    editor.selection.find(item => item === circle)
    expect(editor.selection.list.length).toBe(1)
  })

  it('should group selection', () => {
    const editor = createEditor()

    const circles = [
      editor.shapes.circle.insert(shapeConfig),
      editor.shapes.circle.insert({
        ...shapeConfig,
        x: 200,
        y: 200,
        radius: 10
      })
    ]

    editor.selection.find(item => item.node.className === 'Circle')

    editor.selection.group('g1')

    expect(circles[0].group).toBe('g1')
    expect(circles[1].group).toBe('g1')
    expect(editor.board.groups.find('g1')).not.toBe(undefined)
    expect(editor.selection.list).toEqual([
      editor.board.groups.find('g1')?.container
    ])
  })

  it('should not create a group when nothing is selected', () => {
    const editor = createEditor()

    editor.selection.group('g1')

    expect(editor.board.groups.find('g1')).toBe(undefined)
  })

  it('should ignore the keyboard while typing', () => {
    const editor = createEditor()
    const input = document.createElement('input')
    document.body.append(input)

    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.select()

    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true })
    )
    input.remove()

    expect(circle.isDeleted).toBe(false)
  })

  it('should select the shapes inside the zone', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    editor.shapes.circle.insert({ ...shapeConfig, x: 500 })

    dragPointer(editor.board.stage, [
      { x: 10, y: 10 },
      { x: 200, y: 200 }
    ])

    expect(editor.selection.list).toEqual([circle])
  })

  it('should deselect all shapes after clicking on the empty board', () => {
    const editor = createEditor()
    editor.shapes.circle.insert(shapeConfig).select()

    dragPointer(editor.board.stage, [
      { x: 60, y: 60 },
      { x: 200, y: 200 }
    ])
    dragPointer(editor.board.stage, [{ x: 400, y: 400 }])

    expect(editor.selection.list).toEqual([])
  })

  it('should select the group instead of its shapes', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    const { container } = editor.board.groups.attach([circle], 'group')

    dragPointer(editor.board.stage, [
      { x: 10, y: 10 },
      { x: 200, y: 200 }
    ])
    expect(editor.selection.list).toEqual([container])

    editor.selection.selectAll()
    expect(editor.selection.list).toEqual([container])
  })

  it('should keep a shape that is not selectable on the board', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)

    circle.isSelectable = false
    editor.selection.selectAll()

    expect(editor.board.shapes).toEqual([circle])
    expect(editor.export.toJson().shapes.length).toBe(1)
    expect(editor.selection.list).toEqual([])
  })

  it('should select the background image when it is selectable', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('400x300')
    const { image } = editor.board.background

    image.isSelectable = true
    editor.selection.selectAll()
    expect(editor.selection.list).toEqual([image])

    image.isSelectable = false
    expect(editor.selection.list).toEqual([])
    expect(editor.board.shapes).toEqual([])
  })

  it('should select with code when the selection is not interactive', () => {
    const editor = createEditor({ selection: { interactive: false } })
    const circle = editor.shapes.circle.insert(shapeConfig)

    editor.selection.selectAll()

    expect(editor.selection.list).toEqual([circle])
  })

  it('should use the transformer settings', () => {
    const editor = createEditor({
      transformer: { anchorFill: 'red' },
      selection: { transformer: { enabledAnchors: ['top-left'] } }
    })

    editor.shapes.circle.insert(shapeConfig).select()

    const { transformer } = editor.selection
    expect(transformer.anchorFill()).toBe('red')
    expect(transformer.enabledAnchors()).toEqual(['top-left'])
  })

  it.each([
    { name: 'a shape', attributes: {} },
    { name: 'a small shape', attributes: { width: 20, height: 20 } },
    { name: 'a rotated shape', attributes: { rotation: 90 } },
    { name: 'a flipped shape', attributes: { scaleX: -1 } }
  ])('should keep the opposite corner of $name still', ({ attributes }) => {
    const editor = createEditor()
    const { transformer } = editor.selection
    const getCorner = (name: string) =>
      transformer.findOne(`.${name}`)!.getAbsolutePosition()

    editor.shapes.rect
      .insert({ x: 400, y: 200, width: 300, height: 200, ...attributes })
      .select()

    const opposite = getCorner('top-left')
    const corner = getCorner('bottom-right')
    dragHandle(transformer, 'bottom-right', [{ x: 60, y: 40 }])

    expect(getCorner('top-left').x).toBeCloseTo(opposite.x)
    expect(getCorner('top-left').y).toBeCloseTo(opposite.y)
    expect(getCorner('bottom-right').x).toBeCloseTo(corner.x + 60)
    expect(getCorner('bottom-right').y).toBeCloseTo(corner.y + 40)
  })

  it('should keep the opposite corner of several shapes still', () => {
    const editor = createEditor()
    const { selection } = editor
    const size = { width: 100, height: 100 }
    const first = editor.shapes.rect.insert({ x: 300, y: 200, ...size })
    const second = editor.shapes.rect.insert({ x: 500, y: 300, ...size })

    selection.multi([first, second])
    dragHandle(selection.transformer, 'bottom-right', [{ x: 150, y: 100 }])

    const { x, y } = first.node.getClientRect()
    expect(x).toBeCloseTo(300)
    expect(y).toBeCloseTo(200)
    expect(second.node.getClientRect().width).toBeCloseTo(150)
  })

  it.each([
    { name: 'with the alt key', centeredScaling: undefined, altKey: true },
    { name: 'with the setting', centeredScaling: true, altKey: false }
  ])('should resize from the center $name', ({ centeredScaling, altKey }) => {
    const editor = createEditor({
      selection: {
        transformer: { ...(centeredScaling && { centeredScaling }) }
      }
    })
    const rect = editor.shapes.rect.insert({
      x: 400,
      y: 200,
      width: 300,
      height: 200
    })

    rect.select()
    dragHandle(
      editor.selection.transformer,
      'middle-right',
      [{ x: 50, y: 0 }],
      { altKey }
    )

    expect(rect.node.getClientRect().x).toBeCloseTo(350)
    expect(rect.node.getClientRect().width).toBeCloseTo(400)
  })

  describe('Proportions of an image', () => {
    const position = { x: 300, y: 200, width: 200, height: 100 }

    const createImage = async (keepRatio?: boolean) => {
      const editor = createEditor({
        selection: {
          transformer: { ...(keepRatio !== undefined && { keepRatio }) }
        }
      })
      const image = await editor.shapes.image.insert('200x100', position)

      return { editor, image }
    }

    const createGroup = async (keepRatio?: boolean) => {
      const { editor, image } = await createImage(keepRatio)
      const rect = editor.shapes.rect.insert({ ...position, y: 350 })
      const { container } = editor.board.groups.attach([image, rect], 'photo')

      return { editor, image, container }
    }

    const getRatio = ({ node }: ShapeModel) => {
      const { width, height } = node.getClientRect()

      return width / height
    }

    it('should stay with a corner', async () => {
      const { editor, image } = await createImage()

      image.select()
      dragHandle(editor.selection.transformer, 'bottom-right', [
        { x: 100, y: 0 }
      ])

      expect(image.node.getClientRect().width).toBeGreaterThan(200)
      expect(getRatio(image)).toBeCloseTo(2)
    })

    it('should change with a side', async () => {
      const { editor, image } = await createImage()

      image.select()
      dragHandle(editor.selection.transformer, 'middle-right', [
        { x: 100, y: 0 }
      ])

      expect(getRatio(image)).toBeCloseTo(3)
    })

    it('should stay in a group', async () => {
      const { editor, image, container } = await createGroup()

      container.select()
      dragHandle(editor.selection.transformer, 'bottom-right', [
        { x: 100, y: 0 }
      ])

      expect(image.node.getClientRect().width).toBeGreaterThan(200)
      expect(getRatio(image)).toBeCloseTo(2)
    })

    it('should change in a group with the setting', async () => {
      const { editor, image, container } = await createGroup(false)

      container.select()
      dragHandle(editor.selection.transformer, 'bottom-right', [
        { x: 100, y: 0 }
      ])

      expect(getRatio(image)).toBeCloseTo(3)
    })

    it('should stay for the background image', async () => {
      const editor = createEditor()
      await editor.loadFromUrl('200x100')
      const image = editor.board.background.image
      image.isSelectable = true

      image.select()
      dragHandle(editor.selection.transformer, 'bottom-right', [
        { x: -300, y: 0 }
      ])

      expect(editor.selection.list).toEqual([image])
      expect(getRatio(image)).toBeCloseTo(2)
    })
  })

  it('should stretch a shape that is not an image with its corners', () => {
    const editor = createEditor()
    const size = { width: 200, height: 100 }
    const rect = editor.shapes.rect.insert({ x: 300, y: 200, ...size })

    rect.select()
    dragHandle(editor.selection.transformer, 'bottom-right', [{ x: 100, y: 0 }])

    expect(rect.node.getClientRect().width).toBeCloseTo(300)
    expect(rect.node.getClientRect().height).toBeCloseTo(100)
  })

  it('should deselect a shape when it is hidden', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    circle.select()

    circle.hide()

    expect(editor.selection.list).toEqual([])
  })
})
