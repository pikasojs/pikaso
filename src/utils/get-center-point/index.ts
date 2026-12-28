import type { Point } from '../../types'

/**
 * Rotates a point around the position `0, 0`. It is the same as
 * [[getRotatedPoint]]
 *
 * @returns The rotated point
 * @param point The [[Point]]
 * @param radian The angle in radians
 */
export function getRotateCenterPoint({ x, y }: Point, radian: number) {
  const rcos = Math.cos(radian)
  const rsin = Math.sin(radian)

  return {
    x: x * rcos - y * rsin,
    y: y * rcos + x * rsin
  }
}
