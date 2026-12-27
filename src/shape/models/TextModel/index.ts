import Konva from 'konva'

import { fitText } from '../../../utils/fit-text'
import { followFont } from '../../../utils/follow-font'
import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { Board } from '../../../Board'
import { TextEditor } from '../../../TextEditor'
import { ShapeModel } from '../../ShapeModel'

import type { LabelConfig, TextConfig } from '../../../types'

export class TextModel extends ShapeModel<Konva.Text, TextConfig> {
  /**
   * @inheritdoc
   */
  public config: LabelConfig

  /**
   * Represents the [[TextEditor]]
   */
  private readonly editor: TextEditor

  constructor(board: Board, node: Konva.Text, config: LabelConfig = {}) {
    fitText(node)

    super(board, node, config)

    this.config = { transformer: {}, ...config }
    this.editor = new TextEditor(board, this)

    followFont(board, this)
  }

  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'text'
  }

  /**
   * Returns whether the text is being edited or not
   */
  public get isEditing() {
    return this.editor.isActive
  }

  /**
   * Returns the node that has the text, like the one of a [[LabelModel]]
   */
  public get textNode() {
    return this.node
  }

  /**
   * Lets the user edit the text on the board. A double click or a double tap
   * does the same
   *
   * @example
   * ```ts
   * text.startEditing()
   * ```
   */
  public startEditing() {
    this.editor.start()
  }

  /**
   * Stops editing and saves the text as one step of the history. An emptied
   * text is deleted
   *
   * @example
   * ```ts
   * text.stopEditing()
   * ```
   */
  public stopEditing() {
    this.editor.stop()
  }

  /**
   * @inheritdoc
   * @override
   */
  public rotate(theta: number) {
    this.board.history.create(this.node, () =>
      rotateAroundCenter(this.node, theta)
    )

    this.board.events.emit('shape:rotate', {
      shapes: [this]
    })
  }
}
