import Konva from 'konva'

import { moveToContainer } from '.'

describe('Utils -> moveToContainer', () => {
  it('should keep the place and the look of the node', () => {
    const layer = new Konva.Layer()
    const group = new Konva.Group({ x: 50, y: 20, rotation: 90, scaleX: 2 })
    const node = new Konva.Rect({ x: 100, y: 80, rotation: 30, offsetX: 10 })
    layer.add(group, node)

    const matrix = node.getAbsoluteTransform().copy().getMatrix()
    moveToContainer(node, group)

    expect(node.getParent()).toBe(group)
    node
      .getAbsoluteTransform()
      .getMatrix()
      .forEach((value, index) => expect(value).toBeCloseTo(matrix[index]))
  })

  it('should not touch the attributes when the containers match', () => {
    const layer = new Konva.Layer()
    const group = new Konva.Group()
    const node = new Konva.Rect({ x: 100, y: 80 })
    layer.add(group, node)

    moveToContainer(node, group)

    expect(node.attrs).toEqual({ x: 100, y: 80 })
  })
})
