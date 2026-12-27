import { createEditor } from '../../../jest/utils/create-editor'
import { dragNode } from '../../../jest/utils/drag-node'

import type Pikaso from '../../../src'
import type { Settings } from '../../../src/types'

describe('Snap Grid', () => {
  const size = { width: 100, height: 100 }

  const createSnapEditor = (options: Partial<Settings> = {}) =>
    createEditor({ snapToGrid: {}, ...options })

  const getLines = (editor: Pikaso) =>
    editor.board.layer.find('Line').map(line => line.attrs)

  describe('State', () => {
    it('should be disabled by default', () => {
      expect(createEditor().snapGrid.isActive).toBe(false)
    })

    it('should be enabled by the settings', () => {
      expect(createSnapEditor().snapGrid.isActive).toBe(true)
    })

    it('should snap after enabling', () => {
      const editor = createEditor()
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })

      editor.snapGrid.enable()
      dragNode(shape.node, [{ x: -97, y: 0 }])()

      expect(editor.snapGrid.isActive).toBe(true)
      expect(shape.x()).toBe(0)
    })

    it('should not snap after disabling', () => {
      const editor = createSnapEditor()
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })

      editor.snapGrid.disable()
      dragNode(shape.node, [{ x: -97, y: 0 }])()

      expect(editor.snapGrid.isActive).toBe(false)
      expect(shape.x()).toBe(3)
    })

    it('should remove the lines when it is disabled during a drag', () => {
      const editor = createSnapEditor()
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })

      const release = dragNode(shape.node, [{ x: -97, y: 0 }])
      expect(getLines(editor)).toHaveLength(1)

      editor.snapGrid.disable()
      expect(getLines(editor)).toHaveLength(0)

      release()
    })

    it.each([
      ['reset', async (editor: Pikaso) => editor.reset()],
      ['load', async (editor: Pikaso) => editor.load(editor.export.toJson())]
    ])('should keep the state and the options after %s', async (_, replace) => {
      const editor = createEditor()

      editor.snapGrid.enable()
      editor.snapGrid.setOffset(20)
      editor.snapGrid.setOptions({ stroke: 'red' })
      await replace(editor)

      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const release = dragNode(shape.node, [{ x: -85, y: 0 }])

      expect(shape.x()).toBe(0)
      expect(getLines(editor)).toMatchObject([{ stroke: 'red' }])

      release()
    })

    it('should stay disabled after a reset', () => {
      const editor = createSnapEditor()

      editor.snapGrid.disable()
      editor.reset()

      expect(editor.snapGrid.isActive).toBe(false)
    })
  })

  describe('Lines', () => {
    it('should snap to the center of the board', () => {
      const editor = createSnapEditor()
      const { stage } = editor.board
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })

      const release = dragNode(shape.node, [
        {
          x: (stage.width() - size.width) / 2 - 100 + 3,
          y: (stage.height() - size.height) / 2 - 200 - 3
        }
      ])

      expect(shape.x()).toBe((stage.width() - size.width) / 2)
      expect(shape.y()).toBe((stage.height() - size.height) / 2)
      expect(getLines(editor)).toMatchObject([
        { x: stage.width() / 2, y: 0, points: [0, 0, 0, stage.height()] },
        { x: 0, y: stage.height() / 2, points: [0, 0, stage.width(), 0] }
      ])

      release()
    })

    it('should snap to the nearest edge of another shape', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const shape = editor.shapes.rect.insert({ x: 400, y: 450, ...size })

      const release = dragNode(shape.node, [{ x: -202, y: 0 }])

      expect(shape.x()).toBe(200)
      expect(shape.y()).toBe(450)
      expect(getLines(editor)).toMatchObject([{ x: 200 }])

      release()
    })

    it('should not snap to something farther than the offset', () => {
      const editor = createSnapEditor()
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })

      editor.snapGrid.setOffset(3)
      const release = dragNode(shape.node, [{ x: -97, y: 0 }])

      expect(shape.x()).toBe(3)
      expect(getLines(editor)).toHaveLength(0)

      release()
    })

    it('should draw the lines with the given options', () => {
      const editor = createSnapEditor()
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })

      editor.snapGrid.setOptions({ stroke: 'red', strokeWidth: 2 })
      const release = dragNode(shape.node, [{ x: -100, y: 0 }])

      expect(getLines(editor)).toMatchObject([
        { stroke: 'red', strokeWidth: 2, dash: [2, 6] }
      ])

      release()
    })

    it('should remove the lines after the drag', () => {
      const editor = createSnapEditor()
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })

      dragNode(shape.node, [{ x: -100, y: 0 }])()

      expect(getLines(editor)).toHaveLength(0)
    })

    it('should ignore the hidden shapes', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size }).hide()
      const shape = editor.shapes.rect.insert({ x: 400, y: 450, ...size })

      dragNode(shape.node, [{ x: -202, y: 0 }])()

      expect(shape.x()).toBe(198)
    })

    it('should snap to a group, not to its shapes', () => {
      const editor = createSnapEditor()
      editor.board.groups.attach(
        [
          editor.shapes.rect.insert({ x: 100, y: 200, ...size }),
          editor.shapes.rect.insert({ x: 230, y: 200, ...size })
        ],
        'group'
      )
      const shape = editor.shapes.rect.insert({ x: 500, y: 450, ...size })

      dragNode(shape.node, [{ x: -298, y: 0 }])()
      expect(shape.x()).toBe(202)

      dragNode(shape.node, [{ x: 130, y: 0 }])()
      expect(shape.x()).toBe(330)
    })
  })

  describe('Edges', () => {
    it('should ignore the shadow of the shapes', () => {
      const editor = createSnapEditor()
      const shadow = { shadowColor: '#000', shadowBlur: 20, shadowOffsetX: 30 }
      editor.shapes.rect.insert({ x: 100, y: 200, ...size, ...shadow })
      const shape = editor.shapes.rect.insert({
        x: 400,
        y: 450,
        ...size,
        ...shadow
      })

      dragNode(shape.node, [{ x: -202, y: 0 }])()

      expect(shape.x()).toBe(200)
    })

    it('should place the edges exactly on the line', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100.4, y: 200, ...size })
      const shape = editor.shapes.rect.insert({
        x: 400,
        y: 450,
        width: 77.3,
        height: 100
      })

      dragNode(shape.node, [{ x: -376, y: 0 }])()

      expect(shape.x() + shape.width()).toBeCloseTo(100.4, 10)
    })
  })

  describe('Several shapes', () => {
    const insertPair = (editor: Pikaso) => {
      const first = editor.shapes.rect.insert({ x: 400, y: 450, ...size })
      const second = editor.shapes.rect.insert({ x: 502, y: 590, ...size })

      editor.selection.multi([first, second])

      return [first, second]
    }

    it('should snap the selected shapes as one', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const [first, second] = insertPair(editor)

      dragNode(first.node, [
        { x: -100, y: 0 },
        { x: -203, y: 0 }
      ])()

      expect([first.x(), second.x()]).toEqual([200, 302])
      expect([first.y(), second.y()]).toEqual([450, 590])
    })

    it('should snap them by the edge of the last shape', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 700, y: 200, ...size })
      const [first, second] = insertPair(editor)

      dragNode(first.node, [
        { x: 50, y: 0 },
        { x: 95, y: 0 }
      ])()

      expect([first.x(), second.x()]).toEqual([498, 600])
    })

    it('should not snap the selected shapes to each other', () => {
      const editor = createSnapEditor()
      const [first, second] = insertPair(editor)

      dragNode(first.node, [
        { x: -50, y: 0 },
        { x: -90, y: 0 }
      ])()

      expect([first.x(), second.x()]).toEqual([310, 412])
    })

    it('should keep their distance when the first move is near a line', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const [first, second] = insertPair(editor)

      dragNode(first.node, [
        { x: -203, y: 0 },
        { x: -150, y: 0 }
      ])()

      expect([first.x(), second.x()]).toEqual([250, 352])
    })

    it('should keep their distance when they are dragged again', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const [first, second] = insertPair(editor)

      dragNode(first.node, [
        { x: -50, y: 0 },
        { x: -100, y: 0 }
      ])()
      dragNode(first.node, [
        { x: -103, y: 0 },
        { x: -50, y: 0 }
      ])()

      expect([first.x(), second.x()]).toEqual([250, 352])
    })

    it('should not move a locked shape of the selection', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const [first, second] = insertPair(editor)
      second.isSelectable = false
      editor.selection.multi([first, second])
      const release = dragNode(first.node, [{ x: -100, y: 0 }])
      const x = second.x()

      window.dispatchEvent(
        new MouseEvent('mousemove', { clientX: 400 - 203, clientY: 450 })
      )
      release()

      expect(second.x()).toBe(x)
    })

    it('should undo the drag of all of them', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const [first, second] = insertPair(editor)

      dragNode(first.node, [
        { x: -100, y: 0 },
        { x: -203, y: 0 }
      ])()
      editor.undo()

      expect([first.x(), second.x()]).toEqual([400, 502])
    })
  })

  describe('Events', () => {
    it('should emit shape:dragmove after the shape snaps', () => {
      const editor = createSnapEditor()
      const shape = editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const positions: number[] = []

      editor.on('shape:dragmove', ({ shapes }) => positions.push(shapes[0].x()))
      shape.node.addEventListener('dragmove', () => positions.push(shape.x()))
      dragNode(shape.node, [{ x: -97, y: 0 }])()

      expect(positions).toEqual([0, 0])
    })

    it('should emit them after snapping when another shape is dragged', () => {
      const editor = createSnapEditor()
      editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const first = editor.shapes.rect.insert({ x: 400, y: 450, ...size })
      const second = editor.shapes.rect.insert({ x: 502, y: 590, ...size })
      const positions: number[][] = []

      editor.selection.multi([first, second])
      dragNode(first.node, [
        { x: 10, y: 0 },
        { x: 20, y: 0 }
      ])()

      editor.on(['shape:dragmove', 'selection:dragmove'], () =>
        positions.push([first.x(), second.x()])
      )
      dragNode(second.node, [
        { x: -100, y: 0 },
        { x: -223, y: 0 }
      ])()

      // the first move has two events, the second one has three
      expect(positions.slice(2)).toEqual([
        [200, 302],
        [200, 302],
        [200, 302]
      ])
    })

    it('should snap after the dragged shape is destroyed', () => {
      const editor = createSnapEditor()
      const first = editor.shapes.rect.insert({ x: 100, y: 200, ...size })
      const second = editor.shapes.rect.insert({ x: 100, y: 450, ...size })

      const release = dragNode(first.node, [{ x: -97, y: 0 }])
      first.destroy()
      release()

      expect(getLines(editor)).toHaveLength(0)

      dragNode(second.node, [{ x: -97, y: 0 }])()

      expect(second.x()).toBe(0)
    })

    it('should keep the other listeners of the layer after disabling', () => {
      const editor = createSnapEditor()
      const listener = jest.fn()

      editor.board.layer.on('dragmove dragend', listener)
      editor.snapGrid.disable()
      editor.board.layer.fire('dragmove')
      editor.board.layer.fire('dragend')

      expect(listener).toHaveBeenCalledTimes(2)
    })
  })
})
