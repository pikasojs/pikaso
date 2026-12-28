import type { Point } from './common'

/**
 * The position and the scale of a zoomed board
 */
export interface ZoomView extends Point {
  scaleX: number
  scaleY: number
}
