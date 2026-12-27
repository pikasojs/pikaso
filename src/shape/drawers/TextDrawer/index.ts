import Konva from 'konva'

import { Board } from '../../../Board'
import { StyledText } from '../../../StyledText'

import { ShapeDrawer } from '../../ShapeDrawer'

import { DrawType } from '../../../types'
import { TextModel } from '../../models/TextModel'

import type { TextConfig } from '../../../types'

export class TextDrawer extends ShapeDrawer<Konva.Text, TextConfig> {
  /**
   * Demonstrates the text shape that is being created
   */
  public node: Konva.Text

  /**
   * Creates a new text builder component
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    super(board, DrawType.Text)
  }

  /**
   * @inheritdoc
   * @override
   */
  public insert(config: TextConfig): TextModel {
    this.stopDrawing()

    return this.createShape(config)
  }

  /**
   * @inheritdoc
   * @override
   */
  public draw(config: Partial<TextConfig> = {}) {
    super.draw(config)
  }

  /**
   * @inheritdoc
   * @override
   */
  protected createShape(config: TextConfig): TextModel {
    this.node = new StyledText(config)

    return new TextModel(this.board, this.node)
  }

  /**
   * Starts drawing a text shape
   */
  protected onStartDrawing() {
    super.onStartDrawing()

    if (!this.isDrawing) {
      return
    }

    this.createShape({
      x: this.startPoint.x,
      y: this.startPoint.y,
      ...this.config
    })
  }

  /**
   * Continues drawing the text by changing its radius
   */
  protected onDrawing(e: Konva.KonvaEventObject<MouseEvent>) {
    super.onDrawing(e)
  }
}
