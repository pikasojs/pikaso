import Konva from 'konva'

import { Board } from '../../../Board'
import { StyledText } from '../../../StyledText'

import { ShapeDrawer } from '../../ShapeDrawer'

import { DrawType } from '../../../types'
import { TextModel } from '../../models/TextModel'

import type { TextConfig } from '../../../types'

/**
 * Inserts texts and lets the user draw them. It is available as
 * `editor.shapes.text`
 */
export class TextDrawer extends ShapeDrawer<Konva.Text, TextConfig> {
  /**
   * Represents the node that is drawn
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
   * Places the text where the user presses the pointer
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
   * @inheritdoc
   * @override
   */
  protected onDrawing(e: Konva.KonvaEventObject<MouseEvent>) {
    super.onDrawing(e)
  }
}
