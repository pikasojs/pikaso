import { Board } from '../Board'
import { ShapeModel } from '../shape/ShapeModel'

import type { Dimensions, Nullable, Point, ZoomView } from '../types'

/**
 * Zooms and pans the board. It is available as `editor.zoom`
 */
export class Zoom {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the view of the stage before zooming
   */
  private initialView: Nullable<ZoomView> = null

  /**
   * Represents whether the view can be changed or not
   */
  private active = true

  /**
   * Zooms and pans the board. It only changes the view, so it is not part of
   * the history and the exported files
   *
   * @example
   * Zooms with the mouse wheel around the pointer
   * ```ts
   * editor.board.stage.on('wheel', e => {
   *  e.evt.preventDefault()
   *
   *  editor.zoom.by(
   *    e.evt.deltaY > 0 ? 0.9 : 1.1,
   *    editor.board.stage.getPointerPosition()
   *  )
   * })
   * ```
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    this.board = board
  }

  /**
   * Returns the current scale. `1` is the normal size
   */
  public get scale() {
    return this.initialView
      ? this.board.stage.scaleX() / this.initialView.scaleX
      : 1
  }

  /**
   * Returns whether zooming is active or not
   */
  public get isActive() {
    return this.active
  }

  /**
   * Enables zooming
   */
  public enable() {
    this.active = true
  }

  /**
   * Goes back to the normal size and position and disables zooming. The
   * [[Cropper]] uses it, because it works on the whole board
   */
  public disable() {
    this.reset()
    this.active = false
  }

  /**
   * Zooms to the given scale
   *
   * @param scale The new scale. `1` is the normal size
   * @param point The point of the stage that stays in its place. It is the
   * center of the stage by default
   *
   * @example
   * ```ts
   * editor.zoom.to(2)
   * ```
   */
  public to(scale: number, point?: Nullable<Point>) {
    if (!Number.isFinite(scale) || scale <= 0) {
      throw new Error('The zoom scale needs to be a positive number')
    }

    const { stage } = this.board
    const ratio = scale / this.scale

    const { x, y } = point ?? {
      x: stage.width() / 2,
      y: stage.height() / 2
    }

    this.setView({
      x: x - (x - stage.x()) * ratio,
      y: y - (y - stage.y()) * ratio,
      scaleX: stage.scaleX() * ratio,
      scaleY: stage.scaleY() * ratio
    })
  }

  /**
   * Multiplies the current scale by the given ratio
   *
   * @param ratio The ratio. A value greater than `1` zooms in
   * @param point The point of the stage that stays in its place
   *
   * @example
   * ```ts
   * editor.zoom.by(1.1)
   * ```
   */
  public by(ratio: number, point?: Nullable<Point>) {
    this.to(this.scale * ratio, point)
  }

  /**
   * Moves the board
   *
   * @param distance The distance in pixels of the stage
   *
   * @example
   * ```ts
   * editor.zoom.pan({ x: 50, y: 0 })
   * ```
   */
  public pan({ x, y }: Point) {
    const { stage } = this.board

    this.setView({
      ...this.getView(),
      x: stage.x() + x,
      y: stage.y() + y
    })
  }

  /**
   * Zooms and centers the board to show the given shapes
   *
   * @param shapes List of the [[ShapeModel | Shapes]]. It is all of the active
   * shapes by default
   *
   * @example
   * ```ts
   * editor.zoom.fit(editor.selection.list)
   * ```
   */
  public fit(shapes: ShapeModel[] = this.board.activeShapes) {
    const { stage, layer } = this.board

    const rects = shapes.map(shape =>
      shape.node.getClientRect({ relativeTo: layer })
    )

    const left = Math.min(...rects.map(({ x }) => x))
    const top = Math.min(...rects.map(({ y }) => y))
    const right = Math.max(...rects.map(({ x, width }) => x + width))
    const bottom = Math.max(...rects.map(({ y, height }) => y + height))

    const scale = Math.min(
      stage.width() / (right - left),
      stage.height() / (bottom - top)
    )

    if (!Number.isFinite(scale) || scale <= 0) {
      return
    }

    this.setView({
      x: (stage.width() - (left + right) * scale) / 2,
      y: (stage.height() - (top + bottom) * scale) / 2,
      scaleX: scale,
      scaleY: scale
    })
  }

  /**
   * Goes back to the normal size and position
   *
   * @example
   * ```ts
   * editor.zoom.reset()
   * ```
   */
  public reset() {
    if (!this.initialView) {
      return
    }

    this.board.stage.setAttrs(this.initialView)
    this.initialView = null

    this.emitZoom()
  }

  /**
   * Returns the position and size of the board on the stage
   *
   * @example
   * ```ts
   * const { x, y, width, height } = editor.zoom.getRect()
   * ```
   */
  public getRect(): Point & Dimensions {
    const { stage } = this.board
    const { x, y } = this.initialView ?? this.getView()

    return {
      x: stage.x() - x * this.scale,
      y: stage.y() - y * this.scale,
      width: stage.width() * this.scale,
      height: stage.height() * this.scale
    }
  }

  /**
   * Runs an action while the board has its normal size and position
   *
   * @param action The function that needs the board without zoom
   * @returns The value that the action returns
   *
   * @example
   * ```ts
   * const url = editor.zoom.runWithoutZoom(() => editor.board.stage.toDataURL())
   * ```
   */
  public runWithoutZoom<T>(action: () => T): T {
    const view = this.getView()

    this.board.stage.setAttrs(this.initialView ?? view)

    try {
      return action()
    } finally {
      this.board.stage.setAttrs(view)
    }
  }

  /**
   * Returns the current view of the stage
   */
  private getView(): ZoomView {
    const { stage } = this.board

    return {
      x: stage.x(),
      y: stage.y(),
      scaleX: stage.scaleX(),
      scaleY: stage.scaleY()
    }
  }

  /**
   * Changes the view of the stage
   *
   * @param view The new view
   */
  private setView(view: ZoomView) {
    if (!this.active) {
      return
    }

    this.initialView = this.initialView ?? this.getView()
    this.board.stage.setAttrs(view)

    this.emitZoom()
  }

  /**
   * Emits the current view
   */
  private emitZoom() {
    const { x, y } = this.getView()

    this.board.events.emit('board:zoom', {
      data: {
        scale: this.scale,
        x,
        y
      }
    })
  }
}
