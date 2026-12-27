import type { Dimensions, Point } from '../../types'

/**
 * Returns the part of a point, a line or a convex polygon that is inside the
 * area. It is empty if everything is outside
 *
 * @see https://en.wikipedia.org/wiki/Sutherland–Hodgman_algorithm
 *
 * @param points The [[Point | points]]
 * @param area The area
 */
export function clipPoints(
  points: Point[],
  { x, y, width, height }: Point & Dimensions
): Point[] {
  // the distances to the edges of the area, which are negative outside
  const edges = [
    (point: Point) => point.x - x,
    (point: Point) => x + width - point.x,
    (point: Point) => point.y - y,
    (point: Point) => y + height - point.y
  ]

  return edges.reduce(
    (visiblePoints, getDistance) =>
      visiblePoints.flatMap((point, index) => {
        const previous =
          visiblePoints[index - 1] ?? visiblePoints[visiblePoints.length - 1]
        const start = getDistance(previous)
        const end = getDistance(point)
        const inside = end < 0 ? [] : [point]

        if (start * end >= 0) {
          return inside
        }

        const ratio = start / (start - end)

        return [
          {
            x: previous.x + (point.x - previous.x) * ratio,
            y: previous.y + (point.y - previous.y) * ratio
          },
          ...inside
        ]
      }),
    points
  )
}
