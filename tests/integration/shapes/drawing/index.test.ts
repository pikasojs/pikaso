import { createEditor } from '../../../../jest/utils/create-editor'
import { dragPointer } from '../../../../jest/utils/drag-pointer'

describe('Shape -> Drawing', () => {
  const point = { x: 100, y: 100 }
  const names = [
    'arrow',
    'circle',
    'ellipse',
    'line',
    'pencil',
    'polygon',
    'rect',
    'svg',
    'triangle'
  ] as const

  it.each(names)('should not add an empty %s after a click', name => {
    const editor = createEditor()
    editor.shapes[name].draw({ stroke: 'red', data: 'M0 0H20V10H0z' })

    dragPointer(editor.board.stage, [point])

    expect(editor.board.shapes.length).toBe(0)
    expect(editor.history.getList().length).toBe(0)
  })

  it.each(names)('should add one %s after a drag', name => {
    const editor = createEditor()
    editor.shapes[name].draw({ stroke: 'red', data: 'M0 0H20V10H0z' })

    dragPointer(editor.board.stage, [
      point,
      { x: 150, y: 130 },
      { x: 200, y: 160 }
    ])

    expect(editor.board.shapes.length).toBe(1)
    expect(editor.history.getList().length).toBe(1)
  })

  it('should keep the undone steps after a click', () => {
    const editor = createEditor()
    editor.shapes.circle.insert({ radius: 50 })
    editor.undo()

    editor.shapes.rect.draw({ fill: 'red' })
    dragPointer(editor.board.stage, [point])
    editor.redo()

    expect(editor.board.activeShapes.length).toBe(1)
  })

  it('should not draw after the pointer is released', () => {
    const editor = createEditor()
    const { stage } = editor.board
    editor.shapes.pencil.draw({ stroke: 'red' })
    dragPointer(stage, [point])

    stage.setPointersPositions({ clientX: 200, clientY: 200 })
    stage.fire('mousemove', { target: stage, evt: {} })

    expect(editor.board.shapes.length).toBe(0)
  })

  it('should place a text with a click', () => {
    const editor = createEditor()
    editor.shapes.text.draw({ text: 'Hello' })

    dragPointer(editor.board.stage, [point])

    expect(editor.board.shapes[0].node.position()).toEqual(point)
  })

  it.each([
    ['right and down', { x: 180, y: 120 }, { x: 100, y: 100 }],
    ['left and up', { x: 20, y: 90 }, { x: 20, y: 60 }]
  ])('should draw a svg to the %s', (_, end, position) => {
    const editor = createEditor()
    editor.shapes.svg.draw({ data: 'M5 5H25V15H5z', fill: 'red' })

    dragPointer(editor.board.stage, [point, { x: 110, y: 110 }, end])

    expect(editor.board.shapes[0].node.getClientRect()).toEqual({
      ...position,
      width: 80,
      height: 40
    })
  })
})
