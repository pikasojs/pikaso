import { Board } from '../Board'
import { Cropper } from '../Cropper'

import { ImageExport } from './Image'
import { JsonExport } from './Json'

import type { ExportBlobConfig, ExportImageConfig } from '../types'

/**
 * Exports the board as an image, a file or JSON. It is available as
 * `editor.export`
 */
export class Export {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the [[Cropper]]
   */
  private readonly cropper: Cropper

  /**
   * Represents the [[ImageExport]]
   */
  private readonly image: ImageExport

  /**
   * Represents the [[JsonExport]]
   */
  private readonly json: JsonExport

  constructor(board: Board, cropper: Cropper) {
    this.board = board
    this.cropper = cropper

    this.image = new ImageExport(this.board)
    this.json = new JsonExport(this.board)
  }

  /**
   * Exports the board as an image. It throws if the image is too large
   * for the browser
   *
   * @param config The export options
   * @returns The exported image data url
   *
   * @see [[Export.toBlob]] to upload the image or save it as a file
   */
  public toImage(config?: Partial<ExportImageConfig>) {
    this.cropper.stop()

    return this.image.export(config)
  }

  /**
   * Exports the board as a blob, which can be uploaded or saved as
   * a file. It rejects if the image is too large for the browser
   *
   * @param config The export options
   * @returns The exported image
   *
   * @example
   * ```ts
   * const blob = await editor.export.toBlob({
   *   mimeType: 'image/jpeg',
   *   quality: 0.9,
   *   pixelRatio: 2
   * })
   * ```
   */
  public async toBlob(config?: Partial<ExportBlobConfig>) {
    this.cropper.stop()

    return this.image.toBlob(config)
  }

  /**
   * Exports the board as JSON
   *
   * @returns The [[JsonData]], an object that [[Pikaso.load]] loads again
   */
  public toJson() {
    return this.json.export()
  }
}
