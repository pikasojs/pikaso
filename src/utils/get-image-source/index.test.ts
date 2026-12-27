import Konva from 'konva'

import { getImageSource } from '.'

describe('Utils -> getImageSource', () => {
  const image = document.createElement('canvas')
  image.width = 400
  image.height = 200

  it('should return the whole image when it is not cropped', () => {
    const { size, crop } = getImageSource(new Konva.Image({ image }))

    expect(size).toEqual({ width: 400, height: 200 })
    expect(crop).toEqual({ x: 0, y: 0, width: 400, height: 200 })
  })

  it('should return the cropped area', () => {
    const area = { x: 10, y: 20, width: 30, height: 40 }
    const { crop } = getImageSource(new Konva.Image({ image, crop: area }))

    expect(crop).toEqual(area)
  })
})
