import Konva from 'konva'

import { getCropAttributes } from '.'

describe('Utils -> getCropAttributes', () => {
  const image = document.createElement('canvas')
  image.width = 400
  image.height = 200

  it('should keep the area in its place', () => {
    const node = new Konva.Image({
      image,
      x: 50,
      y: 50,
      width: 200,
      height: 100,
      offsetX: 30,
      rotation: 40,
      scaleX: -2
    })
    const rect = { x: 20, y: 10, width: 100, height: 50 }
    const corner = node.getTransform().copy().point({ x: 20, y: 10 })

    ;(node as Konva.Node).setAttrs({ ...getCropAttributes(node, rect) })

    const { x, y } = node.getTransform().point({ x: 0, y: 0 })
    expect(x).toBeCloseTo(corner.x)
    expect(y).toBeCloseTo(corner.y)
    expect(node.crop()).toEqual({ x: 40, y: 20, width: 200, height: 100 })
  })

  it('should return null when the area is outside of the image', () => {
    const node = new Konva.Image({ image, width: 200, height: 100 })

    expect(
      getCropAttributes(node, { x: 300, y: 0, width: 50, height: 50 })
    ).toBeNull()
  })
})
