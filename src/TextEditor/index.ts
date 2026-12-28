import Konva from 'konva'

import { isNode } from '../utils/detect-environment'
import { emitTextChange } from '../utils/emit-text-change'
import { pickAttributes } from '../utils/pick-attributes'
import { updateCache } from '../utils/update-cache'

import { Board } from '../Board'
import { TextField } from '../TextField'
import { TextInput } from '../TextInput'
import { TextSession } from '../TextSession'

import type { LabelModel } from '../shape/models/LabelModel'
import type { TextModel } from '../shape/models/TextModel'
import type {
  Nullable,
  TextConfig,
  TextRange,
  TextSelection,
  TextStyle,
  TextStyleName
} from '../types'

/**
 * Edits the text of a shape on the board. The canvas draws the shape all the
 * time, and a text field with invisible letters over it has the cursor
 *
 * @internal
 */
export class TextEditor {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the text or the label that is edited
   */
  private readonly shape: LabelModel | TextModel

  /**
   * Represents the node that has the text. A destroyed label cannot find it
   */
  private readonly textNode: Konva.Text

  /**
   * Represents the [[TextField]] while the shape is being edited
   */
  private field: Nullable<TextField> = null

  /**
   * Represents the [[TextSession]] while the shape is being edited
   */
  private session: Nullable<TextSession> = null

  /**
   * Represents the values before the edit of the attributes that it changed.
   * Escape brings them back
   */
  private original: Partial<TextConfig> = {}

  /**
   * Represents the values in the last step of the history of the attributes
   * that changed since then
   */
  private recorded: Partial<TextConfig> = {}

  /**
   * Removes the listeners of the field
   */
  private listeners = new AbortController()

  /**
   * Represents whether the editor itself is changing the text
   */
  private isChanging = false

  constructor(board: Board, shape: LabelModel | TextModel) {
    this.board = board
    this.shape = shape
    this.textNode = shape.textNode

    this.close = this.close.bind(this)
    this.record = this.record.bind(this)
    this.onDraw = this.onDraw.bind(this)
    this.onSelectionChange = this.onSelectionChange.bind(this)
    this.onTextChange = this.onTextChange.bind(this)

    const node: Konva.Node = shape.node
    node.on('dblclick dbltap', this.onDoubleClick.bind(this))
  }

  /**
   * Returns whether the text is being edited or not
   */
  public get isActive() {
    return this.field !== null
  }

  /**
   * Opens the text field over the shape
   */
  public start() {
    const { events, history, layer, selection, signal, stage } = this.board
    const { textNode } = this

    if (this.isActive || isNode() || !this.shape.isActive) {
      return
    }

    if (this.isSelectable()) {
      selection.multi([this.getTarget()])
      selection.hideHandles()
      events.on('selection:change', this.onSelectionChange)
    }

    this.original = {}
    this.recorded = {}
    this.listeners = new AbortController()

    const field = new TextField(textNode)
    const { element } = field

    this.field = field
    stage.content.append(element)
    field.update()

    // phones open the keyboard only if the field gets the focus at once
    element.focus({ preventScroll: true })

    this.session = new TextSession({
      field,
      textNode,
      setAttributes: this.setAttributes.bind(this),
      onSelect: this.onSelect.bind(this)
    })
    new TextInput(field, this.session, this.listeners.signal)

    element.addEventListener('blur', this.onBlur.bind(this))
    element.addEventListener('keydown', this.onKeyDown.bind(this))
    textNode.on('textChange stylesChange', this.onTextChange)
    layer.on('draw', this.onDraw)
    history.setPendingAction(this.record)
    signal.addEventListener('abort', this.close)

    events.emit('text:editstart', {
      shapes: [this.shape]
    })
    this.session?.emitSelection()
  }

  /**
   * Records the text and closes the field. An emptied shape is deleted
   */
  public stop() {
    if (!this.isActive) {
      return
    }

    // the stage can be destroyed while its text is edited
    if (!this.textNode.getLayer()) {
      this.close()
      return
    }

    const isEmpty = this.textNode.text().trim() === ''

    if (isEmpty) {
      this.setAttributes(this.recorded)
    } else {
      this.record()
    }

    this.close()

    if (isEmpty && this.shape.isActive) {
      this.shape.delete()
    }
  }

  /**
   * Adds a style to the selected letters, or removes it if all of them have it
   *
   * @param name The [[TextStyleName]]
   * @param range The [[TextRange]], the selected one by default
   */
  public toggleStyle(name: TextStyleName, range?: TextRange) {
    this.session?.toggleStyle(name, range)
  }

  /**
   * Changes the style of the selected letters
   *
   * @param style The [[TextStyle]]
   * @param range The [[TextRange]], the selected one by default
   */
  public updateStyle(style: TextStyle, range?: TextRange) {
    this.session?.updateStyle(style, range)
  }

  /**
   * Brings back the text and the styles before the edit and closes the field
   */
  private cancel() {
    this.setAttributes(this.original)
    this.stop()
  }

  /**
   * Removes the field and brings back the handles
   */
  private close() {
    const { events, history, layer, selection, signal } = this.board
    const { field } = this

    if (!field) {
      return
    }

    // removing the field takes away its focus, which closes it too
    this.field = null
    this.session = null
    this.listeners.abort()
    field.element.remove()

    this.textNode.off('textChange stylesChange', this.onTextChange)
    layer.off('draw', this.onDraw)
    history.setPendingAction(null)
    events.off('selection:change', this.onSelectionChange)
    signal.removeEventListener('abort', this.close)

    if (!signal.aborted && selection.list.includes(this.getTarget())) {
      selection.reselect()
    }

    events.emit('text:editend', {
      shapes: [this.shape]
    })
  }

  /**
   * Records the edit as one step of the history. The history calls it before
   * another action starts, so the steps stay in their order
   */
  private record() {
    const { history } = this.board
    const { recorded } = this
    const attributes = pickAttributes(this.textNode, recorded)

    if (JSON.stringify(attributes) === JSON.stringify(recorded)) {
      return
    }

    history.setPendingAction(null)

    this.setAttributes(recorded)
    history.create(this.shape.node, () => this.setAttributes(attributes))
    this.recorded = {}

    history.setPendingAction(this.record)

    emitTextChange(this.board, this.shape)
  }

  /**
   * Changes the text of the shape and updates its filters
   *
   * @param attributes The changed attributes
   */
  private setAttributes(attributes: Partial<TextConfig>) {
    const before = pickAttributes(this.textNode, attributes)

    this.original = { ...before, ...this.original }
    this.recorded = { ...before, ...this.recorded }

    this.isChanging = true
    this.textNode.setAttrs(attributes)
    this.isChanging = false

    updateCache(this.textNode)
  }

  /**
   * Returns the shape that a click on the text selects
   */
  private getTarget() {
    const { groups, selection } = this.board
    const { group } = this.shape
    const container = group && groups.find(group)?.container

    return container && !selection.isOpened(container) ? container : this.shape
  }

  /**
   * Checks whether the user can select the shape
   */
  private isSelectable() {
    return (
      this.board.settings.selection?.interactive !== false &&
      this.shape.isSelectable &&
      this.getTarget().isSelectable
    )
  }

  /**
   * Starts editing with a double click or a double tap
   *
   * @param e The event of the node
   */
  private onDoubleClick(e: Konva.KonvaEventObject<MouseEvent | TouchEvent>) {
    if (
      this.board.settings.text?.editable === false ||
      this.board.activeDrawing ||
      !this.isSelectable()
    ) {
      return
    }

    e.cancelBubble = true

    if (this.shape.hasGroup()) {
      this.board.selection.openGroup(this.shape)
    }

    this.start()
  }

  /**
   * Keeps the field over the text, and stops when the text is hidden
   */
  private onDraw() {
    if (!this.shape.isVisible || !this.textNode.getLayer()) {
      this.stop()
      return
    }

    this.field?.update()
  }

  /**
   * Tells the app about the selected letters and their style
   *
   * @param selection The [[TextSelection]]
   */
  private onSelect(selection: TextSelection) {
    this.board.events.emit('text:select', {
      shapes: [this.shape],
      data: { ...selection }
    })
  }

  /**
   * Stops when the user leaves the field. It stays open while another window
   * is used, because it is still the active element of the page
   */
  private onBlur() {
    // the board can be in another document, such as an iframe
    const element = this.field?.element

    if (element?.ownerDocument.activeElement !== element) {
      this.stop()
    }
  }

  /**
   * Cancels the edit with Escape
   *
   * @param e The keyboard event
   */
  private onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape' && !e.isComposing) {
      this.cancel()
    }
  }

  /**
   * Stops when another shape is selected
   */
  private onSelectionChange() {
    const { selection } = this.board

    if (selection.list.includes(this.getTarget())) {
      selection.hideHandles()
      return
    }

    this.stop()
  }

  /**
   * Closes the field when another action, such as undo, changes the text or its
   * styles
   */
  private onTextChange() {
    if (!this.isChanging) {
      this.close()
    }
  }
}
