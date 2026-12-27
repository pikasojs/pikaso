import Konva from 'konva'

import { convertDataUrlToBlob } from '../../utils/data-url-to-blob'

import { Board } from '../../Board'
import { NODE_OVERLAY_ATTRIBUTE } from '../../constants'

import type {
  Dimensions,
  ExportBlobConfig,
  ExportImageConfig
} from '../../types'

/**
 * @internal
 */
export class ImageExport {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  constructor(board: Board) {
    this.board = board
  }

  /**
   * Exports the current workspace to image
   *
   * @returns The exported image data url
   * @param config The [[ExportImageConfig | config]]
   */
  public export({
    callback,
    ...config
  }: Partial<ExportImageConfig> = {}): string {
    const url = this.getUrl(this.draw(config), config)

    callback?.(url)

    return url
  }

  /**
   * Exports the current workspace to a blob
   *
   * @returns The exported image
   * @param config The [[ExportBlobConfig | config]]
   */
  public async toBlob(config: Partial<ExportBlobConfig> = {}): Promise<Blob> {
    // Chrome can wait for seconds before `canvas.toBlob` starts
    return convertDataUrlToBlob(this.getUrl(this.draw(config), config))
  }

  /**
   * Draws the workspace without the zoom, the transformers and the other
   * overlays
   *
   * @param config The [[ExportBlobConfig | config]]
   */
  private draw(config: Partial<ExportBlobConfig>): HTMLCanvasElement {
    const { stage, zoom } = this.board
    const { pixelRatio } = config

    const overlays = stage.find(
      (node: Konva.Node) =>
        node.visible() &&
        (node.getClassName() === 'Transformer' ||
          node.getAttr(NODE_OVERLAY_ATTRIBUTE))
    )

    overlays.forEach(node => node.hide())

    try {
      const canvas = zoom.runWithoutZoom(() => stage.toCanvas(config))
      const size = {
        width: (config.width || stage.width()) * (pixelRatio || 1),
        height: (config.height || stage.height()) * (pixelRatio || 1)
      }

      // NodeJs ignores a size that is too large and draws a small image
      if (
        Math.abs(canvas.width - size.width) >= 1 ||
        Math.abs(canvas.height - size.height) >= 1
      ) {
        throw this.getError(size)
      }

      return canvas
    } finally {
      overlays.forEach(node => node.show())
    }
  }

  /**
   * Returns the data url of the canvas. It is empty if the canvas has no size
   * or is too large for the browser
   *
   * @param canvas The canvas
   * @param config The [[ExportBlobConfig | config]]
   */
  private getUrl(
    canvas: HTMLCanvasElement,
    { mimeType, quality }: Partial<ExportBlobConfig>
  ) {
    const url = canvas.toDataURL(mimeType, quality)

    if (url === 'data:,') {
      throw this.getError(canvas)
    }

    return url
  }

  /**
   * Returns the error of an image that cannot be created
   *
   * @param size The size of the image in pixels
   */
  private getError({ width, height }: Dimensions) {
    const size = `${Math.round(width)} × ${Math.round(height)}`

    return new Error(
      `The image could not be exported with a size of ${size} pixels`
    )
  }
}
