import type { JsonData } from './export'

/**
 * The options of [[Pikaso.load]]
 */
export interface LoadOptions {
  /**
   * Checks or changes the url of each image before it is loaded. Throw an error
   * to stop loading. The exported JSON keeps the original url
   */
  resolveImage: (url: string) => string | Promise<string>
}

/**
 * A checked JSON with its loaded images
 */
export interface PreparedJson {
  json: JsonData
  images: Map<string, HTMLImageElement>
}
