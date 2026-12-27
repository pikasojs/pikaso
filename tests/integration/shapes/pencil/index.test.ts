import { createEditor } from '../../../../jest/utils/create-editor'
import { dragPointer } from '../../../../jest/utils/drag-pointer'

describe('Shape -> Pencil', () => {
  const points = [
    { x: 10, y: 10 },
    { x: 50, y: 60 }
  ]

  it('should stay active after drawing a line', () => {
    const editor = createEditor()
    editor.shapes.pencil.draw({ stroke: 'red' })

    dragPointer(editor.board.stage, points)
    dragPointer(editor.board.stage, points)

    expect(editor.board.activeDrawing).toBe('Pencil')
    expect(editor.board.shapes.length).toBe(2)
  })

  it('should emit the drawing mode once', () => {
    const editor = createEditor()
    const listener = jest.fn()
    editor.on('board:change-active-drawing', listener)

    editor.shapes.pencil.draw({ stroke: 'red' })
    dragPointer(editor.board.stage, points)
    dragPointer(editor.board.stage, points)

    expect(listener).toHaveBeenCalledTimes(1)

    editor.shapes.pencil.stopDrawing()
    expect(listener).toHaveBeenCalledTimes(2)
  })
})
