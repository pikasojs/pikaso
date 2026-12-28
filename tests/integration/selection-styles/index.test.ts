import Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import { dragHandle } from '../../../jest/utils/drag-handle'

import type {} from 'jest-canvas-mock'
import type Pikaso from '../../../src'
import type { Point } from '../../../src/types'

const COLOR = '#1a73f0'

/**
 * Returns a handle of the selection
 */
function getHandle({ selection }: Pikaso, name: string) {
  return selection.transformer.findOne<Konva.Rect>(`.${name}`)!
}

/**
 * Returns the center of a handle on the board
 */
function getCenter(editor: Pikaso, name: string): Point {
  const handle = getHandle(editor, name)
  const { x, y } = handle.getAbsoluteTransform().point({
    x: handle.width() / 2,
    y: handle.height() / 2
  })

  return { x: Math.round(x), y: Math.round(y) }
}

/**
 * Draws the board and returns the first corner of each outline
 */
function getOutlines({ board }: Pikaso): Point[] {
  const context = board.layer.getNativeCanvasElement().getContext('2d')!

  context.__clearEvents()
  board.layer.draw()

  return context
    .__getEvents()
    .filter(({ type, props }) => type === 'moveTo' && props.y > 0)
    .map(({ props }) => ({ x: props.x, y: props.y }))
}

/**
 * Fires an event of the pointer on the stage
 */
function firePointer({ board }: Pikaso, name: string, { x, y }: Point) {
  board.stage.setPointersPositions({ clientX: x, clientY: y })
  board.stage.fire(name, { target: board.stage, evt: {} })
}

/**
 * Shows the board in another size on the screen
 */
function resizeOnScreen({ board }: Pikaso, scale: number) {
  jest
    .spyOn(board.stage.content, 'getBoundingClientRect')
    .mockReturnValue({ width: board.stage.width() * scale } as DOMRect)
}

const large = { x: 400, y: 200, width: 300, height: 200, fill: 'red' }

describe('Selection styles', () => {
  describe('Settings', () => {
    it('should use the color of the border for the edge of the handles', () => {
      const editor = createEditor({ transformer: { borderStroke: 'green' } })
      editor.shapes.rect.insert(large).select()

      expect(editor.selection.transformer.borderStroke()).toBe('green')
      expect(getHandle(editor, 'top-left').stroke()).toBe('green')
    })

    it('should prefer the settings of the app', () => {
      const editor = createEditor({
        transformer: { anchorSize: 20, anchorStroke: 'black' }
      })
      editor.shapes.rect.insert(large).select()

      expect(getHandle(editor, 'top-left').width()).toBe(20)
      expect(getHandle(editor, 'top-left').stroke()).toBe('black')
    })

    it('should prefer the settings of the shape', () => {
      const editor = createEditor()
      const rect = editor.shapes.rect.insert(large)
      rect.config.transformer = { borderStroke: 'red' }
      rect.select()

      expect(getHandle(editor, 'top-left').stroke()).toBe('red')
    })

    it('should call the style function of the app last', () => {
      const editor = createEditor({
        transformer: { anchorStyleFunc: handle => handle.fill('yellow') }
      })
      editor.shapes.rect.insert(large).select()

      expect(getHandle(editor, 'top-left').fill()).toBe('yellow')
      expect(getHandle(editor, 'top-center').width()).toBe(18)
    })
  })

  describe('Handles', () => {
    it('should have the same size on the screen', () => {
      const editor = createEditor()
      resizeOnScreen(editor, 0.25)

      editor.shapes.rect.insert(large).select()

      expect(getHandle(editor, 'top-left').width()).toBe(12 * 4)
      expect(editor.selection.transformer.borderStrokeWidth()).toBe(1.5 * 4)
    })

    it('should keep the size on the screen when the board is rescaled', async () => {
      const editor = createEditor()
      editor.shapes.rect.insert(large).select()

      resizeOnScreen(editor, 0.5)
      editor.board.rescale()
      await new Promise(requestAnimationFrame)

      expect(getHandle(editor, 'top-left').width()).toBe(12 * 2)
    })

    it('should not draw the board that was replaced', async () => {
      const editor = createEditor()
      const { layer } = editor.board

      editor.reset()
      await new Promise(requestAnimationFrame)

      const draw = jest.spyOn(layer, 'draw')
      editor.board.rescale()
      await new Promise(requestAnimationFrame)

      expect(draw).not.toHaveBeenCalled()
    })

    it('should look the same after the workspace is loaded', async () => {
      const editor = createEditor()
      editor.shapes.rect.insert(large)

      await editor.load(editor.export.toJson())
      editor.selection.selectAll()

      expect(getHandle(editor, 'top-left').stroke()).toBe(COLOR)
      expect(getHandle(editor, 'top-left').width()).toBe(12)
    })

    it('should be bars on the sides', () => {
      const editor = createEditor()
      editor.shapes.rect.insert(large).select()

      expect(getHandle(editor, 'top-center').size()).toEqual({
        width: 18,
        height: 6
      })
      expect(getHandle(editor, 'middle-left').size()).toEqual({
        width: 6,
        height: 18
      })
      expect(getCenter(editor, 'top-center')).toEqual({ x: 550, y: 200 })
    })

    it('should move away from a small shape', () => {
      const editor = createEditor()
      editor.shapes.rect
        .insert({ x: 400, y: 200, width: 20, height: 20 })
        .select()

      expect(getCenter(editor, 'top-left')).toEqual({ x: 392, y: 192 })
      expect(getCenter(editor, 'bottom-right')).toEqual({ x: 428, y: 228 })
    })

    it('should have the distance of the app', () => {
      const editor = createEditor({ transformer: { padding: 5 } })
      resizeOnScreen(editor, 0.5)

      editor.shapes.rect.insert(large).select()

      expect(getCenter(editor, 'top-left')).toEqual({ x: 390, y: 190 })
    })

    it('should follow the size of the shape', () => {
      const editor = createEditor()
      const rect = editor.shapes.rect.insert({ ...large, height: 20 })
      rect.select()

      rect.update({ height: 200 })
      editor.board.layer.draw()

      expect(getCenter(editor, 'top-left')).toEqual({ x: 400, y: 200 })
    })

    it('should hide the bars that have no space', () => {
      const editor = createEditor()
      editor.shapes.rect.insert({ ...large, height: 10 }).select()

      expect(getHandle(editor, 'middle-left').visible()).toBe(false)
      expect(getHandle(editor, 'top-center').visible()).toBe(true)
    })

    it('should keep the bars of a text', () => {
      const editor = createEditor()
      editor.shapes.text
        .insert({ x: 400, y: 200, text: 'A', fontSize: 10 })
        .select()

      expect(getHandle(editor, 'middle-left').visible()).toBe(true)
    })

    it('should keep the only bars of a shape', () => {
      const editor = createEditor({
        transformer: { enabledAnchors: ['middle-left', 'middle-right'] }
      })
      editor.shapes.rect.insert({ ...large, height: 10 }).select()

      expect(getHandle(editor, 'middle-left').visible()).toBe(true)
    })

    it('should be filled with the color under the pointer', () => {
      const editor = createEditor()
      editor.shapes.rect.insert(large).select()
      const handle = getHandle(editor, 'top-left')

      handle.fire('mouseenter')
      expect(handle.fill()).toBe(COLOR)
      expect(getHandle(editor, 'top-right').fill()).toBe('#fff')

      handle.fire('mouseleave')
      expect(handle.fill()).toBe('#fff')
    })

    it('should be filled with the color while it is dragged', () => {
      const editor = createEditor()
      const colors: unknown[] = []

      editor.shapes.rect.insert(large).select()
      editor.on('selection:transform', () => {
        colors.push(getHandle(editor, 'bottom-right').fill())
      })

      dragHandle(editor.selection.transformer, 'bottom-right', [
        { x: 10, y: 10 },
        { x: 50, y: 50 }
      ])

      expect(colors.pop()).toBe(COLOR)
    })
  })

  describe('Edge of the board', () => {
    const { width, height } = { width: 1280, height: 720 }

    it.each([
      { x: 0, y: 0, rotation: 0 },
      { x: 300, y: -200, rotation: 30 }
    ])('should show the whole handles of a shape at %p', attributes => {
      const editor = createEditor()
      editor.shapes.rect.insert({ ...attributes, width, height }).select()

      editor.selection.transformer
        .find<Konva.Rect>('._anchor')
        .forEach(handle => {
          const rect = handle.getClientRect({ skipShadow: true })

          expect(rect.x).toBeGreaterThanOrEqual(0)
          expect(rect.y).toBeGreaterThanOrEqual(0)
          expect(rect.x + rect.width).toBeLessThanOrEqual(width)
          expect(rect.y + rect.height).toBeLessThanOrEqual(height)
        })
    })

    it('should place a bar in the middle of the visible side', () => {
      const editor = createEditor()
      editor.shapes.rect
        .insert({ x: -300, y: 200, width: 700, height: 200 })
        .select()

      expect(getCenter(editor, 'top-center').x).toBeGreaterThan(195)
      expect(getCenter(editor, 'top-center').x).toBeLessThan(210)
    })

    it('should keep the corners of a rotated shape at its border', () => {
      const editor = createEditor()
      editor.shapes.rect
        .insert({ x: 100, y: 200, width: 300, height: 300, rotation: 45 })
        .select()

      // the left corner is 112 pixels outside, and the box is 45 degrees wide
      const { x, y } = getCenter(editor, 'bottom-left')
      const distance = Math.abs(y - (200 + 300 * Math.SQRT1_2))

      expect(x).toBeGreaterThan(0)
      expect(distance).toBeLessThan(2)
    })

    it('should not show handles of a shape outside the board', () => {
      const editor = createEditor()
      editor.shapes.rect
        .insert({ x: 2000, y: 200, width: 300, height: 200 })
        .select()

      expect(getCenter(editor, 'top-left')).toEqual({ x: 2000, y: 200 })
      expect(getCenter(editor, 'rotater').x).toBe(2150)
    })

    it('should resize from the real corner', () => {
      const editor = createEditor()
      const rect = editor.shapes.rect.insert({
        x: 200,
        y: 200,
        width: 1200,
        height: 200
      })
      rect.select()

      dragHandle(editor.selection.transformer, 'middle-right', [
        { x: -300, y: 0 }
      ])

      expect(rect.node.getClientRect().x).toBeCloseTo(200)
      expect(rect.node.getClientRect().width).toBeCloseTo(900)
    })
  })

  describe('Rotate button', () => {
    it('should be below the shape', () => {
      const editor = createEditor()
      editor.shapes.rect.insert(large).select()

      expect(getCenter(editor, 'rotater')).toEqual({ x: 550, y: 426 })
    })

    it('should be above a shape at the bottom of the board', () => {
      const editor = createEditor()
      editor.shapes.rect.insert({ ...large, y: 500 }).select()

      expect(getCenter(editor, 'rotater')).toEqual({ x: 550, y: 474 })
    })

    it('should be inside a shape that fills the board', () => {
      const editor = createEditor()
      editor.shapes.rect
        .insert({ x: 0, y: -100, width: 1280, height: 1000 })
        .select()

      const button = getCenter(editor, 'rotater')
      const bar = getCenter(editor, 'bottom-center')

      // the half of the button and the half of the bar
      expect(button.x).toBe(640)
      expect(bar.y - button.y).toBeGreaterThan(13 + 3)
    })

    it('should be above the shape when the size is shown below', () => {
      const editor = createEditor({ measurement: { margin: 20 } })
      editor.shapes.rect.insert(large).select()

      expect(getCenter(editor, 'rotater')).toEqual({ x: 550, y: 174 })
    })

    it('should not cover the size of the shape', () => {
      const editor = createEditor({ measurement: { margin: 5 } })
      editor.shapes.rect.insert({ ...large, y: 5 }).select()

      const { y } = editor.board.layer
        .find<Konva.Label>('Label')
        .find(label => label.visible())!
        .position()

      expect(y).toBeGreaterThan(getCenter(editor, 'rotater').y + 13)
    })

    it('should use the side of the app', () => {
      const editor = createEditor({
        transformer: { rotateAnchorAngle: 0, rotateAnchorOffset: 40 }
      })
      editor.shapes.rect.insert(large).select()

      expect(getCenter(editor, 'rotater')).toEqual({ x: 550, y: 160 })
    })

    it('should stay on its side while it is dragged', () => {
      const editor = createEditor()
      const angles: number[] = []

      // turned to the left, the button has no space at the edge of the board
      editor.shapes.rect
        .insert({ x: 50, y: 100, width: 100, height: 400 })
        .select()
      editor.on('selection:transform', () => {
        editor.board.layer.draw()
        angles.push(editor.selection.transformer.rotateAnchorAngle())
      })

      dragHandle(editor.selection.transformer, 'rotater', [
        { x: -40, y: -100 },
        { x: -90, y: -226 },
        { x: -90, y: -200 }
      ])

      expect(new Set(angles)).toEqual(new Set([180]))
    })
  })

  describe('Angle', () => {
    it('should be shown while a shape is rotated', () => {
      const editor = createEditor()
      const angles: string[] = []

      editor.shapes.rect.insert(large).select()
      editor.on('selection:transform', () => {
        const text = editor.board.layer.findOne<Konva.Text>('Text')
        angles.push(text?.text() ?? '')
      })

      // from below the center to its left side
      dragHandle(editor.selection.transformer, 'rotater', [
        { x: -126, y: -126 }
      ])

      expect(angles).toEqual(['90°'])
      expect(editor.board.layer.findOne('Text')).toBeUndefined()
    })

    it('should be shown while a shape is rotated from its corner', () => {
      const editor = createEditor({ transformer: { rotateMode: 'corners' } })
      const angles: unknown[] = []

      editor.shapes.rect.insert(large).select()
      editor.on('selection:transform', () => {
        angles.push(editor.board.layer.findOne<Konva.Text>('Text')?.text())
      })

      dragHandle(editor.selection.transformer, 'rotater-bottom-right', [
        { x: -300, y: 0 }
      ])

      expect(angles).toEqual([expect.stringMatching(/^\d+°$/)])
    })

    it('should not be shown while a shape is resized', () => {
      const editor = createEditor()
      const labels: unknown[] = []

      editor.shapes.rect.insert(large).select()
      editor.on('selection:transform', () => {
        labels.push(editor.board.layer.findOne('Label'))
      })

      dragHandle(editor.selection.transformer, 'bottom-right', [
        { x: 50, y: 50 }
      ])

      expect(labels).toEqual([undefined])
    })
  })

  describe('Outline', () => {
    const insertCircle = (editor: Pikaso, x: number) =>
      editor.shapes.circle.insert({ x, y: 300, radius: 50 })

    it('should be around the shape under the pointer', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)

      circle.node.fire('mouseover')
      expect(getOutlines(editor)).toEqual([{ x: 150, y: 250 }])

      circle.node.fire('mouseout')
      expect(getOutlines(editor)).toEqual([])
    })

    it('should follow the rotation and the zoom', () => {
      const editor = createEditor()
      const rect = editor.shapes.rect.insert({ ...large, rotation: 90 })

      editor.board.zoom.to(2)
      rect.node.fire('mouseover')

      expect(getOutlines(editor)).toEqual([{ x: 400, y: 200 }])
    })

    it('should have the same width at any zoom', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)
      const context = editor.board.layer
        .getNativeCanvasElement()
        .getContext('2d')!
      const widths: number[] = []

      editor.board.zoom.to(2)
      circle.node.fire('mouseover')
      jest
        .spyOn(context, 'stroke')
        .mockImplementation(() => widths.push(context.lineWidth))
      editor.board.layer.draw()

      expect(widths).toContain(0.75)
    })

    it('should be around the whole group', () => {
      const editor = createEditor()
      const circles = [insertCircle(editor, 200), insertCircle(editor, 400)]
      editor.board.groups.attach(circles, 'circles')

      circles[1].node.fire('mouseover', {}, true)

      expect(getOutlines(editor)).toEqual([{ x: 150, y: 250 }])
    })

    it('should be around a selectable background image', async () => {
      const editor = createEditor()
      await editor.loadFromUrl('400x300')
      const { image } = editor.board.background
      image.isSelectable = true
      image.node.y(100)

      image.node.fire('mouseover')

      expect(getOutlines(editor)).toEqual([{ x: image.x(), y: 100 }])
    })

    it('should not be around the selected shape', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)
      circle.select()

      circle.node.fire('mouseover')

      expect(getOutlines(editor)).not.toContainEqual({ x: 150, y: 250 })
    })

    it('should not be around another shape while resizing', () => {
      const editor = createEditor()
      const outlines: Point[] = []

      editor.shapes.rect.insert(large).select()
      insertCircle(editor, 200).node.fire('mouseover')
      editor.on('selection:transform', () => {
        outlines.push(...getOutlines(editor))
      })

      dragHandle(editor.selection.transformer, 'bottom-right', [
        { x: 50, y: 50 }
      ])

      expect(outlines).not.toContainEqual({ x: 150, y: 250 })
    })

    it('should not be around a shape that cannot be selected', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)
      circle.isSelectable = false

      circle.node.fire('mouseover')

      expect(getOutlines(editor)).toEqual([])
    })

    it('should not be shown while drawing', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)

      circle.node.fire('mouseover')
      editor.shapes.circle.draw({ fill: 'red' })

      expect(getOutlines(editor)).toEqual([])
    })

    it('should not be around a deleted shape', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)

      circle.node.fire('mouseover')
      circle.delete()

      expect(getOutlines(editor)).toEqual([])
    })

    it('should be around each of several selected shapes', () => {
      const editor = createEditor()
      insertCircle(editor, 200)
      insertCircle(editor, 400)

      editor.selection.selectAll()

      expect(getOutlines(editor)).toEqual(
        expect.arrayContaining([
          { x: 150, y: 250 },
          { x: 350, y: 250 }
        ])
      )
    })

    it('should stay around a shape while it is dragged', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)
      circle.select()

      circle.node.startDrag()
      expect(getOutlines(editor)).toEqual([{ x: 150, y: 250 }])

      circle.node.stopDrag()
      expect(getOutlines(editor)).not.toContainEqual({ x: 150, y: 250 })
    })

    it('should be around the shapes that the area selects', () => {
      const editor = createEditor()
      const circle = insertCircle(editor, 200)
      insertCircle(editor, 600)

      firePointer(editor, 'mousedown', { x: 50, y: 50 })
      expect(getOutlines(editor)).toEqual([])

      firePointer(editor, 'mousemove', { x: 220, y: 320 })
      expect(getOutlines(editor)).toEqual([{ x: 150, y: 250 }])

      firePointer(editor, 'mouseup', { x: 220, y: 320 })
      expect(editor.selection.list).toEqual([circle])
    })

    it('should not be exported', () => {
      const editor = createEditor()
      insertCircle(editor, 200).node.fire('mouseover')
      const drawn: Point[] = []
      const { moveTo } = CanvasRenderingContext2D.prototype

      jest
        .spyOn(CanvasRenderingContext2D.prototype, 'moveTo')
        .mockImplementation(function (this: CanvasRenderingContext2D, x, y) {
          drawn.push({ x, y })
          moveTo.call(this, x, y)
        })

      editor.export.toImage()

      expect(drawn).toEqual([])
      jest.restoreAllMocks()
    })
  })

  describe('Area', () => {
    const getArea = ({ board }: Pikaso) =>
      board.layer.find<Konva.Rect>('Rect').find(node => !node.visible())!

    it('should have a light tint of the color', () => {
      const editor = createEditor({ transformer: { borderStroke: 'red' } })
      const area = getArea(editor)

      expect(area.stroke()).toBe('red')
      expect(area.fill()).toBe('rgba(255, 0, 0, 0.12)')
    })

    it('should prefer the settings of the app', () => {
      const editor = createEditor({ selection: { zone: { fill: 'blue' } } })

      expect(getArea(editor).fill()).toBe('blue')
    })
  })
})
