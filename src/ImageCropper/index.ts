import Konva from 'konva'

import { cacheNode } from '../utils/cache-node'
import { cloneNode } from '../utils/clone-node'
import { getCropAttributes } from '../utils/get-crop-attributes'
import { getImageSource } from '../utils/get-image-source'

import { Board } from '../Board'
import { NODE_OVERLAY_ATTRIBUTE } from '../constants'

import type { ImageModel } from '../shape/models/ImageModel'
import type { Dimensions, Nullable, Point } from '../types'

/**
 * Crops an image shape with the handles of the transformer
 *
 * @internal
 */
export class ImageCropper {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the image that is cropped
   */
  private readonly shape: ImageModel

  /**
   * Represents the faded copy that shows the whole image while cropping
   */
  private preview: Nullable<Konva.Image> = null

  /**
   * Represents the last valid attributes of the image while cropping
   */
  private attributes: Partial<Konva.ImageConfig> = {}

  constructor(board: Board, shape: ImageModel) {
    this.board = board
    this.shape = shape

    this.stop = this.stop.bind(this)
    this.onChange = this.onChange.bind(this)
    this.onTransform = this.onTransform.bind(this)
  }

  /**
   * Returns whether the image is being cropped or not
   */
  public get isActive() {
    return this.preview !== null
  }

  /**
   * Crops the image to the given area
   *
   * @param rect The area in the coordinates of the image node
   */
  public crop(rect: Point & Dimensions) {
    const { node } = this.shape
    const attributes = node.image() && getCropAttributes(node, rect)

    if (!attributes) {
      return
    }

    this.board.history.create(node, () =>
      (node as Konva.Node).setAttrs(attributes)
    )
  }

  /**
   * Shows the whole image and lets the transformer change the visible area
   */
  public start() {
    const { node } = this.shape

    if (this.isActive || !node.image()) {
      return
    }

    this.board.selection.multi([this.shape])

    node.draggable(false)
    node.on('transform', this.onTransform)
    this.board.events.on(['selection:change', 'history:create'], this.onChange)
    this.board.signal.addEventListener('abort', this.stop)

    this.refresh()
  }

  /**
   * Hides the rest of the image and brings back the normal transformer
   */
  public stop() {
    if (!this.isActive) {
      return
    }

    const { node } = this.shape

    this.preview?.destroy()
    this.preview = null

    node.off('transform', this.onTransform)
    node.draggable(this.shape.isSelectable && !this.shape.hasGroup())
    this.board.events.off(['selection:change', 'history:create'], this.onChange)

    if (this.board.selection.list.includes(this.shape)) {
      this.board.selection.reselect()
    }
  }

  /**
   * Places the preview behind the image and updates the transformer
   */
  private refresh() {
    const { node } = this.shape

    this.preview?.destroy()
    this.preview = this.createPreview()

    node.getParent()?.add(this.preview)
    this.preview.zIndex(node.zIndex())

    this.attributes =
      getCropAttributes(node, { x: 0, y: 0, ...node.size() }) ?? {}

    this.board.selection.transformer.setAttrs({
      rotateEnabled: false,
      keepRatio: false,
      centeredScaling: false,
      enabledAnchors: undefined
    })
  }

  /**
   * Creates a faded copy of the whole image
   */
  private createPreview() {
    const { node } = this.shape
    const { size, crop } = getImageSource(node)

    const ratio = {
      x: node.width() / crop.width,
      y: node.height() / crop.height
    }

    const preview = cloneNode(node)

    ;(preview as Konva.Node).setAttrs({
      ...getCropAttributes(node, {
        x: -crop.x * ratio.x,
        y: -crop.y * ratio.y,
        width: size.width * ratio.x,
        height: size.height * ratio.y
      }),
      id: undefined,
      name: undefined,
      filters: undefined,
      opacity: 0.4,
      listening: false,
      draggable: false,
      [NODE_OVERLAY_ATTRIBUTE]: true
    })

    return preview
  }

  /**
   * Turns the scale of the transformer into the visible area of the image
   */
  private onTransform() {
    const { node } = this.shape

    if (!this.preview) {
      return
    }

    const corner = this.preview
      .getTransform()
      .copy()
      .invert()
      .point(node.getTransform().point({ x: 0, y: 0 }))

    this.attributes =
      getCropAttributes(this.preview, {
        ...corner,
        width: (node.width() * node.scaleX()) / this.preview.scaleX(),
        height: (node.height() * node.scaleY()) / this.preview.scaleY()
      }) ?? this.attributes

    ;(node as Konva.Node).setAttrs(this.attributes)

    if (node.isCached()) {
      cacheNode(node)
    }
  }

  /**
   * Stops when another shape is selected, and follows the image when another
   * action changes it
   */
  private onChange() {
    const { list } = this.board.selection

    if (list.length !== 1 || list[0] !== this.shape) {
      this.stop()
      return
    }

    this.refresh()
  }
}
