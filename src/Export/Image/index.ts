import Konva from 'konva'

import { Board } from '../../Board'
import { NODE_OVERLAY_ATTRIBUTE } from '../../constants'

import type { ExportImageConfig } from '../../types'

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
  export(config?: Partial<ExportImageConfig>) {
    // the transformers and the other overlays are not part of the image
    const overlays = this.board.stage.find(
      (node: Konva.Node) =>
        node.visible() &&
        (node.getClassName() === 'Transformer' ||
          node.getAttr(NODE_OVERLAY_ATTRIBUTE))
    )

    overlays.forEach(node => node.hide())

    const url = this.board.zoom.runWithoutZoom(() =>
      this.board.stage.toDataURL(config)
    )

    overlays.forEach(node => node.show())

    return url
  }
}
