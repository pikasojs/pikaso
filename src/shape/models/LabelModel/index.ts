import Konva from 'konva'

import { fitText } from '../../../utils/fit-text'
import { followFont } from '../../../utils/follow-font'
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
 * A text with a background on the board
 */
export class LabelModel extends ShapeModel<Konva.Label, Konva.LabelConfig> {
  /**
   * Represents the [[LabelConfig | options]] of the label
   */
  public config: LabelConfig

  /**
   * Represents the [[TextEditor]]
   */
  private readonly editor: TextEditor

  constructor(board: Board, node: Konva.Label, config: LabelConfig = {}) {
    fitText(node.getText() as Konva.Text)

    super(board, node, config)

    this.config = { transformer: {}, ...config }
    this.editor = new TextEditor(board, this)

    followFont(board, this)
  }

  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'label'
  }

  /**
   * Returns whether the text is being edited or not
   */
  public get isEditing() {
    return this.editor.isActive
  }

  /**
   * Returns the text node of the label
   */
  public get textNode() {
    return this.node.getText() as Konva.Text
  }

  /**
   * Returns the node of the background of the label
   */
  public get tagNode() {
    return this.node.getTag() as Konva.Tag
  }

  /**
   * Lets the user edit the text on the board. A double click or a double tap
   * does the same
   *
   * @example
   * ```ts
   * label.startEditing()
   * ```
   */
  public startEditing() {
    this.editor.start()
  }

  /**
   * Stops editing and saves the text as one step of the history. An emptied
   * label is deleted
   *
   * @example
   * ```ts
   * label.stopEditing()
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
   * Changes attributes of the background of the label
   *
   * @param attributes The new attributes
   */
  public updateTag(attributes: Partial<Konva.TagConfig>) {
    this.board.history.create(this.tagNode, () =>
      this.tagNode.setAttrs(attributes)
    )
  }

  /**
   * Changes attributes of the text of the label
   *
   * @param attributes The new attributes
   */
  public updateText(attributes: Partial<TextConfig>) {
    updateText(this.board, this, attributes)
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
   * label.toggleStyle('bold', { start: 0, end: 4 })
   * ```
   */
  public toggleStyle(name: TextStyleName, range?: TextRange) {
    if (this.isEditing) {
      this.editor.toggleStyle(name, range)
      return
    }

    this.updateText(toggleTextStyle(this.textNode.getAttrs(), name, range))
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
   * label.updateStyle({ fill: 'red' }, { start: 0, end: 4 })
   * ```
   */
  public updateStyle(style: TextStyle, range?: TextRange) {
    if (this.isEditing) {
      this.editor.updateStyle(style, range)
      return
    }

    this.updateText(
      updateTextStyle(this.textNode.getAttrs(), () => style, range)
    )
  }
}
