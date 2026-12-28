import Konva from 'konva'

import { Board } from '../../Board'
import { Filter } from '../../Filter'
import { Flip } from '../../Flip'
import { NODE_DELETED_ATTRIBUTE, NODE_FILTERS_ATTRIBUTE } from '../../constants'
import { arrangeShapes } from '../../utils/arrange-shapes'
import { cloneNode } from '../../utils/clone-node'

import type {
  Filters,
  ShapeConfig,
  FilterFunctions,
  HistoryAnimation,
  Nullable
} from '../../types'

/**
 * A shape on the board. All shapes, the groups and the background extend it
 */
export abstract class ShapeModel<
  T extends Konva.Group | Konva.Shape = Konva.Group | Konva.Shape,
  P extends Konva.ShapeConfig = Konva.ShapeConfig
> {
  /**
   * Represents the Konva node of the shape
   */
  public node: T

  /**
   * Represents the [[ShapeConfig | options]] of the shape
   */
  public config: ShapeConfig

  /**
   * Represents the [[Board]]
   */
  protected readonly board: Board

  /**
   * Represents the [[Flip]]
   */
  private readonly flip: Flip

  /**
   * Represents the [[Filter]]
   */
  private readonly filter: Filter

  /**
   * Represents whether the shape is selectable or not
   */
  private selectable: boolean = false

  /**
   * Represents whether the shape is being dragged or not
   */
  private dragging = false

  /**
   * Creates a new shape
   *
   * @param board The [[Board]]
   * @param node The Konva node
   * @param config The [[ShapeConfig | Config]]
   */
  constructor(board: Board, node: T, config: ShapeConfig = {}) {
    this.board = board
    this.node = node

    this.flip = new Flip(board)
    this.filter = new Filter(board)

    this.selectable =
      config.selectable ?? this.board.settings.selection?.interactive ?? true

    this.config = {
      transformer: {},
      internal: false,
      history: true,
      selectable: true,
      ...config
    }

    if (this.selectable) {
      this.node.draggable(true)
    }

    this.board.layer.add(this.node)

    if (this.config.internal === false) {
      this.board.addShape(this)
    }

    if (this.config.history) {
      this.recordInsertion()
    }

    // register shape events
    this.registerEvents()

    if (this.config.internal === false) {
      this.board.events.emit('shape:create', {
        shapes: [this]
      })
    }
  }

  /**
   * Returns whether the shape is on the board, not deleted and not hidden
   */
  public get isActive() {
    return !this.isDeleted && !this.isInvisible
  }

  /**
   * Returns whether the shape is deleted or not
   */
  public get isDeleted(): boolean {
    return (this.node as Konva.Node).getAttr(NODE_DELETED_ATTRIBUTE) === true
  }

  /**
   * Returns whether the shape and its group are visible
   */
  public get isVisible() {
    return this.node.isVisible()
  }

  /**
   * Returns whether the shape or its group is hidden
   */
  public get isInvisible() {
    return this.isVisible === false
  }

  /**
   * Returns whether the user can select the shape
   */
  public get isSelectable() {
    return this.selectable
  }

  /**
   * Returns the name of the group of the shape, or `null` if it has none
   */
  public get group(): Nullable<string> {
    const parent = this.node.getParent()

    return parent instanceof Konva.Group ? parent.name() : null
  }

  /**
   * Returns the name of the shape
   */
  public get name(): string {
    return this.node.name()
  }

  /**
   * Returns the list of the filters of the shape
   */
  public get filters(): Filters[] {
    return (this.node as Konva.Node).getAttr(NODE_FILTERS_ATTRIBUTE) ?? []
  }

  /**
   * Returns the type of the shape, such as `rect`
   */
  public abstract get type(): string

  /**
   * Changes whether the user can select the shape
   */
  public set isSelectable(selectable: boolean) {
    this.selectable = selectable
    this.node.draggable(this.board.selection.isDraggable(this))

    if (selectable) {
      this.board.addShape(this)
    } else {
      this.deselect()
    }

    // the background is on the list of the shapes only while it is selectable
    if (!selectable && this.config.internal) {
      this.board.removeShape(this)
    }

    this.board.events.emit('shape:selectable', {
      shapes: [this],
      data: {
        selectable
      }
    })
  }

  /**
   * Moves the shape to the group with the given name, or out of its group with
   * `null`
   */
  public set group(name: Nullable<string>) {
    this.board.history.create(this.node, () => {
      if (this.group && name !== this.group) {
        this.board.groups.detach([this], this.group)
      }

      if (name && name.length > 0) {
        this.board.groups.attach([this], name)
      }
    })
  }

  /**
   * Returns whether the shape belongs to a group
   */
  public hasGroup(): boolean {
    return !!this.group
  }

  /**
   * Flips the shape horizontally
   */
  public flipX() {
    this.flip.horizontal([this])
  }

  /**
   * Flips the shape vertically
   */
  public flipY() {
    this.flip.vertical([this])
  }

  /**
   * Adds the shape to the selection
   */
  public select() {
    this.board.selection.add(this)
  }

  /**
   * Removes the shape from the selection
   */
  public deselect() {
    this.board.selection.deselect(this)
  }

  /**
   * Adds one or multiple filters to the shape
   *
   * @param filter The [[Filters | filter]] or a list of them
   */
  public addFilter(filter: Filters | Filters[]) {
    this.filter.apply([this], filter)
  }

  /**
   * Removes one or multiple filters from the shape
   *
   * @param filter The [[FilterFunctions | filter]] or a list of them
   */
  public removeFilter(filter: FilterFunctions | FilterFunctions[]) {
    this.filter.remove([this], filter)
  }

  /**
   * Deletes the shape. An undo or [[ShapeModel.undelete]] brings it back
   */
  public delete() {
    if (this.isDeleted) {
      return
    }

    this.deselect()

    this.board.history.create(this.node, () => {
      this.node.setAttrs({
        visible: false,
        [NODE_DELETED_ATTRIBUTE]: true
      })
    })

    this.board.events.emit('shape:delete', {
      shapes: [this]
    })
  }

  /**
   * Brings back the deleted shape
   */
  public undelete() {
    if (!this.isDeleted) {
      return
    }

    this.board.history.create(this.node, () => {
      this.node.setAttrs({
        visible: true,
        [NODE_DELETED_ATTRIBUTE]: undefined
      })
    })

    this.board.events.emit('shape:undelete', {
      shapes: [this]
    })
  }

  /**
   * Destroys the shape. Undoing this action is not possible
   */
  public destroy() {
    this.deselect()

    this.board.history.remove(this.node)
    this.board.removeShape(this)

    this.node.destroy()

    this.board.events.emit('shape:destroy', {
      shapes: [this]
    })
  }

  /**
   * Creates a copy of the shape above the other shapes. The copy stays in the
   * group of the shape
   *
   * @param attributes The attributes of the copy. It is placed 10 pixels away
   * from the shape by default
   * @returns The new shape
   *
   * @example
   * ```ts
   * const copy = shape.duplicate({ x: 200, y: 100 })
   * ```
   */
  public duplicate(attributes: Partial<P> = {}): this {
    const Model = this.constructor as new (
      board: Board,
      node: T,
      config: ShapeConfig
    ) => this

    const container = this.node.getParent()
    const node = cloneNode(this.node)

    node.setAttrs({
      id: undefined,
      x: this.x() + 10,
      y: this.y() + 10,
      ...attributes
    })

    return this.board.history.create([], () => {
      const shape = new Model(this.board, node, {
        ...this.config,
        internal: false,
        selectable: this.selectable
      })

      if (container && this.hasGroup()) {
        container.add(node)
        node.draggable(this.board.selection.isDraggable(shape))
      }

      return shape
    })
  }

  /**
   * Moves the shape in front of all other shapes of its group or board
   *
   * @example
   * ```ts
   * shape.bringToFront()
   * ```
   */
  public bringToFront() {
    arrangeShapes(this.board, [this], 'front')
  }

  /**
   * Moves the shape behind all other shapes of its group or board.
   * The background image stays behind it
   *
   * @example
   * ```ts
   * shape.sendToBack()
   * ```
   */
  public sendToBack() {
    arrangeShapes(this.board, [this], 'back')
  }

  /**
   * Moves the shape in front of the next shape above it
   *
   * @example
   * ```ts
   * shape.bringForward()
   * ```
   */
  public bringForward() {
    arrangeShapes(this.board, [this], 'forward')
  }

  /**
   * Moves the shape behind the next shape below it
   *
   * @example
   * ```ts
   * shape.sendBackward()
   * ```
   */
  public sendBackward() {
    arrangeShapes(this.board, [this], 'backward')
  }

  /**
   * Rotates the shape around its center
   *
   * @param theta The angle in degrees. It is the new angle, not a step
   */
  public rotate(theta: number) {
    this.board.history.create(this.node, () => this.node.rotation(theta))

    this.board.events.emit('shape:rotate', {
      shapes: [this]
    })
  }

  /**
   * Returns `x` position of the shape
   */
  public x() {
    return this.node.x()
  }

  /**
   * Returns `y` position of the shape
   */
  public y() {
    return this.node.y()
  }

  /**
   * Returns `width` of the shape
   */
  public width() {
    return this.node.width()
  }

  /**
   * Returns `height` of the shape
   */
  public height() {
    return this.node.height()
  }

  /**
   * Returns `scale` value of the shape
   */
  public scale() {
    return this.node.scale()
  }

  /**
   * Returns `scaleX` value of the shape
   */
  public scaleX() {
    return this.node.scaleX()
  }

  /**
   * Returns `scaleY` value of the shape
   */
  public scaleY() {
    return this.node.scaleY()
  }

  /**
   * Shows the shape if it is hidden
   */
  public show() {
    return this.board.history.create(this.node, () => this.node.show())
  }

  /**
   * Hides the shape. It stays on the board
   */
  public hide() {
    this.deselect()

    return this.board.history.create(this.node, () => this.node.hide())
  }

  /**
   * Changes attributes of the shape
   *
   * @param attributes The new attributes
   */
  public update(attributes: Partial<P>) {
    this.board.history.create(this.node, () => this.node.setAttrs(attributes))
  }

  /**
   * Changes attributes of the shape with an animation
   *
   * @param attributes The new attributes and the options of the animation, see
   * [[HistoryAnimation]]
   * @returns A promise that resolves when the animation finishes
   */
  public to(attributes: Partial<P> & HistoryAnimation) {
    return this.board.history.animate([this.node], () => attributes)
  }

  /**
   * Registers required events of the shape
   */
  private registerEvents() {
    const node: Konva.Node = this.node

    /**
     * mouseorver event
     */
    node.on('mouseover', e => {
      if (this.selectable && !this.board.activeDrawing) {
        this.board.stage.getContent().style.cursor = 'move'
        this.board.selection.hover(e.target)
      }
    })

    /**
     * mouseout event
     */
    node.on('mouseout', () => {
      this.board.stage.getContent().style.cursor = 'inherit'
      this.board.selection.hover(null)
    })

    /**
     * dragging start event. The events of the shapes in a group reach the group
     */
    node.on('dragstart', e => {
      if (e.target !== node) {
        return
      }

      this.board.history.begin(this.node)

      if (
        this.selectable === false ||
        this.board.selection.isDisabled ||
        this.board.selection.isOpened(this)
      ) {
        node.stopDrag()
        return
      }

      this.dragging = true
      this.board.events.emit('shape:dragstart', {
        shapes: [this]
      })
    })

    /**
     * dragging move event
     */
    node.on('dragmove', e => {
      if (e.target !== node) {
        return
      }

      this.board.snapGrid.snap(this)
      this.board.events.emit('shape:dragmove', {
        shapes: [this]
      })
    })

    /**
     * dragging end event
     */
    node.on('dragend', e => {
      if (e.target !== node) {
        return
      }

      this.board.snapGrid.stop(this)
      this.board.history.end()

      if (!this.dragging) {
        return
      }

      this.dragging = false
      this.board.events.emit('shape:dragend', {
        shapes: [this]
      })
    })
  }

  /**
   * Records the insertion as a step that brings the shape back from the
   * deleted state
   */
  private recordInsertion() {
    const visible = this.node.visible()

    this.node.setAttrs({
      visible: false,
      [NODE_DELETED_ATTRIBUTE]: true
    })

    this.board.history.create(this.node, () => {
      this.node.setAttrs({
        visible,
        [NODE_DELETED_ATTRIBUTE]: undefined
      })
    })
  }
}
