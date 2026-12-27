import type Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'

import type Pikaso from '../../../src'
import type { ShapeModel } from '../../../src/shape/ShapeModel'

const size = { width: 100, height: 100, fill: 'red' }

/**
 * Creates an editor with a rectangle for each of the names
 */
function createRects(names = 'ABCD') {
  const editor = createEditor()
  const rects = names
    .split('')
    .map(id => editor.shapes.rect.insert({ id, ...size }))

  return { editor, rects }
}

/**
 * Returns the ids of the shapes that are not deleted, from back to front
 */
function getOrder(
  editor: Pikaso,
  parent: Konva.Container = editor.board.layer
) {
  return editor.board.activeShapes
    .filter(({ node }) => node.getParent() === parent)
    .sort((a, b) => a.node.zIndex() - b.node.zIndex())
    .map(({ node }) => node.id())
    .join('')
}

describe('Layer order', () => {
  it.each([
    { method: 'bringToFront', order: 'ACDB' },
    { method: 'sendToBack', order: 'BACD' },
    { method: 'bringForward', order: 'ACBD' },
    { method: 'sendBackward', order: 'BACD' }
  ] as const)('should change the order with $method', ({ method, order }) => {
    const { editor, rects } = createRects()

    rects[1][method]()
    expect(getOrder(editor)).toBe(order)

    editor.undo()
    expect(getOrder(editor)).toBe('ABCD')

    editor.redo()
    expect(getOrder(editor)).toBe(order)
  })

  it.each([
    { method: 'bringToFront', selected: [0, 1], order: 'CDEAB' },
    { method: 'bringToFront', selected: [2, 0], order: 'BDEAC' },
    { method: 'sendToBack', selected: [3, 4], order: 'DEABC' },
    { method: 'sendToBack', selected: [4, 2], order: 'CEABD' },
    { method: 'bringForward', selected: [0, 1], order: 'CABDE' },
    { method: 'bringForward', selected: [0, 2], order: 'BADCE' },
    { method: 'bringForward', selected: [2, 4], order: 'ABDCE' },
    { method: 'bringForward', selected: [3, 4], order: 'ABCDE' },
    { method: 'sendBackward', selected: [3, 4], order: 'ABDEC' },
    { method: 'sendBackward', selected: [0, 2], order: 'ACBDE' },
    { method: 'sendBackward', selected: [0, 1], order: 'ABCDE' }
  ] as const)(
    'should change the order of the shapes $selected with $method',
    ({ method, selected, order }) => {
      const { editor, rects } = createRects('ABCDE')
      editor.selection.multi(selected.map(index => rects[index]))

      editor.selection[method]()
      expect(getOrder(editor)).toBe(order)

      editor.undo()
      editor.redo()
      expect(getOrder(editor)).toBe(order)

      editor.history.jump(4)
      expect(getOrder(editor)).toBe('ABCDE')
    }
  )

  it('should not be a step of the history if nothing changes', () => {
    const { editor, rects } = createRects()
    const step = editor.history.getStep()

    rects[3].bringToFront()
    rects[3].bringForward()
    rects[0].sendToBack()
    rects[0].sendBackward()
    editor.selection.bringToFront()

    expect(editor.history.getStep()).toBe(step)
  })

  it('should skip the deleted shapes', () => {
    const { editor, rects } = createRects()
    rects[1].delete()

    rects[0].bringForward()
    expect(getOrder(editor)).toBe('CAD')

    rects[0].sendBackward()
    expect(getOrder(editor)).toBe('ACD')
  })

  it('should not pass a deleted shape if nothing else changes', () => {
    const { editor, rects } = createRects()
    rects[2].delete()
    const step = editor.history.getStep()

    rects[3].bringForward()

    expect(editor.history.getStep()).toBe(step)
  })

  it('should skip the handles', () => {
    const { editor, rects } = createRects('AB')
    rects[1].select()
    editor.shapes.rect.insert({ id: 'C', ...size })

    rects[1].bringForward()

    expect(getOrder(editor)).toBe('ACB')
  })

  it('should ignore a deleted shape', () => {
    const { editor, rects } = createRects()
    rects[3].delete()
    const step = editor.history.getStep()

    rects[3].bringForward()
    rects[3].sendToBack()

    expect(editor.history.getStep()).toBe(step)
  })

  it('should keep the background at the back', async () => {
    const { editor, rects } = createRects()
    const { background } = editor.board
    await editor.loadFromUrl('200x100')

    rects[2].sendToBack()
    background.image.bringToFront()
    background.overlay.bringForward()

    expect(getOrder(editor)).toBe('CABD')
    background.nodes.forEach(node =>
      expect(node.zIndex()).toBeLessThan(rects[2].node.zIndex())
    )
  })

  it('should change the order in the group of the shape', () => {
    const { editor, rects } = createRects()
    const { container } = editor.board.groups.attach(rects.slice(0, 3), 'group')

    rects[0].bringToFront()

    expect(getOrder(editor, container.node)).toBe('BCA')
    expect(container.node.zIndex()).toBeGreaterThan(rects[3].node.zIndex())
  })

  it('should move a group with its shapes', () => {
    const { editor, rects } = createRects()
    const { container } = editor.board.groups.attach(rects.slice(0, 2), 'group')

    container.sendToBack()

    expect(container.node.zIndex()).toBeLessThan(rects[2].node.zIndex())
    expect(getOrder(editor, container.node)).toBe('AB')
  })

  it('should keep the handles in front', () => {
    const { editor, rects } = createRects('A')
    const { transformer } = editor.selection
    const getTop = (shapes: ShapeModel[]) =>
      Math.max(...shapes.map(({ node }) => node.zIndex()))

    rects[0].select()
    const rect = editor.shapes.rect.insert(size)
    rects[0].bringToFront()

    expect(editor.selection.list).toEqual(rects)
    expect(transformer.zIndex()).toBeGreaterThan(getTop([rects[0], rect]))
  })

  it('should be saved with the design', async () => {
    const { editor, rects } = createRects()
    rects[0].bringToFront()

    const copy = createEditor()
    await copy.load(editor.export.toJson())

    expect(getOrder(copy)).toBe('BCDA')
  })
})
