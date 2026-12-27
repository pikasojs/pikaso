import { getVisiblePoint } from '.'

describe('Utils -> getVisiblePoint', () => {
  const area = { x: 0, y: 0, width: 100, height: 100 }

  const createBox = (x: number, y: number, size: number) => [
    { x, y },
    { x: x + size, y },
    { x: x + size, y: y + size },
    { x, y: y + size }
  ]

  it('should return the middle of a visible side', () => {
    const box = createBox(20, 20, 40)

    expect(getVisiblePoint([box[0], box[1]], box, area)).toEqual({
      x: 40,
      y: 20
    })
  })

  it('should return the middle of the visible part of a side', () => {
    const box = createBox(-60, 20, 100)

    expect(getVisiblePoint([box[0], box[1]], box, area)).toEqual({
      x: 20,
      y: 20
    })
  })

  it('should move a corner to the nearest visible point of the box', () => {
    // a square that stands on its corner
    const box = [
      { x: 50, y: -40 },
      { x: 110, y: 20 },
      { x: 50, y: 80 },
      { x: -10, y: 20 }
    ]

    expect(getVisiblePoint([box[1]], box, area).x).toBeCloseTo(100)
    expect(getVisiblePoint([box[1]], box, area).y).toBeCloseTo(20)
    expect(getVisiblePoint([box[0]], box, area).x).toBeCloseTo(50)
    expect(getVisiblePoint([box[0]], box, area).y).toBeCloseTo(0)
  })

  it('should keep the point if the box is outside the area', () => {
    const box = createBox(200, 200, 40)

    expect(getVisiblePoint([box[0]], box, area)).toEqual({ x: 200, y: 200 })
  })
})
