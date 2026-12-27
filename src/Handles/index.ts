import Konva from 'konva'

import { drawRotateButton } from '../utils/draw-rotate-button'
import { getHandleCenter } from '../utils/get-handle-center'
import { getHandleName } from '../utils/get-handle-name'
import { getHandleSize } from '../utils/get-handle-size'
import { getPixelSize } from '../utils/get-pixel-size'

import { Board } from '../Board'

import type { Nullable } from '../types'

/**
 * The size of a shape that has enough space between its handles, in pixels of
 * the screen
 */
const COMFORTABLE_SIZE = 52

/**
 * The largest distance of the handles to a small shape, in pixels of the screen
 */
const LARGEST_PADDING = 8

/**
 * Draws the handles of the selection. Their sizes are pixels of the screen, so
 * they look the same on a board of any size
 *
 * @internal
 */
export class Handles {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the transformer that has the handles
   */
  private readonly transformer: Konva.Transformer

  /**
   * Represents the options of the transformer with the sizes on the screen
   */
  private options: Konva.TransformerConfig = {}

  /**
   * Represents the size of a pixel of the screen on the board
   */
  private pixelSize = 1

  /**
   * Represents the name of the handle under the pointer
   */
  private hoveredHandle: Nullable<string> = null

  constructor(board: Board, transformer: Konva.Transformer) {
    this.board = board
    this.transformer = transformer

    this.styleHandle = this.styleHandle.bind(this)

    transformer.findOne<Konva.Rect>('.rotater')?.sceneFunc(drawRotateButton)
    transformer.find<Konva.Rect>('._anchor').forEach(handle => {
      handle.on('mouseenter', () => this.hover(getHandleName(handle)))
      handle.on('mouseleave', () => this.hover(null))
    })

    // the texts, the zoom and the animations change the size without an event
    board.layer.on('beforeDraw', () => this.update())
    board.events.on('board:rescale', () => board.layer.draw())
  }

  /**
   * Returns the space that the handles need below the shapes
   */
  public get spaceBelow() {
    const { transformer } = this
    const size = transformer.anchorSize()
    const offset = transformer.rotateAnchorOffset()
    const hasRotateButton =
      transformer.rotateEnabled() &&
      transformer.rotateAnchorAngle() === 180 &&
      offset > 0

    return hasRotateButton
      ? transformer.padding() + offset + size * 1.5
      : transformer.padding() + size
  }

  /**
   * Returns the name of the handle that is dragged or under the pointer
   */
  private get activeHandle() {
    return this.transformer.isTransforming()
      ? this.transformer.getActiveAnchor()
      : this.hoveredHandle
  }

  /**
   * Updates the options of the transformer
   *
   * @param options The options with the sizes in pixels of the screen
   */
  public setOptions(options: Konva.TransformerConfig) {
    this.options = options

    this.transformer.setAttrs({
      ...options,
      anchorStroke: options.anchorStroke ?? options.borderStroke,
      anchorStyleFunc: this.styleHandle
    })
    this.resize()
  }

  /**
   * Updates everything that depends on the size of the selected shapes and on
   * the size of the board on the screen
   */
  public update() {
    const { transformer } = this

    if (!transformer.visible() || transformer.nodes().length === 0) {
      return
    }

    const pixelSize = getPixelSize(this.board.stage)

    if (pixelSize !== this.pixelSize) {
      this.pixelSize = pixelSize
      this.resize()
    }

    transformer.padding(this.getPadding())

    // the rotate button does not leave the pointer
    if (!transformer.isTransforming()) {
      transformer.setAttrs(this.getRotatePlace())
    }
  }

  /**
   * Turns the sizes on the screen into the sizes on the board
   */
  private resize() {
    const { transformer, pixelSize } = this
    const {
      anchorSize = 0,
      anchorStrokeWidth = 0,
      anchorCornerRadius = 0,
      borderStrokeWidth = 0,
      borderDash = []
    } = this.options

    transformer.setAttrs({
      anchorSize: anchorSize * pixelSize,
      anchorStrokeWidth: anchorStrokeWidth * pixelSize,
      anchorCornerRadius: anchorCornerRadius * pixelSize,
      borderStrokeWidth: borderStrokeWidth * pixelSize,
      borderDash: borderDash.map(length => length * pixelSize)
    })

    // a glow keeps the border visible on a shape of the same color
    transformer.findOne<Konva.Shape>('.back')?.setAttrs({
      shadowColor: '#fff',
      shadowOpacity: 0.7,
      shadowBlur: 2 * pixelSize
    })
  }

  /**
   * Marks the handle under the pointer
   *
   * @param name The name of the handle
   */
  private hover(name: Nullable<string>) {
    this.hoveredHandle = name
    this.transformer.update()
  }

  /**
   * Returns the distance of the handles to the shape. They move away from a
   * small shape instead of covering it
   */
  private getPadding() {
    const { transformer, options, pixelSize } = this

    if (options.padding !== undefined) {
      return options.padding * pixelSize
    }

    const size = Math.min(transformer.width(), transformer.height()) / pixelSize
    const padding = (COMFORTABLE_SIZE - size) / 2

    return Math.max(0, Math.min(LARGEST_PADDING, padding)) * pixelSize
  }

  /**
   * Returns the side of the rotate button. It is below the shape, above it if
   * there is no space, and inside if there is none at all
   */
  private getRotatePlace(): Konva.TransformerConfig {
    const { transformer } = this
    const { rotateAnchorAngle, rotateAnchorOffset = 0 } = this.options
    const offset = rotateAnchorOffset * this.pixelSize

    if (rotateAnchorAngle !== undefined) {
      return { rotateAnchorAngle, rotateAnchorOffset: offset }
    }

    const distance = offset + transformer.padding()
    const below = { angle: 180, y: transformer.height() + distance }
    const above = { angle: 0, y: -distance }

    // the measurement is below the shape
    const places = this.board.settings.measurement
      ? [above, below]
      : [below, above]
    const place = places.find(({ y }) => this.hasRotateSpace(y))

    return {
      rotateAnchorAngle: place?.angle ?? 180,
      rotateAnchorOffset: place ? offset : -offset
    }
  }

  /**
   * Checks whether the whole rotate button fits on the board
   *
   * @param y The vertical position of its center in the transformer
   */
  private hasRotateSpace(y: number) {
    const { transformer } = this
    const { width, height } = this.board.stage.size()
    const radius = (getHandleSize(transformer, 'rotater')?.width ?? 0) / 2
    const center = transformer
      .getAbsoluteTransform()
      .point({ x: transformer.width() / 2, y })

    return (
      center.x >= radius &&
      center.y >= radius &&
      center.x <= width - radius &&
      center.y <= height - radius
    )
  }

  /**
   * Updates the look and the position of a handle
   *
   * @param handle The handle
   */
  private styleHandle(handle: Konva.Rect) {
    const { transformer, pixelSize } = this
    const name = getHandleName(handle)
    const size = getHandleSize(transformer, name)

    if (!size) {
      handle.visible(false)
    }

    if (size && handle.visible()) {
      const isActive = name === this.activeHandle
      const fill = transformer.anchorFill()
      const stroke = transformer.anchorStroke()

      handle.setAttrs({
        ...size,
        ...(name === 'rotater' && { cornerRadius: size.width, strokeWidth: 0 }),
        fill: isActive ? stroke : fill,
        stroke: isActive ? fill : stroke,
        hitStrokeWidth: 14 * pixelSize,
        shadowColor: '#0b1220',
        shadowOpacity: 0.28,
        shadowBlur: 4 * pixelSize,
        shadowOffsetY: pixelSize
      })

      // the position stays at the corner of the shape, which is what is resized
      const center = getHandleCenter(transformer, handle, 2 * pixelSize)

      handle.offset({
        x: handle.x() + size.width / 2 - center.x,
        y: handle.y() + size.height / 2 - center.y
      })
    }

    this.options.anchorStyleFunc?.(handle)
  }
}
