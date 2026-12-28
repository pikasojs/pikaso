import Konva from 'konva'

import { Board } from '../../../Board'

import { ShapeDrawer } from '../../ShapeDrawer'
import { LineModel } from '../../models/LineModel'

import { DrawType } from '../../../types'

/**
 * Lets the user draw freehand. It is available as `editor.shapes.pencil`
 */
export class PencilDrawer extends ShapeDrawer<Konva.Line, Konva.LineConfig> {
  /**
   * Represents the node that is drawn
   */
  public node: Konva.Line | null

  /**
   * Creates a new free drawing component
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    super(board, DrawType.Pencil, {
      measurement: false
    })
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
    const node = new Konva.Line(config)

    this.node = node

    return new LineModel(this.board, node)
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
   * Continues free drawing by connecting the points together
   */
  protected onDrawing(e: Konva.KonvaEventObject<MouseEvent>) {
    super.onDrawing(e)

    if (!this.node) {
      return
    }

    const point = this.board.getPointerPosition()
    this.node.points(this.node.points().concat([point.x, point.y]))
  }

  /**
   * Finishes the current line. The pencil stays active to draw another one
   *
   * @override
   */
  protected onFinishDrawing(): void {
    this.isPressed = false

    if (!this.node) {
      return
    }

    this.selectDrawnShape()
    this.board.selection.transformer.hide()

    this.node = null
  }
}
