import Konva from 'konva'

import { createImageFromUrl } from '../create-image-from-url'
import { isBrowser } from '../detect-environment'
import { imageToDataUrl } from '../image-to-url'

import type { Nullable } from '../../types'

/**
 * Loads an image from a file or an url. An image node is returned as it is
 *
 * @param source The [[File]], the url or the image node
 * @param crossOrigin The cross origin mode of the request
 */
export async function loadImage(
  source: File | Konva.Image | string,
  crossOrigin?: Nullable<string>
): Promise<Konva.Image> {
  if (source instanceof Konva.Image) {
    return source
  }

  const url =
    isBrowser() && source instanceof File
      ? await imageToDataUrl(source)
      : source

  return createImageFromUrl(url as string, crossOrigin)
}
