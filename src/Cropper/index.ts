import Konva from 'konva'

import { Board } from '../Board'

import { createImageFromUrl } from '../utils/create-image-from-url'
import { getRotatedPoint } from '../utils/get-rotated-point'
import { convertDegreeToRadian } from '../utils/degree-to-radian'
import { mergeOptions } from '../utils/merge-options'

import { FixedCircularCropper } from './FixedCircularCropper'
import { FixedRectangleCropper } from './FixedRectangleCropper'
import { FlexibleCircularCropper } from './FlexibleCircularCropper'
import { FlexibleRectangleCropper } from './FlexibleRectangleCropper'

import { isBrowser } from '../utils/detect-environment'

import type {
  CropOptions,
  CropperOptions,
  Dimensions,
  Nullable,
  Point
} from '../types'

type FixedCropper = FixedCircularCropper | FixedRectangleCropper
type FlexibleCropper = FlexibleCircularCropper | FlexibleRectangleCropper

export class Cropper {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the current cropper instance
   */
  private instance:
    | FixedCircularCropper
    | FixedRectangleCropper
    | FlexibleCircularCropper
    | FlexibleRectangleCropper

  /**
   * Represents the cropper is active or not
   */
  private active: boolean

  /**
   * Creates a new cropper instance
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    this.board = board
  }

  /**
   * Returns whether the cropper is active or not
   */
  public get isActive() {
    return this.active
  }

  /**
   * Returns the active cropper instance
   */
  public getInstance() {
    return this.instance
  }

  /**
   * Starts the cropper
   *
   * @param cropperOptions [[CropperOptions]]
   */
  public start(cropperOptions: Partial<CropperOptions> = {}) {
    if (this.active) {
      return
    }

    const options = mergeOptions<CropperOptions>(
      this.board.settings.cropper ?? {},
      cropperOptions
    )

    this.active = true

    // deselect all shapes
    this.board.selection.deselectAll()

    const isCircular = options.circular
    const isFixed = options.fixed && this.board.stage.rotation() === 0

    if (!isFixed && isCircular) {
      this.instance = new FlexibleCircularCropper(this.board, {
        ...options,
        fixed: false,
        circular: true
      })
    }

    if (!isFixed && !isCircular) {
      this.instance = new FlexibleRectangleCropper(this.board, {
        ...options,
        fixed: false,
        circular: false
      })
    }

    if (isFixed && isCircular) {
      this.instance = new FixedCircularCropper(this.board, {
        ...options,
        fixed: true,
        circular: true
      })
    }

    if (isFixed && !isCircular) {
      this.instance = new FixedRectangleCropper(this.board, {
        ...options,
        fixed: true,
        circular: false
      })
    }
  }

  /**
   * Stops the active cropper
   */
  public stop() {
    if (!this.active) {
      return
    }

    this.active = false

    this.instance.layer.remove()

    this.board.layer.setAttrs({
      x: 0,
      y: 0,
      scale: {
        x: 1,
        y: 1
      }
    })

    if (isBrowser()) {
      this.board.stage.container().style.cursor = 'default'
    }
  }

  /**
   * Zooms on the board. It only works in `fixed` mode
   *
   * @param value The zooming value
   */
  public zoom(value: number) {
    if (!this.instance.options.fixed) {
      return false
    }

    const instance = <FixedCropper>this.instance
    instance.zoom(value)
  }

  /**
   * Changes position of cropper zone
   *
   * @param point The [[Point]]
   */
  public setPosition(point: Point) {
    let instance: FixedCropper | FlexibleCropper

    if (this.instance.options.fixed) {
      instance = <FixedCropper>this.instance
      instance.setDraggableOverlayPosition(point)

      return
    }

    instance = <FlexibleCropper>this.instance
    instance.setPosition(point)
  }

  /**
   * Returns current rect of the cropper
   *
   * @returns left, top, width and height of the cropzone rect
   */
  public getRect(): (Point & Dimensions) | null {
    if (!this.isActive) {
      return null
    }

    return this.instance.getRect()
  }

  /**
   * Crops the selected area
   *
   * @param options The [[CropOptions | options]]
   */
  public async crop(options: Partial<CropOptions> = {}) {
    const rect = options.rect || this.getRect()

    if (!rect) {
      return null
    }

    this.stop()

    const { stage, background } = this.board
    const angle = convertDegreeToRadian(stage.rotation())
    const { x, y, scaleX, scaleY } = {
      ...stage.position(),
      scaleX: stage.scaleX(),
      scaleY: stage.scaleY()
    }

    const ratio = Math.min(
      stage.width() / rect.width,
      stage.height() / rect.height
    )

    const size = {
      width: rect.width * ratio,
      height: rect.height * ratio
    }

    const reset = {
      x: 0,
      y: 0,
      scaleX: 1,
      scaleY: 1,
      rotation: 0
    }

    const image =
      this.getCropArea(rect) ?? (await this.createSnapshot(rect, ratio))

    this.board.history.create([stage, ...this.board.getNodes()], () => {
      stage.setAttrs({ ...size, ...reset })
      background.nodes.forEach((node: Konva.Node) =>
        node.setAttrs({ ...size, ...reset })
      )
      ;(background.image.node as Konva.Node).setAttrs(image)

      this.board.shapes
        .filter(shape => !shape.hasGroup())
        .forEach(({ node }) => {
          const center = getRotatedPoint(node.position(), angle)

          node.setAttrs({
            x: (center.x * scaleX + x - rect.x) * ratio,
            y: (center.y * scaleY + y - rect.y) * ratio,
            scaleX: node.scaleX() * scaleX * ratio,
            scaleY: node.scaleY() * scaleY * ratio
          })
        })
    })

    this.board.events.emit('crop', {
      data: {
        options,
        rect
      }
    })

    return rect
  }

  /**
   * Returns the attributes of the background image that show the given area.
   * The original image is kept and only the area is stored
   *
   * @param rect The area to crop
   * @returns `null` when the image is rotated or flipped, because it has to be
   * drawn again
   */
  private getCropArea(
    rect: Point & Dimensions
  ): Nullable<Partial<Konva.ImageConfig>> {
    const { stage } = this.board
    const { node } = this.board.background.image

    if (!node.image()) {
      return {}
    }

    const { crop, density } = this.getImageSource()

    if (
      stage.rotation() !== 0 ||
      node.rotation() !== 0 ||
      density.x < 0 ||
      density.y < 0
    ) {
      return null
    }

    const position = node.getAbsolutePosition()

    return {
      crop: {
        x: crop.x + (rect.x - position.x) * density.x,
        y: crop.y + (rect.y - position.y) * density.y,
        width: rect.width * density.x,
        height: rect.height * density.y
      }
    }
  }

  /**
   * Draws the given area of the background image as a new image. The filters
   * are left out because they stay on the cropped image
   *
   * @param rect The area to draw
   * @param ratio The scale of the area on the cropped board
   */
  private async createSnapshot(
    rect: Point & Dimensions,
    ratio: number
  ): Promise<Partial<Konva.ImageConfig>> {
    const { node } = this.board.background.image
    const { density } = this.getImageSource()
    const isCached = node.isCached()

    if (isCached) {
      node.clearCache()
    }

    const url = node.toDataURL({
      ...rect,
      pixelRatio: Math.max(ratio, Math.abs(density.x), Math.abs(density.y))
    })

    if (isCached) {
      node.cache()
    }

    const snapshot = await createImageFromUrl(url)

    return {
      image: snapshot.image(),
      crop: undefined
    }
  }

  /**
   * Returns the visible area of the background image in its own pixels, and
   * the number of these pixels in one pixel of the board
   */
  private getImageSource() {
    const { stage } = this.board
    const { node } = this.board.background.image
    const image = node.image() as HTMLImageElement

    const crop = {
      x: node.cropX() ?? 0,
      y: node.cropY() ?? 0,
      width: node.cropWidth() || image.naturalWidth || image.width,
      height: node.cropHeight() || image.naturalHeight || image.height
    }

    return {
      crop,
      density: {
        x: crop.width / (node.width() * node.scaleX() * stage.scaleX()),
        y: crop.height / (node.height() * node.scaleY() * stage.scaleY())
      }
    }
  }
}
