import Konva from 'konva'

import type { Point } from '../../../src/types'

/**
 * Presses the pointer on the stage, moves it and releases it
 *
 * @param stage The stage
 * @param points The points that the pointer visits
 */
export function dragPointer(stage: Konva.Stage, points: Point[]) {
  const fire = (name: string, { x, y }: Point) => {
    stage.setPointersPositions({ clientX: x, clientY: y })
    stage.fire(name, { target: stage, evt: {} })
  }

  fire('mousedown', points[0])
  points.slice(1).forEach(point => fire('mousemove', point))
  fire('mouseup', points[points.length - 1])

  window.dispatchEvent(new Event('mouseup'))
}
