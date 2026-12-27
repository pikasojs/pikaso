import Konva from 'konva'

import { dragNode } from '../drag-node'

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
  dragNode(transformer.findOne(`.${name}`)!, distances, options)()
}
