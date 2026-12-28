import Konva from 'konva'

import { Board } from '../../Board'
import { Tag } from '../../Tag'
import { ShapeModel } from '../../shape/ShapeModel'
import { isBrowser, isNode } from '../../utils/detect-environment'

import { IShape, IDrawableShape, Point, DrawingOptions } from '../../types'

/**
 * Inserts shapes and lets the user draw them. A custom shape has its own drawer
 * that extends this class
 *
 * @example
 * ```ts
 * editor.shapes.circle.insert({
 *  x: 100,
 *  y: 100,
 *  radius: 10,
 *  fill: 'red'
 * })
 * ```
 *
 * @example
 * ```ts
 * editor.shapes.circle.draw()
 * ```
 *
 * @example
 * ```ts
 * editor.shapes.circle.stopDrawing()
 * ```
 */
export abstract class ShapeDrawer<
  T extends Konva.Shape,
  P extends Konva.ShapeConfig
>
  implements IShape, IDrawableShape
{
  /**
   * Represents the attributes of the shape that is drawn
   */
  public config: Partial<P>

  /**
   * Represents the point where the user starts to draw
   */
  public startPoint: Point

  /**
   * Represents the [[Board]]
   */
  protected readonly board: Board

  /**
   * Represents the tag with the size of the shape that is drawn
   */
  protected dimensionsTag: Tag | undefined

  /**
   * Represents whether the pointer is down while drawing
   */
  protected isPressed = false

  /**
   * Represents the name of the drawing tool
   */
  private drawType: string

  /**
   * Represents the node that is drawn, or the last one
   */
  public abstract node: T | null

  /**
   * Creates a drawer
   *
   * @param board The [[Board]]
   * @param drawType The name of the drawing tool
   * @param options The [[DrawingOptions]]
   */
  constructor(board: Board, drawType: string, options?: DrawingOptions) {
    this.board = board
    this.drawType = drawType

    if (this.board.settings.measurement && options?.measurement !== false) {
      this.dimensionsTag = new Tag(this.board)
    }

    this.onStartDrawing = this.onStartDrawing.bind(this)
    this.onFinishDrawing = this.onFinishDrawing.bind(this)
    this.onDrawing = this.onDrawing.bind(this)

    this.onKeyDown = this.onKeyDown.bind(this)
  }

  /**
   * Checks whether the drawing tool is active
   */
  public get isDrawing() {
    return this.board.activeDrawing === this.drawType
  }

  /**
   * Creates a new shape and adds it to the [[Board]]
   *
   * @param config The attributes of the shape
   * @returns The created [[ShapeModel]]
   *
   * @override
   */
  public insert(config: Konva.ShapeConfig): ShapeModel<T> {
    this.stopDrawing()

    return this.createShape(config)
  }

  /**
   * Lets the user draw the shape on the board
   *
   * @param config The attributes of the shape, such as its color
   *
   * @override
   */
  public draw(config: Partial<P>) {
    if (isNode()) {
      return
    }

    this.config = config

    // stop previous drawing if exists
    this.stopDrawing()

    this.board.setActiveDrawing(this.drawType)

    this.board.stage.on('mousedown touchstart', this.onStartDrawing)
    this.board.stage.on('mousemove touchmove', this.onDrawing)
    this.board.stage.on('mouseup touchend', this.onFinishDrawing)

    if (isBrowser()) {
      const { signal } = this.board

      window.addEventListener('mouseup', this.onFinishDrawing, { signal })
      window.addEventListener('touchend', this.onFinishDrawing, { signal })
      window.addEventListener('keydown', this.onKeyDown, { signal })
    }
  }

  /**
   * Stops drawing
   */
  public stopDrawing() {
    if (isNode()) {
      return
    }

    this.node = null
    this.isPressed = false

    this.board.setActiveDrawing(null)
    this.board.stage.container().style.cursor = 'inherit'
    this.dimensionsTag?.hide()

    this.board.stage.off('mousedown touchstart', this.onStartDrawing)
    this.board.stage.off('mousemove touchmove', this.onDrawing)
    this.board.stage.off('mouseup touchend', this.onFinishDrawing)

    window.removeEventListener('mouseup', this.onFinishDrawing)
    window.removeEventListener('touchend', this.onFinishDrawing)
    window.removeEventListener('keydown', this.onKeyDown)
  }

  /**
   * Returns the position of the shape that is drawn
   *
   * @returns The position as a [[Point]]
   */
  public getShapePosition() {
    return {
      x: this.node!.x(),
      y: this.node!.y()
    }
  }

  /**
   * Is called when the user presses the pointer while the tool is active
   */
  protected onStartDrawing() {
    const { x, y } = this.board.getPointerPosition()

    this.startPoint = { x, y }
    this.isPressed = true
  }

  /**
   * Is called when the pointer moves while the tool is active
   */
  protected onDrawing(e: Konva.KonvaEventObject<MouseEvent>) {
    if (isNode()) {
      return
    }

    if (this.isDrawing) {
      this.board.stage.container().style.cursor = 'crosshair'

      if (this.isPressed && !this.node) {
        this.createDrawnShape()
      }

      if (this.node && this.dimensionsTag) {
        this.dimensionsTag.measure(
          this.node,
          this.node.getClientRect({ relativeTo: this.board.layer })
        )
      }
    }
  }

  /**
   * Is called when the user releases the pointer, and stops drawing
   */
  protected onFinishDrawing() {
    if (isNode()) {
      return
    }

    this.board.stage.container().style.cursor = 'inherit'
    this.selectDrawnShape()

    this.stopDrawing()
  }

  /**
   * Creates the initial shape once the pointer moves, so a click does not add
   * an empty shape
   *
   * @virtual
   */
  protected createDrawnShape() {}

  /**
   * Selects the created shape when drawing finishes
   */
  protected selectDrawnShape() {
    if (this.node && this.board.settings.drawing?.autoSelect) {
      this.board.selection.find(shape => shape.node === this.node)
    }
  }

  /**
   * The keyboard shortcuts for the drawing actions
   */
  private onKeyDown(
    e: Event & {
      key: string
    }
  ) {
    switch (e.key) {
      case 'Escape':
        if (this.board.settings.drawing?.keyboard?.cancelOnEscape) {
          this.stopDrawing()
        }

        break
    }
  }

  /**
   * Creates the shape that is inserted or drawn
   *
   * @param config The attributes of the shape
   *
   * @virtual
   */
  protected abstract createShape(
    config: Partial<Konva.ShapeConfig>
  ): ShapeModel<T>
}
