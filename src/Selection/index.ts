import Konva from 'konva'

import { AngleTag } from '../AngleTag'
import { Board } from '../Board'
import { Filter } from '../Filter'
import { Handles } from '../Handles'
import { Outline } from '../Outline'
import { Tag } from '../Tag'
import { TextResizer } from '../TextResizer'
import { ShapeModel } from '../shape/ShapeModel'
import { GroupModel } from '../shape/models/GroupModel'
import { NODE_OVERLAY_ATTRIBUTE, TRANSFORMER_ANCHORS } from '../constants'
import { arrangeShapes } from '../utils/arrange-shapes'
import { isBrowser } from '../utils/detect-environment'
import { getPixelSize } from '../utils/get-pixel-size'
import { getTransformerConfig } from '../utils/get-transformer-config'
import { hasImage } from '../utils/has-image'
import { isEditableElement } from '../utils/is-editable-element'

import type {
  Dimensions,
  FilterFunctions,
  Filters,
  Nullable,
  Point
} from '../types'

/**
 * Selects shapes and changes all of the selected shapes at once. It is
 * available as `editor.selection`
 */
export class Selection {
  /**
   * Represents the list of the selected shapes
   */
  public list: Array<ShapeModel> = []

  /**
   * Represents the transformer, which draws the border and the handles
   */
  public transformer: Konva.Transformer

  /**
   * Represents the [[Board]]
   */
  private board: Board

  /**
   * Represents the [[Filter]]
   */
  private readonly filter: Filter

  /**
   * Represents the [[Handles]]
   */
  private readonly handles: Handles

  /**
   * Represents the [[Outline]]
   */
  private readonly outline: Outline

  /**
   * Represents the [[AngleTag]]
   */
  private readonly angleTag: AngleTag

  /**
   * Represents the shape under the pointer
   */
  private hoveredShape: Nullable<ShapeModel> = null

  /**
   * Represents the group whose shapes can be selected and dragged one by one
   */
  private openedGroup: Nullable<ShapeModel> = null

  /**
   * Represents the selection zone rectangle
   */
  private zone: Konva.Rect

  /**
   * Represents the selection dimensions
   */
  private dimensionsTag: Tag | undefined

  /**
   * Represents the [[TextResizer]]
   */
  private readonly textResizer: TextResizer

  /**
   * Represents the start point of selection zone rectangle
   */
  private startPointerPosition: Point

  constructor(board: Board) {
    this.board = board
    this.textResizer = new TextResizer(board)

    this.filter = new Filter(board)

    this.createZone()
    this.createTransformer()

    this.handles = new Handles(board, this.transformer)
    this.angleTag = new AngleTag(board)

    if (this.board.settings.measurement) {
      this.dimensionsTag = new Tag(this.board)
    }

    this.outline = new Outline(board, () => this.getOutlinedShapes())

    this.board.stage.on('mousedown touchstart', this.onDragZoneStart.bind(this))
    this.board.stage.on('mousemove touchmove', this.onDragZoneMove.bind(this))
    this.board.stage.on('mouseup touchend', this.onDragZoneEnd.bind(this))
    this.board.stage.on('dblclick dbltap', this.onDoubleClick.bind(this))

    if (isBrowser()) {
      const { signal } = this.board

      window.addEventListener('mouseup', this.onWindowMouseUp.bind(this), {
        signal
      })
      window.addEventListener('touchend', this.onWindowMouseUp.bind(this), {
        signal
      })
      window.addEventListener('keydown', this.onKeyDown.bind(this), { signal })
    }
  }

  /**
   * Returns the list of the selected shapes
   *
   * @returns array of [[ShapeModel]]
   */
  public get shapes() {
    return this.list
  }

  /**
   * Checks whether the border and the handles are visible
   */
  public get isVisible() {
    return this.list.length > 0
  }

  /**
   * Checks whether nothing can be selected because a drawing tool is active
   *
   */
  public get isDisabled(): boolean {
    return !!this.board.activeDrawing
  }

  /**
   * Returns the transformer, which draws the border and the handles
   */
  public getTransformer() {
    return this.transformer
  }

  /**
   * Selects all shapes that the function returns `true` for
   * @param selector The function that gets each shape
   *
   * @example
   * ```ts
   * editor.board.selection.find(shape => shape.type === 'rect')
   * ```
   *
   * @example
   * ```ts
   * editor.board.selection.find(shape => shape.node.id() === '<id>')
   * ```
   */
  public find(selector: (shape: ShapeModel) => boolean) {
    this.multi(
      this.board.shapes.filter(
        shape => this.canSelect(shape) && selector(shape)
      )
    )
  }

  /**
   * Selects all shapes in the board. The shapes of a group are selected with
   * their group
   *
   * @example
   * ```ts
   * editor.board.selection.selectAll()
   * ```
   */
  public selectAll() {
    this.multi(
      this.board.shapes.filter(
        shape => this.canSelect(shape) && !shape.hasGroup()
      )
    )
  }

  /**
   * Deselects all shapes in the board
   *
   * @example
   * ```ts
   * editor.board.selection.deselectAll()
   * ```
   */
  public deselectAll() {
    this.multi([])
  }

  /**
   * Selects the selected shapes again and leaves out the ones that are deleted
   * or hidden
   *
   * @example
   * ```ts
   * editor.board.selection.reselect()
   * ```
   */
  public reselect() {
    this.multi(this.list.filter(shape => shape.isActive))
  }

  /**
   * Selects the given shapes instead of the selected ones
   *
   * @param shapes The array of [[ShapeModel]]
   */
  public multi(shapes: ShapeModel[]) {
    this.list = shapes

    // the group is open only while nothing but its own shapes is selected
    if (
      shapes.length === 0 ||
      !shapes.every(shape => this.isInOpenedGroup(shape))
    ) {
      this.setOpenedGroup(null)
    }

    const settings = {
      visible: true,
      centeredScaling: false,
      rotationSnaps: [0, 45, 90, 135, 180, 225, 270, 315],
      keepRatio: shapes.length > 1 || shapes.some(hasImage),
      rotateEnabled: true,
      enabledAnchors: TRANSFORMER_ANCHORS,
      ...this.board.settings.selection?.transformer
    } as Konva.TransformerConfig

    this.handles.setOptions(getTransformerConfig(shapes, settings))
    this.transformer.nodes(shapes.map(shape => shape.node))
    this.transformer.show()
    this.handles.update()
    this.measure()

    this.outline.node.moveToTop()
    this.transformer.moveToTop()

    if (shapes.length === 0) {
      this.transformer.hide()
      this.dimensionsTag?.hide()
    }

    this.board.events.emit('selection:change', {
      shapes
    })
  }

  /**
   * Adds a [[ShapeModel | shape]] to the selection
   *
   * @param shape The [[ShapeModel]]
   */
  public add(shape: ShapeModel) {
    const isSelected = this.list.some(item => item.node === shape.node)

    if (isSelected) {
      return
    }

    this.multi([...this.list, shape])
  }

  /**
   * Adds a [[ShapeModel | shape]] to the selection, or removes it if it is
   * selected
   *
   * @param shape The [[ShapeModel]]
   */
  public toggle(shape: ShapeModel) {
    const isSelected = this.list.some(item => item.node === shape.node)

    if (isSelected) {
      this.deselect(shape)
      return
    }

    this.multi([...this.list, shape])
  }

  /**
   * Removes a shape from the selection
   *
   * @param shape The [[ShapeModel]]
   */
  public deselect(shape: ShapeModel) {
    if (!this.list.includes(shape)) {
      return
    }

    this.multi(this.list.filter(item => item !== shape))
  }

  /**
   * Opens the group of the shape and selects the shape. It closes when anything
   * outside of the group is selected, or nothing at all
   *
   * @param shape The [[ShapeModel | shape]] of the group
   *
   * @internal
   */
  public openGroup(shape: ShapeModel) {
    const container = this.board.shapes.find(
      ({ node }) => node === shape.node.getParent()
    )

    this.setOpenedGroup(container ?? null)
    this.multi([shape])
  }

  /**
   * Checks whether the shape is the opened group
   *
   * @param shape The [[ShapeModel]]
   *
   * @internal
   */
  public isOpened(shape: ShapeModel) {
    return this.openedGroup === shape
  }

  /**
   * Checks whether the user can drag the shape. A group is dragged as one until
   * it is opened
   *
   * @param shape The [[ShapeModel]]
   *
   * @internal
   */
  public isDraggable(shape: ShapeModel) {
    return (
      shape.isSelectable && (!shape.hasGroup() || this.isInOpenedGroup(shape))
    )
  }

  /**
   * Draws an outline around the shape that a press on the node selects
   *
   * @param node The node under the pointer, or `null` if there is none
   *
   * @internal
   */
  public hover(node: Nullable<Konva.Stage | Konva.Group | Konva.Shape>) {
    const shape = (node && this.getShape(node)) ?? null

    if (this.hoveredShape === shape) {
      return
    }

    this.hoveredShape = shape
    this.outline.node.moveToTop()
    this.transformer.moveToTop()
  }

  /**
   * Hides the handles and the measurement. The shapes stay selected
   *
   * @internal
   */
  public hideHandles() {
    this.transformer.hide()
    this.dimensionsTag?.hide()
  }

  /**
   * Updates the measurement after the size of a shape changes. It stays hidden
   * while a shape is dragged or edited
   *
   * @internal
   */
  public updateMeasurement() {
    if (!this.dimensionsTag || !this.transformer.visible()) {
      return
    }

    // the transformer can still have the old size
    this.transformer.forceUpdate()
    this.measure()
  }

  /**
   * Deletes all selected shapes
   */
  public delete() {
    if (this.list.length === 0) {
      return
    }

    const shapes = this.list

    this.deselectAll()
    this.board.stage.getContent().style.cursor = 'inherit'

    this.board.history.create(
      shapes.map(shape => shape.node),
      () => shapes.forEach(shape => shape.delete())
    )

    this.board.events.emit('selection:delete', {
      shapes
    })
  }

  /**
   * Duplicates the selected shapes and selects the copies
   *
   * @returns The new shapes
   *
   * @example
   * ```ts
   * editor.selection.duplicate()
   * ```
   */
  public duplicate() {
    const shapes = this.board.history.create([], () =>
      this.list.map(shape => shape.duplicate())
    )

    this.multi(shapes)

    return shapes
  }

  /**
   * Moves the selected shapes in front of all other shapes of their group or board
   *
   * @example
   * ```ts
   * editor.selection.bringToFront()
   * ```
   */
  public bringToFront() {
    arrangeShapes(this.board, this.list, 'front')
  }

  /**
   * Moves the selected shapes behind all other shapes of their group or board.
   * The background image stays behind them
   *
   * @example
   * ```ts
   * editor.selection.sendToBack()
   * ```
   */
  public sendToBack() {
    arrangeShapes(this.board, this.list, 'back')
  }

  /**
   * Moves the selected shapes in front of the next shape above them
   *
   * @example
   * ```ts
   * editor.selection.bringForward()
   * ```
   */
  public bringForward() {
    arrangeShapes(this.board, this.list, 'forward')
  }

  /**
   * Moves the selected shapes behind the next shape below them
   *
   * @example
   * ```ts
   * editor.selection.sendBackward()
   * ```
   */
  public sendBackward() {
    arrangeShapes(this.board, this.list, 'backward')
  }

  /**
   * Moves the selected shapes horizontally with a short animation
   *
   * @param value The distance in pixels
   */
  public async moveX(value: number) {
    const animation = this.board.history.animate(
      this.list.map(shape => shape.node),
      node => ({
        x: node.x() + value
      })
    )

    this.board.events.emit('selection:move', {
      shapes: this.list,
      data: {
        axis: 'x',
        value
      }
    })

    await animation
  }

  /**
   * Moves the selected shapes vertically with a short animation
   *
   * @param value The distance in pixels
   */
  public async moveY(value: number) {
    const animation = this.board.history.animate(
      this.list.map(shape => shape.node),
      node => ({
        y: node.y() + value
      })
    )

    this.board.events.emit('selection:move', {
      shapes: this.list,
      data: {
        axis: 'y',
        value
      }
    })

    await animation
  }

  /**
   * Adds one or multiple filters to the selected shapes
   *
   * @param filters The [[Filters | filter]] or a list of them
   */
  public addFilter(filters: Filters | Filters[]) {
    this.filter.apply(this.list, filters)
    this.reselect()
  }

  /**
   * Removes one or multiple filters from the selected shapes
   *
   * @param filters The [[FilterFunctions | filter]] or a list of them
   */
  public removeFilter(filters: FilterFunctions | FilterFunctions[]) {
    this.filter.remove(this.list, filters)
    this.reselect()
  }

  /**
   * Creates a group of the selected shapes and selects it
   *
   * @param groupName The group name
   */
  public group(groupName: string) {
    if (this.list.length === 0) {
      return
    }

    const { container } = this.board.groups.attach(this.list, groupName)

    this.multi([container])
  }

  /**
   * Creates the rectangle zone instance
   */
  private createZone() {
    const { transformer, zone } = this.board.settings.selection ?? {}
    const color = transformer?.borderStroke ?? ''
    const { r, g, b } = Konva.Util.colorToRGBA(color) ?? { r: 0, g: 0, b: 0 }

    this.zone = new Konva.Rect({
      visible: false,
      [NODE_OVERLAY_ATTRIBUTE]: true,
      fill: `rgba(${r}, ${g}, ${b}, 0.12)`,
      stroke: color,
      strokeScaleEnabled: false,
      ...zone
    })

    this.board.layer.add(this.zone)
  }

  /**
   * Create the transformer and register its event listeners
   */
  private createTransformer() {
    this.transformer = new Konva.Transformer({
      [NODE_OVERLAY_ATTRIBUTE]: true
    })

    /**
     * registers DragStart event
     * Triggers when the client starts dragging the transformer
     */
    this.transformer.on('dragstart', () => {
      this.hideHandles()

      this.board.history.begin(this.list.map(shape => shape.node))

      this.board.events.emit('selection:dragstart', {
        shapes: this.list
      })
    })

    /**
     * registers DragMove event
     * Triggers when the client dragging the transformer
     */
    this.transformer.on('dragmove', () => {
      this.board.events.emit('selection:dragmove', {
        shapes: this.list
      })
    })

    /**
     * registers DragEnd event
     * Triggers when dragging finishes
     */
    this.transformer.on('dragend', () => {
      this.transformer.show()
      this.measure()

      this.board.history.end()

      this.board.events.emit('selection:dragend', {
        shapes: this.list
      })
    })

    /**
     * registers TransformStart event
     * Triggers when the client starts transforming the transformer
     */
    this.transformer.on('transformstart', () => {
      this.board.history.begin(this.list.map(shape => shape.node))
      this.textResizer.start(this.list)

      this.board.events.emit('selection:transformstart', {
        shapes: this.list
      })
    })

    /**
     * registers Transform event
     * Triggers when the client transforming the transformer
     */
    this.transformer.on('transform', e => {
      // the event is fired for each shape, after all of them have changed
      if (e.target === this.list[0]?.node) {
        this.textResizer.resize(
          this.transformer.centeredScaling() || e.evt.altKey
        )
        this.updateMeasurement()

        if (this.transformer.getActiveAnchor()?.startsWith('rotater')) {
          this.angleTag.show(this.transformer.rotation())
        }
      }

      this.board.events.emit('selection:transform', {
        shapes: this.list
      })
    })

    /**
     * registers TransformEnd event
     * Triggers when transforming finishes
     */
    this.transformer.on('transformend', () => {
      this.textResizer.stop()
      this.angleTag.hide()
      this.board.history.end()

      this.board.events.emit('selection:transformend', {
        shapes: this.list
      })
    })

    this.board.layer.add(this.transformer)
  }

  /**
   * Starts creating the selection zone rectangle
   *
   * @param e The trigger event
   */
  private onDragZoneStart(e: Konva.KonvaEventObject<MouseEvent>) {
    if (
      this.board.settings.selection?.interactive === false ||
      this.isDisabled
    ) {
      return
    }

    const shape = this.getShape(e.target)

    if (shape && !this.list.includes(shape)) {
      const isShiftKeyUp = e.evt.shiftKey === true
      const isCtrlKeyUp = e.evt.ctrlKey === true

      if (!isShiftKeyUp && !isCtrlKeyUp) {
        this.multi([shape])
      } else if (isShiftKeyUp && !isCtrlKeyUp) {
        this.add(shape)
      } else if (isCtrlKeyUp && !isShiftKeyUp) {
        this.toggle(shape)
      }

      this.board.setActiveDrawing(null)

      return
    }

    if (
      this.board.activeDrawing !== null ||
      this.isBackgroundNode(e.target) === false
    ) {
      return
    }

    const { zone } = this.board.settings.selection ?? {}

    this.startPointerPosition = this.board.getPointerPosition()

    this.outline.node.moveToTop()
    this.zone
      .setAttrs({
        ...this.startPointerPosition,
        width: 0,
        height: 0,
        strokeWidth: (zone?.strokeWidth ?? 0) * getPixelSize(this.board.stage),
        visible: true
      })
      .moveToTop()
  }

  /**
   * Continues creating the selection zone
   */
  private onDragZoneMove() {
    if (!this.zone.visible()) {
      return
    }

    const { x, y } = this.board.getPointerPosition()

    this.zone.setAttrs({
      x: Math.min(this.startPointerPosition.x, x),
      y: Math.min(this.startPointerPosition.y, y),
      width: Math.abs(x - this.startPointerPosition.x),
      height: Math.abs(y - this.startPointerPosition.y)
    })
  }

  /**
   * Finalizes creating the selection zone
   */
  private onDragZoneEnd() {
    if (!this.zone.visible()) {
      return
    }

    setTimeout(() => {
      this.zone.visible(false)
    }, 10)

    // a click without moving the pointer selects nothing
    if (this.zone.width() === 0 && this.zone.height() === 0) {
      this.deselectAll()
      return
    }

    this.multi(this.getShapesInZone())
  }

  /**
   * Opens the group under the pointer and selects its shape
   *
   * @param e The event of the pointer
   */
  private onDoubleClick({
    target
  }: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (
      this.board.settings.selection?.interactive === false ||
      this.isDisabled
    ) {
      return
    }

    const group = this.getShape(target)

    if (!(group instanceof GroupModel)) {
      return
    }

    const shape = this.getShape(target, group)

    if (shape) {
      this.openGroup(shape)
    }
  }

  /**
   * Opens the given group and closes the previous one
   *
   * @param group The container of the group, or `null` to only close
   */
  private setOpenedGroup(group: Nullable<ShapeModel>) {
    const previous = this.openedGroup

    if (previous === group) {
      return
    }

    this.openedGroup = group
    this.hoveredShape = null

    this.board.shapes
      .filter(
        ({ node }) =>
          previous?.node.isAncestorOf(node) || group?.node.isAncestorOf(node)
      )
      .forEach(shape => shape.node.draggable(this.isDraggable(shape)))
  }

  /**
   * Checks whether the shape belongs to the opened group
   *
   * @param shape The [[ShapeModel]]
   */
  private isInOpenedGroup({ node }: ShapeModel) {
    return (
      this.openedGroup !== null && node.getParent() === this.openedGroup.node
    )
  }

  /**
   * Returns the shapes that the selection zone selects
   */
  private getShapesInZone() {
    if (this.zone.width() === 0 && this.zone.height() === 0) {
      return []
    }

    const box = this.zone.getClientRect()

    return this.board.shapes.filter(
      shape =>
        this.canSelect(shape) &&
        !shape.hasGroup() &&
        Konva.Util.haveIntersection(box, shape.node.getClientRect())
    )
  }

  /**
   * Returns the shapes that have an outline
   */
  private getOutlinedShapes() {
    const { hoveredShape, list, openedGroup, transformer } = this

    if (this.zone.visible()) {
      return this.getShapesInZone()
    }

    const groups = openedGroup?.isActive ? [openedGroup] : []

    // the handles are hidden while the shapes are dragged
    if (transformer.isDragging()) {
      return [...groups, ...list]
    }

    // the handles have a border, which is enough for one shape
    const shapes =
      transformer.visible() && list.length > 1 ? [...groups, ...list] : groups

    if (
      !hoveredShape ||
      !this.canSelect(hoveredShape) ||
      this.isDisabled ||
      transformer.isTransforming() ||
      list.includes(hoveredShape)
    ) {
      return shapes
    }

    return [...shapes, hoveredShape]
  }

  /**
   * Triggers on mouse up to finalize creating the zone
   *
   * @param e The mouse event
   *
   * @see [[Selection.onDragZoneEnd]]
   *
   */
  private onWindowMouseUp(e: MouseEvent | TouchEvent) {
    if (e.target instanceof HTMLCanvasElement) {
      return
    }

    this.onDragZoneEnd()
  }

  /**
   * Handles keyboard events
   *
   * @param e The keyboard event
   */
  private onKeyDown(
    e: Event & {
      key: string
    }
  ) {
    const keyboard = this.board.settings.selection?.keyboard

    if (keyboard?.enabled === false || isEditableElement(e.target)) {
      return
    }

    const nodes = this.transformer.nodes()
    const movingSpaces = keyboard?.movingSpaces ?? 5

    if (this.transformer.getAttr('visible') === false || nodes.length === 0) {
      return
    }

    if (keyboard?.map?.delete?.includes(e.key)) {
      this.delete()
    }

    if (keyboard?.map?.moveLeft?.includes(e.key)) {
      this.moveX(-movingSpaces)
    }

    if (keyboard?.map?.moveRight?.includes(e.key)) {
      this.moveX(movingSpaces)
    }

    if (keyboard?.map?.moveUp?.includes(e.key)) {
      this.moveY(-movingSpaces)
    }

    if (keyboard?.map?.moveDown?.includes(e.key)) {
      this.moveY(movingSpaces)
    }

    if (keyboard?.map?.deselect?.includes(e.key)) {
      this.deselectAll()
    }
  }

  /**
   * Checks whether the shape can be selected. The selectable option of the
   * shape has no effect when the whole selection is not interactive
   *
   * @param shape The [[ShapeModel]]
   */
  private canSelect(shape: ShapeModel) {
    return (
      shape.isActive &&
      (shape.isSelectable ||
        this.board.settings.selection?.interactive === false)
    )
  }

  /**
   * Returns the shape that a press on the node selects
   *
   * @param node The node under the pointer
   * @param group The group to look in, the opened one by default
   */
  private getShape(
    node: Konva.Stage | Konva.Group | Konva.Shape,
    group = this.openedGroup
  ) {
    const parent = this.getParentNode(node, group)

    return this.board.shapes.find(
      shape => shape.node === parent && this.canSelect(shape)
    )
  }

  /**
   * Finds parent node of the give node
   *
   * @returns The parent node
   * @param node The node
   * @param group The group that has the parent node, if the node is in it
   */
  private getParentNode(
    node: Konva.Stage | Konva.Group | Konva.Shape,
    group: Nullable<ShapeModel>
  ): Konva.Group | Konva.Shape {
    let item = node as Konva.Group | Konva.Shape

    while (
      item.parent &&
      item.parent !== group?.node &&
      item.parent.getType() !== 'Layer'
    ) {
      item = item.parent as Konva.Group | Konva.Shape
    }

    return item
  }

  /**
   * Checks whether the node is a background node or not
   *
   * @param node The node
   */
  private isBackgroundNode(node: Konva.Stage | Konva.Group | Konva.Shape) {
    return (
      node === this.board.stage || node === this.board.background.overlay.node
    )
  }

  /**
   * Shows the size of the selected shapes below their handles
   */
  private measure() {
    if (!this.dimensionsTag) {
      return
    }

    this.handles.update()
    this.dimensionsTag.measure(
      this.transformer,
      this.getTransformerRect(),
      this.handles.spaceBelow / this.board.layer.getAbsoluteScale().y
    )
  }

  /**
   * Returns Position and Dimensions of the transformer on the board
   *
   * @returns x, y, width and height of the transformer
   */
  private getTransformerRect(): Point & Dimensions {
    const { layer } = this.board
    const scale = layer.getAbsoluteScale()

    return {
      ...layer.getAbsoluteTransform().copy().invert().point({
        x: this.transformer.x(),
        y: this.transformer.y()
      }),
      width: this.transformer.width() / scale.x,
      height: this.transformer.height() / scale.y
    }
  }
}
