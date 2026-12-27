import Konva from 'konva'

import type { Nullable } from '../../types'

/**
 * Create an image node from the given url
 *
 * @returns an image node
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
    image.onerror = () =>
      reject(
        new Error(`The image could not be loaded: ${String(url).slice(0, 200)}`)
      )
    image.crossOrigin = crossOrigin
    image.src = url
  })
}
