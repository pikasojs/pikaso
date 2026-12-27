import { createEditor } from '../../../jest/utils/create-editor'

import { emitHistoryChanges } from '.'

describe('Utils -> emitHistoryChanges', () => {
  it('should emit the deleted and restored shapes', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 10 })
    const listener = jest.fn()
    editor.on(['shape:delete', 'shape:undelete'], ({ name }) => listener(name))

    circle.delete()
    const { states } = editor.history.getState()!
    listener.mockClear()

    emitHistoryChanges(editor.board, states)
    expect(listener).toHaveBeenLastCalledWith('shape:delete')

    circle.undelete()
    emitHistoryChanges(editor.board, states)
    expect(listener).toHaveBeenLastCalledWith('shape:undelete')
  })

  it('should emit nothing when only the attributes changed', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 10 })
    circle.update({ fill: 'red' })
    const listener = jest.fn()
    editor.on('*', listener)

    emitHistoryChanges(editor.board, editor.history.getState()!.states)

    expect(listener).not.toHaveBeenCalled()
  })
})
