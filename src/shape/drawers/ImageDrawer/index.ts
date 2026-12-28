import Konva from 'konva'

import { loadImage } from '../../../utils/load-image'

import { Board } from '../../../Board'
import { ImageModel } from '../../models/ImageModel'

/**
 * Inserts images. It is available as `editor.shapes.image`
 */
export class ImageDrawer {
  /**
   * Represents the [[Board]]
   */
  private board: Board

  /**
   * Creates a new image builder component
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    this.board = board
  }

  /**
   * Inserts a new image into the board
   *
   * @param image The file, the url or the node of the image
   * @param config The attributes of the image
   * @returns The new shape
   */
  public async insert(
    image: File | Konva.Image | string,
    config: Partial<Konva.ImageConfig> = {}
  ): Promise<ImageModel> {
    const node = await loadImage(image, this.board.settings.image?.crossOrigin)

    return this.createShape(node, config)
  }

  /**
   * Creates the shape of an image that is already loaded
   *
   * @param node The image node
   * @param config The image node configuration
   *
   * @internal
   */
  public createShape(
    node: Konva.Image,
    config: Partial<Konva.ImageConfig> = {}
  ): ImageModel {
    const ratio = node.width() / node.height()
    const defaultHeight = this.board.stage.height() / 2
    const defaultWidth = defaultHeight * ratio

    ;(node as Konva.Node).setAttrs({
      width: defaultWidth,
      height: defaultHeight,
      x: (this.board.stage.width() - defaultWidth) / 2,
      y: (this.board.stage.height() - defaultHeight) / 2,
      rotation: this.board.stage.rotation() * -1,
      draggable: this.board.settings.selection?.interactive,
      ...config
    })

    return new ImageModel(this.board, node, {
      transformer: {
        keepRatio: true
      }
    })
  }
}
