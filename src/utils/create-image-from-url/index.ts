import Konva from 'konva'

import { isNode } from '../detect-environment'
import { imageUrls } from '../image-urls'

import type { Nullable } from '../../types'

/**
 * Loads an image and creates its node. It rejects if the image cannot be loaded
 *
 * @returns The image node
 * @param url The image url
 * @param crossOrigin The cross origin mode of the request
 */
export function createImageFromUrl(
  url: string,
  crossOrigin: Nullable<string> = 'anonymous'
): Promise<Konva.Image> {
  return new Promise((resolve, reject) => {
    const image = Konva.Util.createImageElement()

    image.onload = () => resolve(new Konva.Image({ image }))
    image.onerror = () => reject(new Error('The image could not be loaded'))
    image.crossOrigin = crossOrigin
    image.src = url

    // the `src` of an image that is loaded from the web is empty in NodeJs
    if (isNode()) {
      imageUrls.set(image, url)
    }
  })
}
