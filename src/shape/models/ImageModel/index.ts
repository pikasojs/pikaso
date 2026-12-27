import Konva from 'konva'

import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { Board } from '../../../Board'
import { ImageCropper } from '../../../ImageCropper'
import { ShapeModel } from '../../ShapeModel'

import type { Dimensions, Point, ShapeConfig } from '../../../types'

export class ImageModel extends ShapeModel<Konva.Image, Konva.ImageConfig> {
  /**
   * Represents the [[ImageCropper]]
   */
  private readonly cropper: ImageCropper

  constructor(board: Board, node: Konva.Image, config: ShapeConfig = {}) {
    super(board, node, config)

    this.cropper = new ImageCropper(board, this)
  }

  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'image'
  }

  /**
   * Returns whether the image is being cropped with the transformer or not
   */
  public get isCropping() {
    return this.cropper.isActive
  }

  /**
   * Shows only the given area of the image and keeps it in its place. The
   * original image is kept, so a larger area brings back the hidden parts
   *
   * @param rect The area in the coordinates of the image, before its scale and
   * rotation
   *
   * @example
   * ```ts
   * image.crop({ x: 20, y: 20, width: 200, height: 100 })
   * ```
   */
  public crop(rect: Point & Dimensions) {
    this.cropper.crop(rect)
  }

  /**
   * Shows the whole image and lets the user crop it with the handles of the
   * transformer. It stops when the image is deselected
   *
   * @example
   * ```ts
   * image.node.on('dblclick', () => image.startCropping())
   * ```
   */
  public startCropping() {
    this.cropper.start()
  }

  /**
   * Stops cropping with the transformer
   *
   * @example
   * ```ts
   * image.stopCropping()
   * ```
   */
  public stopCropping() {
    this.cropper.stop()
  }

  /**
   * @inheritdoc
   * @override
   */
  public rotate(theta: number) {
    this.board.history.create(this.node, () =>
      rotateAroundCenter(this.node, theta)
    )

    this.board.events.emit('shape:rotate', {
      shapes: [this]
    })
  }
}
