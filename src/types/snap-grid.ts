export type Orientation = 'vertical' | 'horizontal'

export type LineStops = Record<Orientation, number[]>

export interface GuideLine {
  stop: number
  distance: number
  orientation: Orientation
}
