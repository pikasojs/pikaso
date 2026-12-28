import Konva from 'konva'

import { NODE_OVERLAY_ATTRIBUTE } from '../constants'

import type { Board } from '../Board'
import type { ShapeModel } from '../shape/ShapeModel'
import type {
  Dimensions,
  GuideLine,
  LineStops,
  Nullable,
  Orientation,
  Point
} from '../types'

/**
 * Snaps the shapes to each other and to the board while they are dragged. It is
 * available as `editor.snapGrid`
 */
export class SnapGrid {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * List of the created guide lines
   */
  private lines: Konva.Line[] = []

  /**
   * Snapping guide line threshold offset
   */
  private offset = 5

  /**
   * Options for snapping guide lines
   */
  private options?: Nullable<Konva.LineConfig> = {}

  /**
   * The active state of the snap grid
   */
  private active = false

  /**
   * The shape under the pointer, which snaps the other dragged shapes with it
   */
  private leader: Nullable<ShapeModel> = null

  /**
   * Creates a new SnapGrid instance
   *
   * @example
   * ```ts
   * editor.snapGrid.setOffset(10)
   * ```
   *
   * @example
   * ```ts
   * editor.snapGrid.setOptions({
   *  stroke: '#fff',
   *  strokeWidth: 2
   * })
   * ```
   *
   * @example
   * ```ts
   * editor.snapGrid.disable()
   * ```
   *
   * @example
   * ```ts
   * editor.snapGrid.enable()
   * ```
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    const options = board.settings.snapToGrid

    this.board = board
    this.options = options
    this.active = options !== null
  }

  /**
   * Returns whether the snap grid is active or not
   */
  public get isActive() {
    return this.active
  }

  /**
   * Changes the style of the guide lines
   *
   * @example
   * ```ts
   * editor.snapGrid.setOptions({
   *  stroke: '#262626',
   *  strokeWidth: 2
   * })
   * ```
   * @param options The attributes of the lines
   */
  public setOptions(options: Konva.LineConfig) {
    this.options = options
  }

  /**
   * Changes how close a shape has to be to a line to snap to it
   *
   * @example
   * ```ts
   * editor.snapGrid.setOffset(5)
   * ```
   * @param offset The distance in pixels
   */
  public setOffset(offset: number) {
    this.offset = offset
  }

  /**
   * Enables the snap grid
   */
  public enable() {
    this.active = true
  }

  /**
   * Disables the snap grid
   */
  public disable() {
    this.active = false
    this.clear()
  }

  /**
   * Takes over the state and the options of another snap grid
   *
   * @param snapGrid The [[SnapGrid]] of the replaced board
   */
  public copy({ active, offset, options }: SnapGrid) {
    this.active = active
    this.offset = offset
    this.options = options
  }

  /**
   * Moves the dragged shapes to the nearest lines and draws these lines. All
   * of the dragged shapes move as one
   *
   * @param shape The dragged [[ShapeModel | shape]]
   */
  public snap(shape: ShapeModel) {
    if (!shape.node.isDragging()) {
      return
    }

    // Konva starts to drag the other selected shapes after the first move
    const isStarting =
      this.leader === null && this.board.selection.list.length > 1

    this.leader ??= shape

    if (!this.active || this.leader !== shape || isStarting) {
      return
    }

    const { activeShapes, zoom } = this.board
    const shapes = activeShapes.filter(({ node }) => node.isDragging())

    if (!shapes.includes(shape)) {
      return
    }

    const parent = shape.node.getParent()
    const others = activeShapes.filter(
      other =>
        !other.node.isDragging() &&
        !other.node.isAncestorOf(shape.node) &&
        (!other.hasGroup() || other.node.getParent() === parent)
    )
    const guideLines = this.getGuideLines(
      this.getEdges(shapes),
      this.getLineStops([zoom.getRect(), ...others.map(this.getRect)])
    )

    this.clear()
    this.draw(guideLines)
    this.move(shapes, guideLines)
  }

  /**
   * Removes the guide lines when the drag of the shape ends
   *
   * @param shape The dragged [[ShapeModel | shape]]
   */
  public stop(shape: ShapeModel) {
    if (this.leader !== shape) {
      return
    }

    this.leader = null
    this.clear()
  }

  /**
   * Removes the guide lines
   */
  private clear() {
    this.lines.forEach(line => line.destroy())
    this.lines = []
  }

  /**
   * Returns the visible box of the shape without its shadow
   *
   * @param shape The [[ShapeModel | shape]]
   */
  private getRect(shape: ShapeModel) {
    return shape.node.getClientRect({ skipShadow: true })
  }

  /**
   * Returns the positions of the sides and the centers of the given boxes
   *
   * @param rects The list of the boxes
   */
  private getLineStops(rects: Array<Point & Dimensions>): LineStops {
    return {
      vertical: rects.flatMap(({ x, width }) => [x, x + width / 2, x + width]),
      horizontal: rects.flatMap(({ y, height }) => [
        y,
        y + height / 2,
        y + height
      ])
    }
  }

  /**
   * Returns the sides and the center of the box around the given shapes
   *
   * @param shapes The list of the [[ShapeModel | shapes]]
   */
  private getEdges(shapes: ShapeModel[]): LineStops {
    const { vertical, horizontal } = this.getLineStops(shapes.map(this.getRect))
    const x = Math.min(...vertical)
    const y = Math.min(...horizontal)

    return this.getLineStops([
      {
        x,
        y,
        width: Math.max(...vertical) - x,
        height: Math.max(...horizontal) - y
      }
    ])
  }

  /**
   * Returns the nearest line of each orientation that is close enough
   *
   * @param edges The edges of the dragged shapes
   * @param stops The positions that the edges can snap to
   */
  private getGuideLines(edges: LineStops, stops: LineStops): GuideLine[] {
    const orientations: Orientation[] = ['vertical', 'horizontal']

    return orientations.flatMap(orientation =>
      edges[orientation]
        .flatMap(edge =>
          stops[orientation]
            .filter(stop => Math.abs(stop - edge) < this.offset)
            .map(stop => ({ stop, distance: stop - edge, orientation }))
        )
        .sort((a, b) => Math.abs(a.distance) - Math.abs(b.distance))
        .slice(0, 1)
    )
  }

  /**
   * Draws the guide lines
   *
   * @param guideLines The list of the guide lines
   */
  private draw(guideLines: GuideLine[]) {
    const { stage, layer } = this.board
    const scale = layer.getAbsoluteScale()

    this.lines = guideLines.map(({ orientation, stop }) => {
      const isVertical = orientation === 'vertical'
      const line = new Konva.Line({
        stroke: '#000',
        strokeWidth: 1,
        dash: [2, 6],
        ...this.options,
        points: isVertical
          ? [0, 0, 0, stage.height() / scale.y]
          : [0, 0, stage.width() / scale.x, 0],
        listening: false,
        [NODE_OVERLAY_ATTRIBUTE]: true
      })

      layer.add(line)
      line.absolutePosition(isVertical ? { x: stop, y: 0 } : { x: 0, y: stop })

      return line
    })
  }

  /**
   * Moves the shapes by the distance to the guide lines
   *
   * @param shapes The list of the dragged [[ShapeModel | shapes]]
   * @param guideLines The list of the guide lines
   */
  private move(shapes: ShapeModel[], guideLines: GuideLine[]) {
    const getDistance = (orientation: Orientation) =>
      guideLines.find(line => line.orientation === orientation)?.distance ?? 0

    shapes.forEach(({ node }) => {
      const { x, y } = node.absolutePosition()

      node.absolutePosition({
        x: x + getDistance('vertical'),
        y: y + getDistance('horizontal')
      })
    })
  }
}
