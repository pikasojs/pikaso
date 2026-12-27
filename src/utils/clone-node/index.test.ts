import Konva from 'konva'

import { cloneNode } from '.'

describe('Utils -> cloneNode', () => {
  it('should copy the attributes and the children', () => {
    const label = new Konva.Label({ x: 10 })
    label.add(new Konva.Tag({ fill: 'red' }), new Konva.Text({ text: 'Hi' }))

    const clone = cloneNode(label)

    expect(clone).toBeInstanceOf(Konva.Label)
    expect(clone.x()).toBe(10)
    expect(clone.getText().text()).toBe('Hi')
    expect(clone.getTag().fill()).toBe('red')
  })

  it('should not share the lists and the listeners', () => {
    const listener = jest.fn()
    const line = new Konva.Line({ points: [1, 2] })
    line.on('dragstart', listener)

    const clone = cloneNode(line)
    clone.points().push(3)
    clone.fire('dragstart')

    expect(line.points()).toEqual([1, 2])
    expect(listener).not.toHaveBeenCalled()
  })
})
