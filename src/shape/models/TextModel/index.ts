import Konva from 'konva'

import { fitText } from '../../../utils/fit-text'
import { followFont } from '../../../utils/follow-font'
import { getTextUpdate } from '../../../utils/get-text-update'
import { rotateAroundCenter } from '../../../utils/rotate-around-center'
import { toggleTextStyle } from '../../../utils/toggle-text-style'
import { updateText } from '../../../utils/update-text'
import { updateTextStyle } from '../../../utils/update-text-style'

import { Board } from '../../../Board'
import { TextEditor } from '../../../TextEditor'
import { ShapeModel } from '../../ShapeModel'

import type {
  LabelConfig,
  TextConfig,
  TextRange,
  TextStyle,
  TextStyleName
} from '../../../types'

/**
 * A text on the board
 */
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

  /**
   * @inheritdoc
   * @override
   */
  public update(attributes: Partial<TextConfig>) {
    updateText(this.board, this, attributes)
  }

  /**
   * @inheritdoc
   * @override
   */
  public duplicate(attributes: Partial<TextConfig> = {}) {
    return super.duplicate(getTextUpdate(this.node, attributes))
  }

  /**
   * Adds a style to a part of the text, or removes it if the whole part has it.
   * While the text is edited, the selected part or the next letter gets it
   *
   * @param name The [[TextStyleName]]
   * @param range The [[TextRange]], the selected part or the whole text by
   * default
   *
   * @example
   * ```ts
   * text.toggleStyle('bold', { start: 0, end: 4 })
   * ```
   */
  public toggleStyle(name: TextStyleName, range?: TextRange) {
    if (this.isEditing) {
      this.editor.toggleStyle(name, range)
      return
    }

    this.update(toggleTextStyle(this.node.getAttrs(), name, range))
  }

  /**
   * Changes the style of a part of the text. While the text is edited, the
   * selected part or the next letter gets it
   *
   * @param style The [[TextStyle]]
   * @param range The [[TextRange]], the selected part or the whole text by
   * default
   *
   * @example
   * ```ts
   * text.updateStyle({ fill: 'red' }, { start: 0, end: 4 })
   * ```
   */
  public updateStyle(style: TextStyle, range?: TextRange) {
    if (this.isEditing) {
      this.editor.updateStyle(style, range)
      return
    }

    this.update(updateTextStyle(this.node.getAttrs(), () => style, range))
  }
}
