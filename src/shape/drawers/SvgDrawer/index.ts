import Konva from 'konva'

import { Board } from '../../../Board'

import { ShapeDrawer } from '../../ShapeDrawer'
import { SvgModel } from '../../models/SvgModel'

import { DrawType } from '../../../types'

/**
 * Inserts the paths of an SVG and lets the user draw them. It is available as
 * `editor.shapes.svg`
 */
export class SvgDrawer extends ShapeDrawer<Konva.Path, Konva.PathConfig> {
  /**
   * Represents the node that is drawn
   */
  public node: Konva.Path

  /**
   * Creates a new svg builder component
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    super(board, DrawType.Svg)
  }

  /**
   * @inheritdoc
   * @override
   */
  public insert(config: Konva.PathConfig): SvgModel {
    return super.insert(config)
  }

  /**
   * @inheritdoc
   * @override
   */
  public draw(config: Partial<Konva.PathConfig> = {}) {
    super.draw(config)
  }

  /**
   * @inheritdoc
   * @override
   */
  protected createShape(config: Konva.PathConfig): SvgModel {
    this.node = new Konva.Path(config)

    return new SvgModel(this.board, this.node)
  }

  /**
   * @inheritdoc
   * @override
   */
  protected createDrawnShape() {
    this.createShape({
      x: this.startPoint.x,
      y: this.startPoint.y,
      scaleX: 0,
      scaleY: 0,
      ...this.config
    })
  }

  /**
   * Continues drawing the svg by changing its scale. It keeps its proportions
   */
  protected onDrawing(e: Konva.KonvaEventObject<MouseEvent>) {
    super.onDrawing(e)

    if (!this.node) {
      return
    }

    const { x, y } = this.startPoint
    const point = this.board.getPointerPosition()
    const rect = this.node.getSelfRect()

    // a straight line has no width or no height
    const scale = Math.max(
      Math.abs(point.x - x) / (rect.width || Infinity),
      Math.abs(point.y - y) / (rect.height || Infinity)
    )

    const left = point.x < x ? x - rect.width * scale : x
    const top = point.y < y ? y - rect.height * scale : y

    this.node.setAttrs({
      x: left - rect.x * scale,
      y: top - rect.y * scale,
      scaleX: scale,
      scaleY: scale
    })
  }
}
