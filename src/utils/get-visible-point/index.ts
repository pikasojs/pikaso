import { clipPoints } from '../clip-points'
import { getNearestPoint } from '../get-nearest-point'

import type { Dimensions, Point } from '../../types'

/**
 * Returns the middle of the part of a line that is inside the area. If the line
 * is outside, it is the nearest visible point of the box that the line belongs
 * to. Nothing changes if the box is outside too
 *
 * @param line The ends of the line, or one point
 * @param box The corners of the box
 * @param area The visible area
 */
export function getVisiblePoint(
  line: Point[],
  box: Point[],
  area: Point & Dimensions
): Point {
  const visibleLine = clipPoints(line, area)

  if (visibleLine.length > 0) {
    return getMiddle(visibleLine)
  }

  const visibleBox = clipPoints(box, area)
  const middle = getMiddle(line)

  return visibleBox.length > 0 ? getNearestPoint(visibleBox, middle) : middle
}

/**
 * Returns the middle of a line
 *
 * @param points The points on the line
 */
function getMiddle(points: Point[]): Point {
  const horizontal = points.map(({ x }) => x)
  const vertical = points.map(({ y }) => y)

  return {
    x: (Math.min(...horizontal) + Math.max(...horizontal)) / 2,
    y: (Math.min(...vertical) + Math.max(...vertical)) / 2
  }
}
