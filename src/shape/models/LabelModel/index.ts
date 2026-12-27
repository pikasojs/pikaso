import Konva from 'konva'

import { fitText } from '../../../utils/fit-text'
import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { Board } from '../../../Board'
import { TextEditor } from '../../../TextEditor'
import { ShapeModel } from '../../ShapeModel'

import type { LabelConfig, TextConfig } from '../../../types'

export class LabelModel extends ShapeModel<Konva.Label, Konva.LabelConfig> {
  /**
   * The configurations of the label
   */
  public config: LabelConfig

  /**
   * Represents the [[TextEditor]]
   */
  private readonly editor: TextEditor

  constructor(board: Board, node: Konva.Label, config: LabelConfig = {}) {
    fitText(node.getText() as Konva.Text)

    super(board, node, config)

    this.config = config
    this.editor = new TextEditor(board, this)

    node.on('transform', this.transform.bind(this))
  }

  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'label'
  }

  /**
   * Returns the label is in inline editing mode or not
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
   * Returns the tag node of the label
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
   * Updates attributes of the label's tag
   *
   * @param attributes The list of attributes
   */
  public updateTag(attributes: Partial<Konva.TagConfig>) {
    this.board.history.create(this.tagNode, () =>
      this.tagNode.setAttrs(attributes)
    )
  }

  /**
   * Updates attributes of the label's tag
   *
   * @param attributes The list of attributes
   */
  public updateText(attributes: Partial<TextConfig>) {
    this.board.history.create(this.textNode, () =>
      this.textNode.setAttrs(attributes)
    )

    this.updateTransformer()
  }

  /**
   * Controls transforming the label
   * This function rescales the text node and label node
   * to avoid from stretching that
   */
  private transform() {
    if (
      this.config.keepScale === false ||
      this.board.selection.transformer.getActiveAnchor() === 'rotater'
    ) {
      return
    }

    this.textNode.setAttrs({
      width: this.node.width() * this.node.scaleX(),
      scaleX: this.node.scaleY()
    })

    this.node.scaleX(this.textNode.scaleY())
    this.tagNode.scaleX(this.node.scaleY())
  }

  /**
   * updates transformer after changing text
   */
  private updateTransformer() {
    if (this.board.selection.isVisible) {
      this.board.selection.transformer.forceUpdate()
    }
  }
}
