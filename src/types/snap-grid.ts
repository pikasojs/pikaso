/**
 * The direction of a guide line
 */
export type Orientation = 'vertical' | 'horizontal'

/**
 * The positions that the shapes can snap to
 */
export type LineStops = Record<Orientation, number[]>

/**
 * A line that a dragged shape snaps to
 */
export interface GuideLine {
  /**
   * The position of the line on the stage
   */
  stop: number
  /**
   * The distance that the shape has to move
   */
  distance: number
  /**
   * The direction of the line
   */
  orientation: Orientation
}
