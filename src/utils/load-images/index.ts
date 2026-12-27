import { createImageFromUrl } from '../create-image-from-url'
import { isNode } from '../detect-environment'
import { imageUrls } from '../image-urls'

import type { LoadOptions, Nullable } from '../../types'

interface Options extends Partial<LoadOptions> {
  crossOrigin?: Nullable<string>
}

/**
 * Loads the given urls. An url that is repeated is loaded once
 *
 * @param urls The list of urls
 * @param options The cross origin mode and the function that resolves an url
 * @returns The image of each url
 */
export async function loadImages(
  urls: string[],
  { crossOrigin, resolveImage }: Options = {}
): Promise<Map<string, HTMLImageElement>> {
  const entries = await Promise.all(
    [...new Set(urls)].map(async url => {
      const source = await resolveUrl(url, resolveImage)

      const node = await createImageFromUrl(source, crossOrigin).catch(() => {
        throw new Error(`The image could not be loaded: ${url.slice(0, 200)}`)
      })
      const image = node.image() as HTMLImageElement

      imageUrls.set(image, url)

      return [url, image] as const
    })
  )

  return new Map(entries)
}

/**
 * Returns the url that has to be requested
 *
 * @param url The original url
 * @param resolveImage The function that resolves an url
 */
async function resolveUrl(
  url: string,
  resolveImage?: LoadOptions['resolveImage']
) {
  if (/^data:/.test(url)) {
    return url
  }

  if (resolveImage) {
    return resolveImage(url)
  }

  // NodeJs reads everything else from the disk
  if (isNode() && !/^https?:\/\//.test(url)) {
    throw new Error(`A local image needs resolveImage: ${url}`)
  }

  return url
}
