import Konva from 'konva'

import { Board } from '../../../Board'

import { ShapeDrawer } from '../../ShapeDrawer'
import { LineModel } from '../../models/LineModel'

import { DrawType } from '../../../types'

/**
 * Inserts lines and lets the user draw them. It is available as
 * `editor.shapes.line`
 */
export class LineDrawer extends ShapeDrawer<Konva.Line, Konva.LineConfig> {
  /**
   * Represents the node that is drawn
   */
  public node: Konva.Line

  /**
   * Creates a new line builder component
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    super(board, DrawType.Line)
  }

  /**
   * @inheritdoc
   * @override
   */
  public insert(config: Konva.LineConfig): LineModel {
    return super.insert(config)
  }

  /**
   * @inheritdoc
   * @override
   */
  public draw(config: Partial<Konva.LineConfig> = {}) {
    super.draw(config)
  }

  /**
   * @inheritdoc
   * @override
   */
  protected createShape(config: Konva.LineConfig): LineModel {
    this.node = new Konva.Line({
      hitStrokeWidth: 15,
      ...config
    })

    return new LineModel(this.board, this.node)
  }

  /**
   * @inheritdoc
   * @override
   */
  protected createDrawnShape() {
    this.createShape({
      globalCompositeOperation: 'source-over',
      points: [this.startPoint.x, this.startPoint.y],
      ...this.config
    })
  }

  /**
   * Continues line drawing by connecting the first point and
   * current point together
   */
  protected onDrawing(e: Konva.KonvaEventObject<MouseEvent>) {
    super.onDrawing(e)

    if (!this.node) {
      return
    }

    const point = this.board.getPointerPosition()
    this.node.points([...this.node.points().slice(0, 2), point.x, point.y])
  }
}
