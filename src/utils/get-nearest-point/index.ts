import { getPointsDistance } from '../get-points-distance'

import type { Point } from '../../types'

/**
 * Returns the point on the edges of a polygon that is the nearest to a point
 * outside of it
 *
 * @param polygon The corners of the polygon
 * @param point The [[Point]]
 */
export function getNearestPoint(polygon: Point[], point: Point): Point {
  const nearestPoints = polygon.map((start, index) => {
    const end = polygon[index + 1] ?? polygon[0]
    const edge = { x: end.x - start.x, y: end.y - start.y }
    const length = edge.x ** 2 + edge.y ** 2

    const position =
      length === 0
        ? 0
        : ((point.x - start.x) * edge.x + (point.y - start.y) * edge.y) / length
    const ratio = Math.max(0, Math.min(1, position))

    return { x: start.x + edge.x * ratio, y: start.y + edge.y * ratio }
  })

  return nearestPoints.reduce((nearest, candidate) =>
    getPointsDistance(candidate, point) < getPointsDistance(nearest, point)
      ? candidate
      : nearest
  )
}
