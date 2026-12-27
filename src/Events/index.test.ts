import { Events } from './index'

describe('Events', () => {
  const payload = { shapes: [] }

  const callback = jest.fn((event: object) => {
    expect(event).toMatchObject(payload)
  })

  it('should emit an event', () => {
    const event = new Events()

    event.on('shape:rotate', callback)
    event.emit('shape:rotate', payload)

    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('should emit an event two times', () => {
    const event = new Events()

    event.on('shape:create', callback)
    event.emit('shape:create', payload)
    event.emit('shape:create', payload)

    expect(callback).toHaveBeenCalledTimes(2)
  })

  it('should work with a multi event callback', () => {
    const event = new Events()

    event.on(['shape:create', 'shape:rotate'], callback)

    event.emit('shape:create', payload)
    event.emit('shape:rotate', payload)

    expect(callback).toHaveBeenCalledTimes(2)
  })

  it('should unsubscribe from the events', () => {
    const event = new Events()

    event.on('shape:create', callback)

    event.emit('shape:create', payload)
    expect(callback).toHaveBeenCalledTimes(1)

    event.off('shape:create', callback)

    event.emit('shape:create', payload)
    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('should emit the events of a deferred action after it finishes', () => {
    const event = new Events()
    event.on('shape:create', callback)

    event.defer(() => {
      event.emit('shape:create', payload)
      expect(callback).not.toHaveBeenCalled()
    })

    expect(callback).toHaveBeenCalledTimes(1)
  })

  it('should send the name and the content of the event', () => {
    const events = new Events()
    const listener = jest.fn()

    events.on('*', listener)
    events.emit('group:create', { data: { groupName: 'photos' } })

    expect(listener).toHaveBeenCalledWith({
      name: 'group:create',
      data: { groupName: 'photos' }
    })
  })

  it('should return a function that unsubscribes', () => {
    const events = new Events()
    const listener = jest.fn()
    const unsubscribe = events.on(['shape:create', 'shape:rotate'], listener)

    unsubscribe()
    events.emit('shape:create', payload)
    events.emit('shape:rotate', payload)

    expect(listener).not.toHaveBeenCalled()
  })

  it('should unsubscribe a callback once if it is subscribed twice', () => {
    const events = new Events()
    const listener = jest.fn()
    const unsubscribe = events.on('shape:create', listener)
    events.on('shape:create', listener)

    unsubscribe()
    events.emit('shape:create', payload)

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should call the next listener if one unsubscribes itself', () => {
    const events = new Events()
    const listener = jest.fn()
    const unsubscribe = events.on('shape:create', () => unsubscribe())
    events.on('shape:create', listener)

    events.emit('shape:create', payload)

    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should not call a listener that another one unsubscribes', () => {
    const events = new Events()
    const listener = jest.fn()
    events.on('shape:create', () => events.off('shape:create', listener))
    events.on('shape:create', listener)

    events.emit('shape:create', payload)

    expect(listener).not.toHaveBeenCalled()
  })

  it('should drop the events of a deferred action that throws', () => {
    const event = new Events()
    event.on('shape:create', callback)

    expect(() =>
      event.defer(() => {
        event.emit('shape:create', payload)
        throw new Error('failed')
      })
    ).toThrow('failed')
    event.emit('shape:create', payload)

    expect(callback).toHaveBeenCalledTimes(1)
  })
})
