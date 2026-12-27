import { createEditor } from '../../../jest/utils/create-editor'

describe('Editor', () => {
  const shapeConfig = {
    x: 100,
    y: 100,
    radius: 50
  }

  it('should keep the event listeners after resetting', () => {
    const editor = createEditor()
    const listener = jest.fn()

    editor.on('shape:create', listener)
    editor.reset()
    editor.shapes.circle.insert(shapeConfig)

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should keep the event listeners after loading', async () => {
    const editor = createEditor()
    const listener = jest.fn()

    editor.on('selection:change', listener)
    await editor.load(JSON.stringify(editor.export.toJson()))
    editor.shapes.circle.insert(shapeConfig).select()

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should keep the workspace when the loaded data is invalid', async () => {
    const editor = createEditor()
    editor.shapes.circle.insert(shapeConfig)

    await expect(editor.load('{')).rejects.toThrow()

    expect(editor.board.shapes.length).toBe(1)
  })

  it('should update the selection before the listeners of undo run', () => {
    const editor = createEditor()
    editor.on('history:undo', () => {
      expect(editor.selection.list).toEqual([])
    })
    editor.reset()

    editor.shapes.circle.insert(shapeConfig).select()
    editor.undo()

    expect.assertions(1)
  })

  it('should ignore the keyboard after resetting', () => {
    const editor = createEditor()
    const { board } = editor
    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.select()

    editor.reset()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }))

    expect(circle.isDeleted).toBe(false)
    expect(editor.board).not.toBe(board)
  })

  it('should stop listening after destroying', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.select()

    editor.destroy()
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Delete' }))
    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })
    )

    expect(circle.isDeleted).toBe(false)
  })

  it('should remove the canvas from the page after destroying', () => {
    const editor = createEditor()
    const { container } = editor.board

    editor.destroy()

    expect(container?.querySelector('canvas')).toBeNull()
  })

  it('should stop drawing after destroying', () => {
    const editor = createEditor()
    editor.shapes.rect.draw()

    editor.destroy()

    expect(() => {
      window.dispatchEvent(new Event('mouseup'))
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))
    }).not.toThrow()
    expect(editor.board.activeDrawing).toBe('Rect')
  })

  it('should ignore an image that is loaded after destroying', async () => {
    const editor = createEditor()
    const loading = editor.loadFromUrl('400x300')

    editor.destroy()
    await loading

    expect(editor.board.background.image.node.image()).toBeUndefined()
  })
})
