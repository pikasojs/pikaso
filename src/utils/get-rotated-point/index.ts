import type { Point } from '../../types'

/**
 * Rotates a point around the position `0, 0`
 *
 * @see https://en.wikipedia.org/wiki/Rotation_matrix
 *
 * @returns The rotated point
 * @param point The [[Point]]
 * @param angle The angle in radians
 */
export function getRotatedPoint(point: Point, angle: number) {
  return {
    x: point.x * Math.cos(angle) + -point.y * Math.sin(angle),
    y: point.x * Math.sin(angle) - -point.y * Math.cos(angle)
  }
}
