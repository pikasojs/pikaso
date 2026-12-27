import type { JsonData } from './export'

export interface LoadOptions {
  /**
   * Checks or changes the url of each image before it is loaded. Throw an error
   * to stop loading. The exported JSON keeps the original url
   */
  resolveImage: (url: string) => string | Promise<string>
}

export interface PreparedJson {
  json: JsonData
  images: Map<string, HTMLImageElement>
}
