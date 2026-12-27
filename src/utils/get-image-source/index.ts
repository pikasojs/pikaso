import Konva from 'konva'

/**
 * Returns the size of the original image and its visible area in pixels of
 * the original image
 *
 * @param node The image node
 */
export function getImageSource(node: Konva.Image) {
  const image = node.image() as HTMLImageElement

  // the natural size of a canvas or an svg without dimensions is not defined
  const size = {
    width: image.naturalWidth || image.width,
    height: image.naturalHeight || image.height
  }

  return {
    size,
    crop: {
      x: node.cropX() ?? 0,
      y: node.cropY() ?? 0,
      width: node.cropWidth() || size.width,
      height: node.cropHeight() || size.height
    }
  }
}
