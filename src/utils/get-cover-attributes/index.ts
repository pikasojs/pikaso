import Konva from 'konva'

import { getImageSource } from '../get-image-source'

/**
 * Calculates the attributes that replace the image of a node and keep its
 * frame. The new image covers the frame from the center
 *
 * @param node The image node
 * @param image The node of the new image
 */
export function getCoverAttributes(
  node: Konva.Image,
  image: Konva.Image
): Partial<Konva.ImageConfig> {
  const { size } = getImageSource(image)

  const width = node.width() || size.width
  const height = node.height() || size.height
  const frame = {
    width: width * Math.abs(node.scaleX()),
    height: height * Math.abs(node.scaleY())
  }

  // the number of image pixels in one pixel of the frame
  const density = Math.min(size.width / frame.width, size.height / frame.height)
  const cropWidth = frame.width * density
  const cropHeight = frame.height * density

  return {
    image: image.image(),
    width,
    height,
    cropX: (size.width - cropWidth) / 2,
    cropY: (size.height - cropHeight) / 2,
    cropWidth,
    cropHeight
  }
}
