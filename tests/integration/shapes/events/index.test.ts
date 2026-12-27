import { createEditor } from '../../../../jest/utils/create-editor'

describe('Shape -> Events', () => {
  const names = ['shape:dragstart', 'shape:dragmove', 'shape:dragend'] as const

  it('should emit the drag events', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    const listener = jest.fn()
    editor.on([...names], ({ name, shapes }) => listener(name, shapes))

    circle.node.fire('dragstart')
    circle.node.fire('dragmove')
    circle.node.fire('dragend')

    expect(listener.mock.calls).toEqual(names.map(name => [name, [circle]]))
  })

  it('should not emit the drag events while drawing', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    const listener = jest.fn()
    editor.on([...names], listener)

    editor.shapes.rect.draw()
    circle.node.fire('dragstart')
    circle.node.fire('dragend')

    expect(listener).not.toHaveBeenCalled()
  })
})
