import { createEditor } from '../../../jest/utils/create-editor'
import { dragNode } from '../../../jest/utils/drag-node'
import { dragPointer } from '../../../jest/utils/drag-pointer'

describe('Zoom', () => {
  const shapeConfig = {
    x: 100,
    y: 100,
    width: 100,
    height: 50
  }

  it('should zoom around the center of the board', () => {
    const editor = createEditor()

    editor.zoom.to(2)

    expect(editor.zoom.scale).toBe(2)
    expect(editor.board.stage.attrs).toMatchObject({
      x: -640,
      y: -360,
      scaleX: 2,
      scaleY: 2
    })
  })

  it('should keep the given point in its place', () => {
    const editor = createEditor()
    const { layer } = editor.board
    const point = { x: 200, y: 100 }

    editor.zoom.to(2, point)
    editor.zoom.by(1.5, point)

    const { x, y } = layer.getAbsoluteTransform().point(point)
    expect(editor.zoom.scale).toBe(3)
    expect(x).toBeCloseTo(point.x)
    expect(y).toBeCloseTo(point.y)
  })

  it('should pan the board', () => {
    const editor = createEditor()

    editor.zoom.pan({ x: 10, y: 20 })
    editor.zoom.pan({ x: 10, y: 20 })

    expect(editor.board.stage.position()).toEqual({ x: 20, y: 40 })
  })

  it('should fit the given shapes', () => {
    const editor = createEditor()
    const rect = editor.shapes.rect.insert(shapeConfig)
    editor.shapes.rect.insert({ ...shapeConfig, x: 1000 })

    editor.zoom.fit([rect])

    expect(rect.node.getClientRect()).toEqual({
      x: 0,
      y: 40,
      width: 1280,
      height: 640
    })
  })

  it('should ignore fitting an empty board', () => {
    const editor = createEditor()

    editor.zoom.fit()

    expect(editor.zoom.scale).toBe(1)
  })

  it('should go back to the scale before zooming', () => {
    const editor = createEditor()
    editor.board.stage.scale({ x: 0.5, y: 0.5 })

    editor.zoom.to(2)
    expect(editor.board.stage.scaleX()).toBe(1)

    editor.zoom.reset()
    expect(editor.board.stage.scaleX()).toBe(0.5)
    expect(editor.board.stage.position()).toEqual({ x: 0, y: 0 })
  })

  it('should reject a scale that is not positive', () => {
    const editor = createEditor()

    expect(() => editor.zoom.to(0)).toThrow(
      'The zoom scale needs to be a positive number'
    )
    expect(() => editor.zoom.by(NaN)).toThrow()
  })

  it('should emit an event', () => {
    const editor = createEditor()
    const listener = jest.fn()
    editor.on('board:zoom', listener)

    editor.zoom.to(2)
    editor.zoom.reset()

    expect(listener.mock.calls).toEqual([
      [{ name: 'board:zoom', data: { scale: 2, x: -640, y: -360 } }],
      [{ name: 'board:zoom', data: { scale: 1, x: 0, y: 0 } }]
    ])
  })

  it('should not add a history step', () => {
    const editor = createEditor()

    editor.zoom.to(2)

    expect(editor.history.getList()).toEqual([])
  })

  it('should draw under the pointer', () => {
    const editor = createEditor()
    editor.zoom.to(2, { x: 0, y: 0 })

    editor.shapes.rect.draw({ fill: 'red' })
    dragPointer(editor.board.stage, [
      { x: 100, y: 100 },
      { x: 300, y: 200 }
    ])

    const [rect] = editor.board.shapes
    expect(rect.node.getClientRect()).toEqual({
      x: 100,
      y: 100,
      width: 200,
      height: 100
    })
  })

  it('should select the shapes inside the zone', () => {
    const editor = createEditor()
    const rect = editor.shapes.rect.insert(shapeConfig)
    editor.shapes.rect.insert({ ...shapeConfig, x: 400 })
    editor.zoom.to(2, { x: 0, y: 0 })

    dragPointer(editor.board.stage, [
      { x: 150, y: 150 },
      { x: 410, y: 310 }
    ])

    expect(editor.selection.list).toEqual([rect])
  })

  it('should flip and rotate like on the normal scale', () => {
    const [normal, zoomed] = [1, 2].map(scale => {
      const editor = createEditor()
      editor.zoom.to(scale)

      const rect = editor.shapes.rect.insert(shapeConfig)
      rect.flipX()
      rect.rotate(30)

      return rect.node.position()
    })

    expect(zoomed.x).toBeCloseTo(normal.x)
    expect(zoomed.y).toBeCloseTo(normal.y)
  })

  it('should snap to the edges of the board', () => {
    const editor = createEditor({ snapToGrid: {} })
    editor.zoom.to(2, { x: 100, y: 100 })
    const rect = editor.shapes.rect.insert(shapeConfig)

    const release = dragNode(rect.node, [{ x: -197, y: 0 }])
    const [line] = editor.board.layer.find('Line')

    expect(rect.x()).toBe(0)
    expect(line.getClientRect({ skipStroke: true })).toMatchObject({
      x: -100,
      y: 0,
      height: editor.board.stage.height()
    })

    release()
  })

  it('should not be part of the exported json', () => {
    const editor = createEditor()
    const json = editor.export.toJson()

    editor.zoom.to(2)

    expect(editor.export.toJson()).toEqual(json)
    expect(editor.zoom.scale).toBe(2)
  })

  it('should show the whole board while cropping', () => {
    const editor = createEditor()
    editor.zoom.to(2)

    editor.cropper.start()
    editor.zoom.to(3)
    expect(editor.zoom.scale).toBe(1)

    editor.cropper.stop()
    editor.zoom.to(3)
    expect(editor.zoom.scale).toBe(3)
  })

  it('should crop the same area like on the normal scale', async () => {
    const createCroppedRect = async (scale: number) => {
      const editor = createEditor()
      const rect = editor.shapes.rect.insert(shapeConfig)
      editor.zoom.to(scale)

      await editor.cropper.crop({
        rect: { x: 50, y: 50, width: 640, height: 360 }
      })

      return rect.node.getClientRect()
    }

    expect(await createCroppedRect(2)).toEqual(await createCroppedRect(1))
  })
})
