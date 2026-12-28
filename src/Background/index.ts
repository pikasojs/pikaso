import Konva from 'konva'

import { imageToDataUrl } from '../utils/image-to-url'
import { createImageFromUrl } from '../utils/create-image-from-url'

import { Board } from '../Board'

import { ImageModel } from '../shape/models/ImageModel'
import { RectModel } from '../shape/models/RectModel'

import type { BackgroundOptions } from '../types'

/**
 * The image behind the shapes and the color above the image. It is available as
 * `editor.board.background`
 */
export class Background {
  /**
   * Represents the background [[ImageModel | image]]
   */
  public image: ImageModel

  /**
   * Represents the background [[RectModel | overlay]]
   */
  public overlay: RectModel

  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the number of requested images
   */
  private requests = 0

  /**
   * Creates a new background image and overlay
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    this.board = board

    const image = new Konva.Image({
      image: undefined
    })
    const overlay = new Konva.Rect()

    this.image = new ImageModel(board, image, {
      internal: true,
      selectable: false,
      history: false
    })

    this.overlay = new RectModel(board, overlay, {
      internal: true,
      selectable: false,
      history: false
    })
  }

  /**
   * Returns the nodes of the image and the overlay
   */
  public get nodes() {
    return [this.image.node, this.overlay.node]
  }

  /**
   * Returns the position of the background
   */
  public getPosition() {
    return {
      x: this.image.node.x() || this.overlay.node.x(),
      y: this.image.node.y() || this.overlay.node.y()
    }
  }

  /**
   * Loads the background image from the given file
   *
   * @param file The image file
   * @param options The background options
   */
  public async setImageFromFile(
    file: File,
    options?: Partial<BackgroundOptions>
  ) {
    await this.loadImage(imageToDataUrl(file), options)
  }

  /**
   * Loads the background image from the given url
   *
   * @param url The image url
   * @param options The background options
   */
  public async setImageFromUrl(
    url: string,
    options?: Partial<BackgroundOptions>
  ) {
    await this.loadImage(url, options)
  }

  /**
   * Changes the color of the overlay, which is above the image
   *
   * @param color The CSS color
   */
  public fill(color: string) {
    this.board.history.create(this.overlay.node, () => {
      this.overlay.node.setAttrs({
        width: this.board.stage.width(),
        height: this.board.stage.height(),
        fill: color
      })
    })
  }

  /**
   * Replaces the background with an image that is already loaded
   *
   * @param background The image node
   * @param options The background options
   *
   * @internal
   */
  public setImage(
    background: Konva.Image,
    options: Partial<BackgroundOptions> = {}
  ) {
    const size = options.size ?? 'resize'

    // an image that is still loading is older than this one
    this.requests += 1

    let width = background.width()
    let height = background.height()

    const ratios = {
      width: this.board.stage.width() / width,
      height: this.board.stage.height() / height
    }

    if (size === 'cover') {
      const ratio = Math.max(ratios.width, ratios.height)
      width *= ratio
      height *= ratio
    }

    if (size === 'contain') {
      const ratio = Math.min(ratios.width, ratios.height)
      width *= ratio
      height *= ratio
    }

    if (size === 'stretch') {
      width = this.board.stage.width()
      height = this.board.stage.height()
    }

    this.board.history.create([this.board.stage, ...this.nodes], () => {
      if (size === 'resize') {
        this.board.stage.setAttrs({
          width,
          height
        })
      }

      this.image.node.setAttrs({
        width,
        height,
        image: background.image(),
        crop: undefined,
        x: options.x ?? background.x(),
        y: options.y ?? background.y()
      })

      this.overlay.node.setAttrs({
        width,
        height
      })
    })
  }

  /**
   * Loads the image and replaces the background with it. An image is ignored
   * when another one is requested before it is loaded
   *
   * @param url The image url or a promise of it
   * @param options The background options
   */
  private async loadImage(
    url: string | Promise<string>,
    options?: Partial<BackgroundOptions>
  ) {
    this.requests += 1

    const request = this.requests

    const background = await createImageFromUrl(
      await url,
      this.board.settings.image?.crossOrigin
    )

    if (request !== this.requests || this.board.signal.aborted) {
      return
    }

    this.setImage(background, options)
  }
}
