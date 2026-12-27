import Konva from 'konva'

import type { Point } from '../../../src/types'

/**
 * Drags a handle of the transformer with the mouse
 *
 * @param transformer The transformer
 * @param name The name of the handle
 * @param distances The distances from the start that the pointer visits
 * @param options The options of the mouse events, such as `altKey`
 */
export function dragHandle(
  transformer: Konva.Transformer,
  name: string,
  distances: Point[],
  options: MouseEventInit = {}
) {
  const handle = transformer.findOne(`.${name}`)!
  const start = handle.getAbsolutePosition()

  const createEvent = (type: string, distance: Point) =>
    new MouseEvent(type, {
      ...options,
      clientX: start.x + distance.x,
      clientY: start.y + distance.y
    })

  const evt = createEvent('mousedown', { x: 0, y: 0 })
  transformer.getStage()!.setPointersPositions(evt)
  handle.fire('mousedown', { evt })

  distances.forEach(distance =>
    window.dispatchEvent(createEvent('mousemove', distance))
  )
  window.dispatchEvent(createEvent('mouseup', distances[distances.length - 1]))
}
