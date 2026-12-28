import Konva from 'konva'

import type { Point } from '../../../src/types'

/**
 * Presses the mouse on a node and moves it
 *
 * @param node The node
 * @param distances The distances from the start that the pointer visits
 * @param options The options of the mouse events, such as `altKey`
 * @returns The function that releases the mouse
 */
export function dragNode(
  node: Konva.Node,
  distances: Point[],
  options: MouseEventInit = {}
) {
  const start = node.getAbsolutePosition()

  const createEvent = (type: string, distance: Point) =>
    new MouseEvent(type, {
      ...options,
      clientX: start.x + distance.x,
      clientY: start.y + distance.y
    })

  const evt = createEvent('mousedown', { x: 0, y: 0 })
  node.getStage()!.setPointersPositions(evt)
  node.fire('mousedown', { evt }, true)

  distances.forEach(distance =>
    window.dispatchEvent(createEvent('mousemove', distance))
  )

  return () => {
    window.dispatchEvent(
      createEvent('mouseup', distances[distances.length - 1])
    )
  }
}
