import { createEditor } from '../../../jest/utils/create-editor'
import { dragNode } from '../../../jest/utils/drag-node'
import { dragPointer } from '../../../jest/utils/drag-pointer'

import type {} from 'jest-canvas-mock'
import type Pikaso from '../../../src'
import type { ShapeModel } from '../../../src/shape/ShapeModel'
import type { Point, Settings } from '../../../src/types'

const size = { width: 40, height: 40, fill: 'red' }

describe('Opening a group', () => {
  describe('Double click', () => {
    it('should select the shape under the pointer', () => {
      const { editor, photo } = createCard()

      doubleClick(photo)

      expect(editor.selection.list).toEqual([photo])
    })

    it('should let a press select another shape of the group', () => {
      const { editor, photo, badge } = createCard()

      doubleClick(photo)
      press(badge)
      expect(editor.selection.list).toEqual([badge])

      press(photo, { shiftKey: true })
      expect(editor.selection.list).toEqual([badge, photo])
    })

    it('should open one level of a group in another group', () => {
      const { editor, photo, container } = createCard()
      editor.board.groups.attach([container], 'page')
      const page = editor.board.groups.find('page')!.container

      press(photo)
      expect(editor.selection.list).toEqual([page])

      doubleClick(photo)
      expect(editor.selection.list).toEqual([container])

      doubleClick(photo)
      expect(editor.selection.list).toEqual([photo])

      dragNode(photo.node, [{ x: 30, y: 0 }])()
      expect([photo.x(), container.x(), page.x()]).toEqual([130, 0, 0])
    })

    it('should select a text if editing is disabled', () => {
      const { editor } = createCard({ text: { editable: false } })
      const title = editor.shapes.text.insert({ text: 'Pikaso', fontSize: 40 })
      editor.board.groups.attach([title], 'card')

      doubleClick(title)

      expect(title.isEditing).toBe(false)
      expect(editor.selection.list).toEqual([title])
    })

    it('should do nothing on a shape without a group', () => {
      const { editor, photo } = createCard()
      const rect = editor.shapes.rect.insert({ x: 400, y: 400, ...size })

      press(rect)
      doubleClick(rect)
      expect(editor.selection.list).toEqual([rect])

      doubleClick(photo)
      doubleClick(photo)
      expect(editor.selection.list).toEqual([photo])
    })

    it('should do nothing if the board is not interactive', () => {
      const { editor, photo } = createCard({
        selection: { interactive: false }
      })

      doubleClick(photo)

      expect(editor.selection.list).toEqual([])
      expect(photo.node.draggable()).toBe(false)
    })

    it('should do nothing if the group or the shape is locked', () => {
      const { editor, photo, badge, container } = createCard()

      photo.isSelectable = false
      doubleClick(photo)
      expect(editor.selection.list).toEqual([])
      expect(badge.node.draggable()).toBe(false)

      container.isSelectable = false
      doubleClick(badge)
      expect(editor.selection.list).toEqual([])
    })

    it('should do nothing while drawing', () => {
      const { editor, photo } = createCard()

      editor.shapes.pencil.draw({ stroke: 'red' })
      doubleClick(photo)

      expect(editor.selection.list).toEqual([])
    })
  })

  describe('Dragging', () => {
    it('should move the whole group before the double click', () => {
      const { photo, container } = createCard()

      dragNode(photo.node, [{ x: 30, y: 20 }])()

      expect(container.node.position()).toEqual({ x: 30, y: 20 })
      expect(photo.node.position()).toEqual({ x: 100, y: 100 })
    })

    it('should move only the shape as one step', () => {
      const { editor, photo, container } = createCard()
      const steps = editor.history.getList().length

      doubleClick(photo)
      dragNode(photo.node, [
        { x: 10, y: 0 },
        { x: 30, y: 20 }
      ])()

      expect(photo.node.position()).toEqual({ x: 130, y: 120 })
      expect(container.node.position()).toEqual({ x: 0, y: 0 })
      expect(editor.history.getList().length).toBe(steps + 1)

      editor.undo()
      expect(photo.node.position()).toEqual({ x: 100, y: 100 })
    })

    it('should move the selected shapes together', () => {
      const { photo, badge } = createCard()

      doubleClick(photo)
      press(badge, { shiftKey: true })
      dragNode(photo.node, [
        { x: 10, y: 0 },
        { x: 30, y: 20 }
      ])()

      expect(photo.node.position()).toEqual({ x: 130, y: 120 })
      expect(badge.node.position()).toEqual({ x: 230, y: 120 })
    })

    it('should follow the pointer in a rotated and scaled group', () => {
      const { photo, container } = createCard()
      container.update({ x: 200, rotation: 30, scaleX: 2, scaleY: 0.5 })
      const start = photo.node.getAbsolutePosition()

      doubleClick(photo)
      dragNode(photo.node, [{ x: 30, y: 20 }])()

      const { x, y } = photo.node.getAbsolutePosition()
      expect(x - start.x).toBeCloseTo(30)
      expect(y - start.y).toBeCloseTo(20)
      expect(container.node.position()).toEqual({ x: 200, y: 0 })
    })

    it('should only emit the events of the shape', () => {
      const { editor, photo } = createCard()
      const events: Array<[string, ShapeModel[] | undefined]> = []

      doubleClick(photo)
      editor.on(['shape:dragstart', 'shape:dragmove', 'shape:dragend'], e => {
        events.push([e.name, e.shapes])
      })
      dragNode(photo.node, [{ x: 30, y: 20 }])()

      expect(events).toEqual([
        ['shape:dragstart', [photo]],
        ['shape:dragmove', [photo]],
        ['shape:dragend', [photo]]
      ])
    })

    it('should not move the group with a locked shape', () => {
      const { editor, photo, badge, container } = createCard()
      badge.isSelectable = false

      doubleClick(photo)
      dragNode(badge.node, [{ x: 30, y: 20 }])()

      expect(container.node.position()).toEqual({ x: 0, y: 0 })
      expect(badge.node.position()).toEqual({ x: 200, y: 100 })
      expect(editor.selection.list).toEqual([photo])
    })

    it('should work again after undo', () => {
      const { editor, photo } = createCard()

      doubleClick(photo)
      dragNode(photo.node, [{ x: 30, y: 20 }])()
      editor.undo()
      dragNode(photo.node, [{ x: 50, y: 0 }])()

      expect(photo.node.position()).toEqual({ x: 150, y: 100 })
    })

    it.each<[string, (card: Card) => void]>([
      [
        'leaving the group',
        ({ photo }) => {
          photo.group = null
        }
      ],
      ['ungrouping', ({ editor }) => editor.board.groups.ungroup('card')]
    ])('should work after undoing %s in an open group', (_, action) => {
      const card = createCard()
      const { editor, photo, container } = card

      doubleClick(photo)
      action(card)
      editor.undo()
      dragNode(photo.node, [{ x: 30, y: 20 }])()

      expect(photo.node.position()).toEqual({ x: 130, y: 120 })
      expect(container.node.position()).toEqual({ x: 0, y: 0 })
    })

    it('should move the shape with a selected shape outside of the group', () => {
      const { editor, photo, container } = createCard()
      const rect = editor.shapes.rect.insert({ x: 400, y: 400, ...size })

      doubleClick(photo)
      press(rect, { shiftKey: true })
      dragNode(rect.node, [
        { x: 10, y: 0 },
        { x: 30, y: 20 }
      ])()

      expect(rect.node.position()).toEqual({ x: 430, y: 420 })
      expect(photo.node.position()).toEqual({ x: 130, y: 120 })
      expect(container.node.position()).toEqual({ x: 0, y: 0 })

      editor.undo()
      expect(rect.node.position()).toEqual({ x: 400, y: 400 })
      expect(photo.node.position()).toEqual({ x: 100, y: 100 })
    })

    it('should move a copy of the shape', () => {
      const { editor, photo, container } = createCard()

      doubleClick(photo)
      const [copy] = editor.selection.duplicate()
      dragNode(copy.node, [{ x: 30, y: 0 }])()

      expect(copy.node.position()).toEqual({ x: 140, y: 110 })
      expect(container.node.position()).toEqual({ x: 0, y: 0 })
    })

    it('should work again after cropping the shape', async () => {
      const { editor, photo, badge, container } = createCard()
      const image = await editor.shapes.image.insert('400x300', {
        x: 300,
        y: 300
      })
      editor.board.groups.attach([image], 'card')

      doubleClick(image)
      image.startCropping()
      dragNode(image.node, [{ x: 30, y: 0 }])()
      expect(image.x()).toBe(300)

      press(badge)
      dragNode(image.node, [{ x: 30, y: 0 }])()

      expect(image.x()).toBe(330)
      expect(container.x()).toBe(0)
      expect(photo.x()).toBe(100)
    })

    it('should move a shape that joins the group', () => {
      const { editor, photo, container } = createCard()
      const rect = editor.shapes.rect.insert({ x: 400, y: 400, ...size })

      doubleClick(photo)
      editor.board.groups.attach([rect], 'card')
      dragNode(rect.node, [{ x: 30, y: 0 }])()

      expect(rect.node.position()).toEqual({ x: 430, y: 400 })
      expect(container.node.position()).toEqual({ x: 0, y: 0 })
    })
  })

  describe('Closing', () => {
    const expectClosed = ({ photo, container }: Card) => {
      const position = photo.node.position()

      dragNode(photo.node, [{ x: 30, y: 20 }])()

      expect(photo.node.position()).toEqual(position)
      expect(container.node.position()).toEqual({ x: 30, y: 20 })
    }

    it.each<[string, (card: Card) => void]>([
      [
        'a click on the board',
        ({ editor }) => dragPointer(editor.board.stage, [{ x: 600, y: 600 }])
      ],
      [
        'Escape',
        () =>
          window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
      ],
      [
        'a press on another shape',
        ({ editor }) =>
          press(editor.shapes.rect.insert({ x: 400, y: 400, ...size }))
      ],
      [
        'adding a shape outside of the group',
        ({ editor }) =>
          press(editor.shapes.rect.insert({ x: 400, y: 400, ...size }), {
            shiftKey: true
          })
      ],
      ['deleting the shape', ({ editor }) => editor.selection.delete()],
      ['selecting all shapes', ({ editor }) => editor.selection.selectAll()]
    ])('should happen after %s', (_, close) => {
      const card = createCard()

      doubleClick(card.badge)
      close(card)

      expectClosed(card)
    })

    it.each<[string, (card: Card) => void]>([
      [
        'leaving the group',
        ({ photo }) => {
          photo.group = null
        }
      ],
      [
        'joining another group',
        ({ photo }) => {
          photo.group = 'other'
        }
      ],
      [
        'deleting the group',
        ({ editor }) => editor.board.groups.delete('card')
      ],
      ['ungrouping', ({ editor }) => editor.board.groups.ungroup('card')]
    ])('should be kept after undoing %s', (_, action) => {
      const card = createCard()

      doubleClick(card.photo)
      action(card)
      card.editor.selection.deselectAll()
      card.editor.undo()

      expectClosed(card)
    })

    it('should be kept when undo brings a shape back from an open group', () => {
      const card = createCard()

      card.photo.group = 'other'
      doubleClick(card.photo)
      card.editor.undo()

      expectClosed(card)
    })

    it('should let a shape that left the group move after redo', () => {
      const { editor, photo } = createCard()

      doubleClick(photo)
      photo.group = null
      editor.selection.deselectAll()
      editor.undo()
      editor.redo()
      dragNode(photo.node, [{ x: 30, y: 20 }])()

      expect(photo.node.position()).toEqual({ x: 130, y: 120 })
    })

    it('should keep a copy of the group closed', () => {
      const { editor, photo, container } = createCard()

      doubleClick(photo)
      const copy = container.duplicate()
      const children = editor.board.groups.find(copy.name)!.children

      expect(children.map(({ node }) => node.draggable())).toEqual([
        false,
        false
      ])
    })

    it('should keep a shape in its place that is selectable again', () => {
      const card = createCard()

      card.photo.isSelectable = false
      card.photo.isSelectable = true

      expectClosed(card)
    })
  })

  describe('Snap grid', () => {
    it('should use the other shapes of the group', () => {
      const { photo, badge } = createCard({ snapToGrid: {} })
      badge.update({ y: 300 })

      doubleClick(photo)
      dragNode(photo.node, [{ x: 97, y: 40 }])()

      expect(photo.x()).toBe(badge.x())
    })

    it('should ignore the box of the group', () => {
      const { photo } = createCard({ snapToGrid: {} })

      doubleClick(photo)
      // the shape is the left side of the group
      dragNode(photo.node, [{ x: -13, y: 33 }])()

      expect(photo.node.position()).toEqual({ x: 87, y: 133 })
    })
  })

  describe('Outline', () => {
    it('should be around the group and the shape under the pointer', () => {
      const { editor, photo, badge } = createCard()

      doubleClick(photo)
      expect(getOutlines(editor)).toEqual([{ x: 100, y: 100 }])

      badge.node.fire('mouseover', {}, true)
      expect(getOutlines(editor)).toEqual([
        { x: 100, y: 100 },
        { x: 200, y: 100 }
      ])
    })

    it('should be removed when the group is closed', () => {
      const { editor, photo, badge } = createCard()

      doubleClick(photo)
      badge.node.fire('mouseover', {}, true)
      editor.selection.deselectAll()

      expect(getOutlines(editor)).toEqual([])
    })
  })

  it('should not change the JSON', () => {
    const { editor, photo } = createCard()
    const json = editor.export.toJson()

    doubleClick(photo)

    expect(editor.export.toJson()).toEqual(json)
  })
})

type Card = ReturnType<typeof createCard>

/**
 * Creates a group of two shapes
 */
function createCard(settings: Partial<Settings> = {}) {
  const editor = createEditor(settings)
  const photo = editor.shapes.rect.insert({ x: 100, y: 100, ...size })
  const badge = editor.shapes.rect.insert({ x: 200, y: 100, ...size })
  const { container } = editor.board.groups.attach([photo, badge], 'card')

  return { editor, photo, badge, container }
}

/**
 * Clicks twice on a shape
 */
function doubleClick({ node }: ShapeModel) {
  node.fire('dblclick', { evt: new MouseEvent('dblclick') }, true)
}

/**
 * Presses the mouse on a shape and releases it
 */
function press({ node }: ShapeModel, options: MouseEventInit = {}) {
  dragNode(node, [{ x: 0, y: 0 }], options)()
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
