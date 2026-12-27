import Konva from 'konva'

import { getImageSource } from '../get-image-source'

import type { Dimensions, Nullable, Point } from '../../types'

/**
 * Calculates the attributes that show only the given area of an image node and
 * keep the area in its place. The area can be larger than the node to bring
 * back the parts of the image that are already cropped
 *
 * @param node The image node
 * @param rect The area in the coordinates of the node
 * @returns The attributes of the image node or `null` if nothing of the image
 * is in the area
 */
export function getCropAttributes(
  node: Konva.Image,
  rect: Point & Dimensions
): Nullable<Partial<Konva.ImageConfig>> {
  const { size, crop } = getImageSource(node)

  // the number of image pixels in one pixel of the node
  const density = {
    x: crop.width / node.width(),
    y: crop.height / node.height()
  }

  const left = Math.max(rect.x, -crop.x / density.x)
  const top = Math.max(rect.y, -crop.y / density.y)
  const width =
    Math.min(rect.x + rect.width, (size.width - crop.x) / density.x) - left
  const height =
    Math.min(rect.y + rect.height, (size.height - crop.y) / density.y) - top

  if (!(width >= 1 && height >= 1)) {
    return null
  }

  return {
    ...node.getTransform().point({
      x: left + node.offsetX(),
      y: top + node.offsetY()
    }),
    width,
    height,
    rotation: node.rotation(),
    scaleX: node.scaleX(),
    scaleY: node.scaleY(),
    cropX: crop.x + left * density.x,
    cropY: crop.y + top * density.y,
    cropWidth: width * density.x,
    cropHeight: height * density.y
  }
}
