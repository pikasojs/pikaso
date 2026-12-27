import { clipPoints } from '.'

describe('Utils -> clipPoints', () => {
  const area = { x: 0, y: 0, width: 100, height: 50 }

  it('should keep the points of a box inside the area', () => {
    const box = [
      { x: 10, y: 10 },
      { x: 20, y: 10 },
      { x: 20, y: 20 },
      { x: 10, y: 20 }
    ]

    expect(clipPoints(box, area)).toEqual(expect.arrayContaining(box))
    expect(clipPoints(box, area)).toHaveLength(box.length)
  })

  it('should cut a box at the edges of the area', () => {
    const points = clipPoints(
      [
        { x: -50, y: -50 },
        { x: 150, y: -50 },
        { x: 150, y: 150 },
        { x: -50, y: 150 }
      ],
      area
    )

    expect(points).toHaveLength(4)
    expect(points).toEqual(
      expect.arrayContaining([
        { x: 0, y: 0 },
        { x: 100, y: 0 },
        { x: 100, y: 50 },
        { x: 0, y: 50 }
      ])
    )
  })

  it('should cut a line at the edges of the area', () => {
    const points = clipPoints(
      [
        { x: -20, y: 10 },
        { x: 40, y: 10 }
      ],
      area
    )

    expect(Math.min(...points.map(({ x }) => x))).toBe(0)
    expect(Math.max(...points.map(({ x }) => x))).toBe(40)
    expect(points.every(({ y }) => y === 10)).toBe(true)
  })

  it('should return nothing if the points are outside the area', () => {
    expect(clipPoints([{ x: 120, y: 10 }], area)).toEqual([])
  })
})
