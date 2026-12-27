import Konva from 'konva'

import { Events } from '../Events'

import type { Settings } from '../types'

import { History } from './index'

describe('History', () => {
  it('should create one step for a node', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(10))

    expect(history.getList().length).toBe(1)
    expect(history.getStep()).toBe(0)
  })

  it('should create one step for a list of nodes', () => {
    const { history, layer, node } = createState()
    const circle = new Konva.Circle({ radius: 10 })
    layer.add(circle)

    history.create([node, circle], () => {
      node.x(10)
      circle.radius(20)
    })

    expect(history.getList().length).toBe(1)
    expect(history.getState()?.states.length).toBe(2)
  })

  it('should not create a step when nothing changes', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(0))

    expect(history.getList().length).toBe(0)
  })

  it('should undo and redo neighbors that move together', () => {
    const { history, layer, node } = createState()
    const circles = [1, 2, 3].map(radius => new Konva.Circle({ radius }))
    layer.add(...circles)
    const order = [node, ...circles]
    const moved = [node, circles[0]]

    history.create(moved, () => moved.forEach(node => node.moveToTop()))

    history.undo()
    expect(layer.children).toEqual(order)

    history.redo()
    expect(layer.children).toEqual([circles[1], circles[2], ...moved])
  })

  it('should join nested actions into one step', () => {
    const { history, node } = createState()

    history.create(node, () => {
      history.create(node, () => node.x(10))
      history.create(node, () => node.y(20))
    })

    expect(history.getList().length).toBe(1)

    history.undo()

    expect(node.position()).toEqual({ x: 0, y: 0 })
  })

  it('should record the changes of an action that throws', () => {
    const { history, node } = createState()

    expect(() =>
      history.create(node, () => {
        node.x(10)
        throw new Error('It failed')
      })
    ).toThrow('It failed')

    history.undo()

    expect(node.x()).toBe(0)
  })

  it('should undo and redo an attribute', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(10))

    history.undo()
    expect(node.x()).toBe(0)
    expect(history.getStep()).toBe(-1)
    expect(history.getState()).toBe(undefined)

    history.redo()
    expect(node.x()).toBe(10)
    expect(history.getStep()).toBe(0)
  })

  it('should undo and redo clearing an attribute', () => {
    const { history, node } = createState()

    history.create(node, () => node.setAttrs({ fill: undefined }))
    expect(node.fill()).toBe(undefined)

    history.undo()
    expect(node.fill()).toBe('red')

    history.redo()
    expect(node.fill()).toBe(undefined)
  })

  it('should undo an array that has been changed in place', () => {
    const { history, layer } = createState()
    const line = new Konva.Line({ points: [0, 0, 10, 10] })
    layer.add(line)

    history.create(line, () => {
      line.points()[2] = 50
    })
    history.undo()

    expect(line.points()).toEqual([0, 0, 10, 10])
  })

  it('should keep an attribute that has been changed outside of the action', () => {
    const { history, node } = createState()

    history.create(node, () => node.fill('blue'))
    node.x(500)
    history.undo()

    expect(node.fill()).toBe('red')
    expect(node.x()).toBe(500)
  })

  it('should undo and redo the parent and the order of a node', () => {
    const { history, layer, node } = createState()
    const top = new Konva.Rect()
    const group = new Konva.Group()
    layer.add(top, group)

    history.create(node, () => node.moveTo(group))

    history.undo()
    expect(node.getParent()).toBe(layer)
    expect(node.zIndex()).toBe(0)

    history.redo()
    expect(node.getParent()).toBe(group)
  })

  it('should undo the order of several nodes', () => {
    const { history, layer, node } = createState()
    const middle = new Konva.Rect()
    const top = new Konva.Rect()
    const group = new Konva.Group()
    layer.add(middle, top, group)

    history.create([middle, node], () => {
      middle.moveTo(group)
      node.moveTo(group)
    })
    history.undo()

    expect(layer.getChildren()).toEqual([node, middle, top, group])
  })

  it('should undo the order of nodes that are moved one after another', () => {
    const { history, layer, node } = createState()
    const top = new Konva.Rect()
    const group = new Konva.Group()
    layer.add(top, group)

    history.create([], () => {
      history.create(node, () => node.moveTo(group))
      history.create(top, () => top.moveTo(group))
    })
    history.undo()

    expect(layer.getChildren()).toEqual([node, top, group])
  })

  it('should not undo or redo when there is nothing to change', () => {
    const { history } = createState()

    history.undo()
    history.redo()

    expect(history.getList().length).toBe(0)
    expect(history.getStep()).toBe(-1)
  })

  it('should ignore undo while an action is open', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(10))
    history.begin(node)
    history.undo()

    expect(node.x()).toBe(10)

    history.end()
    history.undo()

    expect(node.x()).toBe(0)
  })

  it('should drop the undone steps when a new action starts', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(10))
    history.create(node, () => node.x(20))
    history.undo()
    history.create(node, () => node.x(30))

    expect(history.getList().length).toBe(2)

    history.undo()
    expect(node.x()).toBe(10)
  })

  it('should jump to a step and to the initial state', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(10))
    history.create(node, () => node.x(20))
    history.create(node, () => node.x(30))

    history.jump(0)
    expect(node.x()).toBe(10)

    history.jump(-1)
    expect(node.x()).toBe(0)

    history.jump(2)
    expect(node.x()).toBe(30)
  })

  it('should drop the oldest steps when it reaches the limit', () => {
    const { history, node } = createState({ history: { limit: 2 } })

    history.create(node, () => node.x(10))
    history.create(node, () => node.x(20))
    history.create(node, () => node.x(30))

    expect(history.getList().length).toBe(2)

    history.jump(-1)
    expect(node.x()).toBe(10)
  })

  it('should emit an event for each step', () => {
    const { history, events, node } = createState()
    const listener = jest.fn()

    events.on('*', listener)

    history.create(node, () => node.x(10))
    history.undo()
    history.redo()

    expect(listener.mock.calls.map(([event]) => event)).toEqual([
      {
        name: 'history:create',
        data: {
          step: 0,
          total: 1,
          canUndo: true,
          canReset: true,
          canRedo: false
        }
      },
      {
        name: 'history:undo',
        data: {
          step: -1,
          total: 1,
          canUndo: false,
          canReset: false,
          canRedo: true
        }
      },
      {
        name: 'history:redo',
        data: {
          step: 0,
          total: 1,
          canUndo: true,
          canReset: true,
          canRedo: false
        }
      }
    ])
  })

  it('should clear all steps', () => {
    const { history, events, node } = createState()
    const listener = jest.fn()

    events.on('history:reset', listener)
    history.create(node, () => node.x(10))
    history.clear()
    history.undo()

    expect(node.x()).toBe(10)
    expect(history.getList().length).toBe(0)
    expect(listener).toHaveBeenCalledTimes(1)
  })

  it('should forget a removed node', () => {
    const { history, layer, node } = createState()
    const circle = new Konva.Circle({ radius: 10 })
    layer.add(circle)

    history.create(circle, () => circle.radius(20))
    history.create(node, () => node.x(10))
    history.create([node, circle], () => {
      node.x(20)
      circle.radius(30)
    })

    history.remove(node)

    expect(history.getList().length).toBe(2)
    expect(history.getStep()).toBe(1)

    history.jump(-1)

    expect(circle.radius()).toBe(10)
    expect(node.x()).toBe(20)
  })

  it('should record an animation as one step', async () => {
    const { history, node } = createState()

    await history.animate([node], () => ({ x: 50, duration: 0.01 }))

    expect(node.x()).toBe(50)
    expect(history.getList().length).toBe(1)

    history.undo()
    expect(node.x()).toBe(0)
  })

  it('should finish a running animation before the next action', async () => {
    const { history, node } = createState()

    const first = history.animate([node], () => ({ x: node.x() + 50 }))
    const second = history.animate([node], () => ({ x: node.x() + 50 }))

    await first
    await second
    expect(node.x()).toBe(100)

    history.undo()
    expect(node.x()).toBe(50)
  })

  it('should undo a running animation', async () => {
    const { history, node } = createState()

    const animation = history.animate([node], () => ({ x: 50 }))
    history.undo()
    await animation

    expect(node.x()).toBe(0)
  })

  it('should resolve an animation without nodes', async () => {
    const { history } = createState()

    await history.animate([], () => ({ x: 50 }))

    expect(history.getList().length).toBe(0)
  })

  it('should draw the filters again after an action, undo and redo', () => {
    const { history, node } = createState()
    node.filters([Konva.Filters.Invert])
    node.cache()

    const cache = jest.spyOn(node, 'cache')

    history.create(node, () => node.fill('blue'))
    expect(cache).toHaveBeenCalledTimes(1)

    history.undo()
    expect(cache).toHaveBeenCalledTimes(2)

    history.redo()
    expect(cache).toHaveBeenCalledTimes(3)
  })

  it('should draw the filters of a group again when its child changes', () => {
    const { history, layer, node } = createState()
    const group = new Konva.Group()
    layer.add(group)
    node.moveTo(group)
    group.filters([Konva.Filters.Invert])
    group.cache()

    const cache = jest.spyOn(group, 'cache')

    history.create(node, () => node.fill('blue'))

    expect(cache).toHaveBeenCalledTimes(1)
  })

  it('should undo and redo with the keyboard', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(10))

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })
    )
    expect(node.x()).toBe(0)

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'z', ctrlKey: true, shiftKey: true })
    )
    expect(node.x()).toBe(10)
  })

  it('should not listen to the keyboard after destroying', () => {
    const { history, node } = createState()

    history.create(node, () => node.x(10))
    history.destroy()

    window.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'z', ctrlKey: true })
    )

    expect(node.x()).toBe(10)
  })
})

function createState(settings: Partial<Settings> = {}) {
  const events = new Events()
  const history = new History(settings, events)
  const stage = new Konva.Stage({
    container: document.createElement('div'),
    width: 500,
    height: 500
  })
  const layer = new Konva.Layer()
  const node = new Konva.Rect({
    x: 0,
    y: 0,
    width: 100,
    height: 100,
    fill: 'red'
  })

  stage.add(layer)
  layer.add(node)

  return { history, events, layer, node }
}
