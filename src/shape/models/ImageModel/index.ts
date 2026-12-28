import Konva from 'konva'

import { getCoverAttributes } from '../../../utils/get-cover-attributes'
import { loadImage } from '../../../utils/load-image'
import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { Board } from '../../../Board'
import { ImageCropper } from '../../../ImageCropper'
import { ShapeModel } from '../../ShapeModel'

import type { Dimensions, Point, ShapeConfig } from '../../../types'

/**
 * An image on the board
 */
export class ImageModel extends ShapeModel<Konva.Image, Konva.ImageConfig> {
  /**
   * Represents the [[ImageCropper]]
   */
  private readonly cropper: ImageCropper

  /**
   * Represents the number of requested images
   */
  private requests = 0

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
   * Replaces the image and keeps its frame, rotation, corners and filters. The
   * new image covers the frame from the center, so it is not stretched
   *
   * It is ignored when another image is set, or the shape is destroyed, before
   * it is loaded
   *
   * @param source The image [[File]], url or node
   *
   * @example
   * ```ts
   * await image.setImage('<IMAGE_URL>')
   * ```
   */
  public async setImage(source: File | Konva.Image | string) {
    this.requests += 1

    const request = this.requests
    const image = await loadImage(
      source,
      this.board.settings.image?.crossOrigin
    )

    if (request !== this.requests || !this.node.getLayer()) {
      return
    }

    this.replaceImage(image)
  }

  /**
   * Replaces the image with one that is already loaded
   *
   * @param image The node of the new image
   *
   * @internal
   */
  public replaceImage(image: Konva.Image) {
    // an image that is still loading is older than this one
    this.requests += 1

    this.board.history.create(this.node, () =>
      (this.node as Konva.Node).setAttrs(getCoverAttributes(this.node, image))
    )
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
