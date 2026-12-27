import { LabelModel } from '../../shape/models/LabelModel'
import { TextModel } from '../../shape/models/TextModel'

import type { ShapeModel } from '../../shape/ShapeModel'

/**
 * Checks whether the shape is a text or a label
 *
 * @param shape The [[ShapeModel | Shape]]
 */
export function isTextShape(
  shape: ShapeModel
): shape is LabelModel | TextModel {
  return shape instanceof LabelModel || shape instanceof TextModel
}
