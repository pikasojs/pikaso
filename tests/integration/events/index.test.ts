import { createEditor } from '../../../jest/utils/create-editor'

import type {
  EventListenerCallbackEvent,
  EventListenerNames,
  ListenerCallback
} from '../../../src/types'

const size = { width: 100, height: 100 }

// the types are a part of these tests, a wrong one fails the whole file
describe('Events', () => {
  it('should know the content of an event', () => {
    const editor = createEditor()
    const scales: number[] = []

    editor.on('board:zoom', ({ data }) => scales.push(data.scale))
    editor.zoom.to(2)

    expect(scales).toEqual([2])
  })

  it('should know the shapes of an event', () => {
    const editor = createEditor()
    const types: string[] = []

    editor.on('shape:create', ({ name, shapes }) =>
      types.push(name, shapes[0].type)
    )
    editor.shapes.rect.insert(size)

    expect(types).toEqual(['shape:create', 'rect'])
  })

  it('should know the shapes of a text event', () => {
    const editor = createEditor()
    const texts: string[] = []

    editor.on('label:update-text', ({ shapes, data }) =>
      texts.push(shapes[0].textNode.text(), data.text)
    )
    editor.shapes.label
      .insert({ text: { text: 'old' }, tag: {}, container: {} })
      .updateText({ text: 'new' })
    editor.undo()

    expect(texts).toEqual(['old', 'old'])
  })

  it('should know the content of several events', () => {
    const editor = createEditor()
    const contents: (string | number)[] = []

    editor.on(['group:create', 'history:create'], ({ name, data }) => {
      contents.push(name === 'group:create' ? data.groupName : data.step)
    })
    editor.board.groups.create('photos')

    expect(contents).toEqual([0, 'photos'])
  })

  it('should know the content by the name when it listens to all', () => {
    const editor = createEditor()
    const groups: string[] = []
    const shapes: string[] = []

    editor.on('*', event => {
      event.shapes?.forEach(({ type }) => shapes.push(type))

      if (event.name === 'group:attach') {
        groups.push(event.data.groupName)
      }
    })
    editor.board.groups.attach([editor.shapes.rect.insert(size)], 'photos')

    expect(groups).toEqual(['photos'])
    expect(shapes).toContain('rect')
  })

  it('should accept a listener that is written for all events', () => {
    const editor = createEditor()
    const names: EventListenerNames[] = ['shape:create', 'history:create']
    const listener: ListenerCallback = jest.fn(
      ({ name }: EventListenerCallbackEvent) => name
    )

    names.forEach(name => editor.on(name, listener))
    editor.on(names, listener)
    editor.on('shape:create', listener)
    editor.on(['shape:create', 'history:create'], listener)
    editor.shapes.rect.insert(size)

    expect(listener).toHaveBeenCalledTimes(7)
  })

  it('should not accept a wrong name or content', () => {
    const editor = createEditor()

    // @ts-expect-error there is no such event
    editor.on('shape:created', () => {})
    // @ts-expect-error the event has no shapes
    editor.on('board:zoom', ({ shapes }) => shapes.length)
    // @ts-expect-error the event has no angle
    editor.on('shape:rotate', ({ data }) => data.angle)
    // @ts-expect-error nobody sends this event
    expect(() => editor.events.emit('*', {})).not.toThrow()

    expect(editor.board.activeShapes).toEqual([])
  })

  it('should unsubscribe with the returned function', () => {
    const editor = createEditor()
    const listener = jest.fn()

    const unsubscribe = editor.on('shape:create', listener)
    unsubscribe()
    editor.shapes.rect.insert(size)

    expect(listener).not.toHaveBeenCalled()
  })

  it('should send the state of the history after a reset', () => {
    const editor = createEditor()
    const listener = jest.fn()
    editor.shapes.rect.insert(size)
    editor.on('history:reset', listener)

    editor.reset()

    expect(listener.mock.calls).toEqual([
      [
        {
          name: 'history:reset',
          data: {
            step: -1,
            total: 0,
            canUndo: false,
            canReset: false,
            canRedo: false
          }
        }
      ]
    ])
  })
})
