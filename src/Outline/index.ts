import Konva from 'konva'

import type { Context } from 'konva/lib/Context'

import { getCorners } from '../utils/get-corners'
import { getPixelSize } from '../utils/get-pixel-size'

import { Board } from '../Board'
import { NODE_OVERLAY_ATTRIBUTE } from '../constants'

import type { ShapeModel } from '../shape/ShapeModel'

/**
 * Draws a line around shapes, such as the one under the pointer
 *
 * @internal
 */
export class Outline {
  /**
   * Represents the node that draws the lines of all shapes
   */
  public readonly node: Konva.Shape

  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the function that returns the shapes with a line
   */
  private readonly getShapes: () => ShapeModel[]

  /**
   * Creates the node above the shapes
   *
   * @param board The [[Board]]
   * @param getShapes Returns the shapes with a line, it is called on each draw
   */
  constructor(board: Board, getShapes: () => ShapeModel[]) {
    this.board = board
    this.getShapes = getShapes

    this.node = new Konva.Shape({
      [NODE_OVERLAY_ATTRIBUTE]: true,
      listening: false,
      sceneFunc: context => this.draw(context)
    })

    this.board.layer.add(this.node)
  }

  /**
   * Draws the lines with the same width on the screen at any zoom
   *
   * @param context The context of the canvas
   */
  private draw(context: Context) {
    const shapes = this.getShapes()

    if (shapes.length === 0) {
      return
    }

    const { layer, stage, settings } = this.board
    const pixelSize = getPixelSize(stage) / layer.getAbsoluteScale().x

    context.beginPath()
    shapes.forEach(({ node }) => this.addPath(context, node))

    // the light line keeps the other one visible on a shape of the same color
    context.setAttr('lineWidth', 3.5 * pixelSize)
    context.setAttr('strokeStyle', 'rgba(255, 255, 255, 0.45)')
    context.stroke()

    context.setAttr('lineWidth', 1.5 * pixelSize)
    context.setAttr(
      'strokeStyle',
      settings.selection?.transformer?.borderStroke
    )
    context.stroke()
  }

  /**
   * Adds the box of a node to the path
   *
   * @param context The context of the canvas
   * @param node The node
   */
  private addPath(context: Context, node: Konva.Node) {
    const box = node.getClientRect({ skipTransform: true, skipShadow: true })
    const transform = node.getAbsoluteTransform(this.board.layer)
    const [start, ...corners] = getCorners(box).map(point =>
      transform.point(point)
    )

    context.moveTo(start.x, start.y)
    corners.forEach(({ x, y }) => context.lineTo(x, y))
    context.closePath()
  }
}
