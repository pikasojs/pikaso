import { GroupModel } from '../../shape/models/GroupModel'
import { ImageModel } from '../../shape/models/ImageModel'

import type { ShapeModel } from '../../shape/ShapeModel'

/**
 * Checks whether the shape is an image or a group with an image
 *
 * @param shape The [[ShapeModel | Shape]]
 */
export function hasImage(shape: ShapeModel): boolean {
  if (shape instanceof GroupModel) {
    return shape.node.findOne('Image') !== undefined
  }

  return shape instanceof ImageModel
}
