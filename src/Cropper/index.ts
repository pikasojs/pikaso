import Konva from 'konva'

import { Board } from '../Board'

import { cacheNode } from '../utils/cache-node'
import { createImageFromUrl } from '../utils/create-image-from-url'
import { getImageSource } from '../utils/get-image-source'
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

/**
 * Crops the board with everything on it. It is available as `editor.cropper`
 */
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
   * Returns the current crop frame
   */
  public getInstance() {
    return this.instance
  }

  /**
   * Shows the crop frame
   *
   * @param cropperOptions The [[CropperOptions]]. The defaults are in the
   * `cropper` of the settings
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
    this.board.zoom.disable()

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
   * Hides the crop frame without cropping
   */
  public stop() {
    if (!this.active) {
      return
    }

    this.active = false
    this.board.zoom.enable()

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
   * Zooms the board behind the crop frame. It only works with a `fixed` frame
   *
   * @param value The scale. `1` is the normal size
   */
  public zoom(value: number) {
    if (!this.instance.options.fixed) {
      return false
    }

    const instance = <FixedCropper>this.instance
    instance.zoom(value)
  }

  /**
   * Moves the crop frame, or the board behind a `fixed` one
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
   * Returns the area in the crop frame
   *
   * @returns The position and the size, or `null` if there is no crop frame
   */
  public getRect(): (Point & Dimensions) | null {
    if (!this.isActive) {
      return null
    }

    return this.instance.getRect()
  }

  /**
   * Crops the board to the area in the frame, or to the given one, and hides
   * the frame
   *
   * @param options The [[CropOptions | options]]
   * @returns The cropped area, or `null` if there is none
   */
  public async crop(options: Partial<CropOptions> = {}) {
    const rect = options.rect || this.getRect()

    if (!rect) {
      return null
    }

    this.stop()
    this.board.zoom.reset()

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

    const { crop, density } = this.getVisibleArea()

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
    const { density } = this.getVisibleArea()
    const isCached = node.isCached()

    if (isCached) {
      node.clearCache()
    }

    const url = node.toDataURL({
      ...rect,
      pixelRatio: Math.max(ratio, Math.abs(density.x), Math.abs(density.y))
    })

    if (isCached) {
      cacheNode(node)
    }

    const snapshot = await createImageFromUrl(url)

    return {
      image: snapshot.image(),
      crop: undefined
    }
  }

  /**
   * Returns the visible area of the background image in its own pixels, and
   * the number of these pixels in one pixel of the stage
   */
  private getVisibleArea() {
    const { stage } = this.board
    const { node } = this.board.background.image
    const { crop } = getImageSource(node)

    return {
      crop,
      density: {
        x: crop.width / (node.width() * node.scaleX() * stage.scaleX()),
        y: crop.height / (node.height() * node.scaleY() * stage.scaleY())
      }
    }
  }
}
