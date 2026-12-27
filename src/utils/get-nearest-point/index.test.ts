import { getNearestPoint } from '.'

describe('Utils -> getNearestPoint', () => {
  const box = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 10, y: 10 },
    { x: 0, y: 10 }
  ]

  it('should return the nearest point of an edge', () => {
    expect(getNearestPoint(box, { x: 4, y: -5 })).toEqual({ x: 4, y: 0 })
  })

  it('should return the nearest corner', () => {
    expect(getNearestPoint(box, { x: 15, y: 20 })).toEqual({ x: 10, y: 10 })
  })

  it('should return the only point', () => {
    expect(getNearestPoint([{ x: 3, y: 4 }], { x: 0, y: 0 })).toEqual({
      x: 3,
      y: 4
    })
  })
})
