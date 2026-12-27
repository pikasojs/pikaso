import type { Dimensions, Point } from '../../types'

/**
 * Returns the four corners of a rectangle in the order of a path
 *
 * @param rect The rectangle
 */
export function getCorners({
  x,
  y,
  width,
  height
}: Point & Dimensions): Point[] {
  return [
    { x, y },
    { x: x + width, y },
    { x: x + width, y: y + height },
    { x, y: y + height }
  ]
}
