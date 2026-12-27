import Konva from 'konva'

import { getImageSource } from '../get-image-source'
import { imageUrls } from '../image-urls'

/**
 * Returns the url of the image. An image that has no url which works later,
 * such as a canvas or a `blob:` url, is converted to a data url
 *
 * @param image The image element or canvas
 */
export function getImageUrl(image: HTMLImageElement): string {
  const url = imageUrls.get(image) ?? image.src

  if (typeof url === 'string' && url !== '' && !/^blob:/.test(url)) {
    return url
  }

  const { width, height } = getImageSource(new Konva.Image({ image })).size
  const canvas = Konva.Util.createCanvasElement()
  Object.assign(canvas, { width, height })
  canvas.getContext('2d')?.drawImage(image, 0, 0, width, height)

  // shortcut: the photo of a blob becomes a larger PNG, inserting its file does not
  const dataUrl = canvas.toDataURL()

  // unlike a canvas, the content of a blob does not change
  if (url) {
    imageUrls.set(image, dataUrl)
  }

  return dataUrl
}
