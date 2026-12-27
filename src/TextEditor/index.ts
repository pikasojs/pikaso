import Konva from 'konva'

import { cacheNode } from '../utils/cache-node'
import { isNode } from '../utils/detect-environment'
import { emitTextChange } from '../utils/emit-text-change'

import { Board } from '../Board'

import type { LabelModel } from '../shape/models/LabelModel'
import type { TextModel } from '../shape/models/TextModel'
import type { Nullable } from '../types'

/**
 * The events of the field that the board and the page do not get. They would
 * drag the shape and disable the context menu
 */
const POINTER_EVENTS = [
  'mousedown',
  'mouseup',
  'touchstart',
  'touchend',
  'pointerdown',
  'pointerup',
  'contextmenu'
]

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
   * Represents the text field while the shape is being edited
   */
  private field: Nullable<HTMLTextAreaElement> = null

  /**
   * Represents the text before the edit, which Escape brings back
   */
  private original = ''

  /**
   * Represents the text of the last step of the history
   */
  private recorded = ''

  /**
   * Represents whether the editor itself is changing the text
   */
  private isChanging = false

  constructor(board: Board, shape: LabelModel | TextModel) {
    this.board = board
    this.shape = shape
    this.textNode = shape.textNode

    this.close = this.close.bind(this)
    this.place = this.place.bind(this)
    this.record = this.record.bind(this)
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

    this.original = textNode.text()
    this.recorded = this.original

    this.field = this.createField()
    stage.content.append(this.field)
    this.place()

    // phones open the keyboard only if the field gets the focus at once
    this.field.focus({ preventScroll: true })
    this.field.setSelectionRange(
      this.field.value.length,
      this.field.value.length
    )

    textNode.on('textChange', this.onTextChange)
    layer.on('draw', this.place)
    history.setPendingAction(this.record)
    signal.addEventListener('abort', this.close)

    events.emit('text:editstart', {
      shapes: [this.shape]
    })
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
      this.setText(this.recorded)
    } else {
      this.record()
    }

    this.close()

    if (isEmpty && this.shape.isActive) {
      this.shape.delete()
    }
  }

  /**
   * Brings back the text before the edit and closes the field
   */
  private cancel() {
    this.setText(this.original)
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
    field.remove()

    this.textNode.off('textChange', this.onTextChange)
    layer.off('draw', this.place)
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
   * Records the typed text as one step of the history. The history calls it
   * before another action starts, so the steps stay in their order
   */
  private record() {
    const { history } = this.board
    const text = this.textNode.text()

    if (text === this.recorded) {
      return
    }

    history.setPendingAction(null)

    this.setText(this.recorded)
    history.create(this.shape.node, () => this.setText(text))
    this.recorded = text

    history.setPendingAction(this.record)

    emitTextChange(this.board, this.shape)
  }

  /**
   * Changes the text of the shape and updates its filters
   *
   * @param text The new text
   */
  private setText(text: string) {
    const node: Konva.Node = this.shape.node

    this.isChanging = true
    this.textNode.text(text)
    this.isChanging = false

    node
      .findAncestors((node: Konva.Node) => node.isCached(), true)
      .forEach(node => cacheNode(node))
  }

  /**
   * Creates the text field. It ignores the CSS of the page
   */
  private createField() {
    const field = document.createElement('textarea')

    field.value = this.textNode.text()
    field.setAttribute('aria-label', 'Text')
    field.style.all = 'initial'

    Object.assign(field.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      boxSizing: 'border-box',
      overflow: 'hidden',
      resize: 'none',
      color: 'transparent',
      cursor: 'text',
      overflowWrap: 'break-word',
      transformOrigin: '0 0'
    })

    field.addEventListener('input', () => {
      this.setText(field.value)
      this.place()
    })
    field.addEventListener('blur', this.onBlur.bind(this))
    field.addEventListener('keydown', this.onKeyDown.bind(this))

    POINTER_EVENTS.forEach(name =>
      field.addEventListener(name, e => e.stopPropagation())
    )

    return field
  }

  /**
   * Places the letters of the field exactly over the letters of the shape
   */
  private place() {
    const { textNode } = this

    if (!this.field) {
      return
    }

    if (!this.shape.isVisible || !textNode.getLayer()) {
      this.stop()
      return
    }

    const fill = textNode.fill()
    const direction = textNode.direction()
    const isWrapped =
      typeof textNode.getAttr('width') === 'number' &&
      textNode.wrap() !== 'none'

    // the field is larger than the text, so the cursor fits at its edges
    const space = textNode.fontSize() / 4
    const padding = textNode.padding() + space
    const top = padding + this.getVerticalOffset()
    const width = textNode.width() + space * 2
    const height = textNode.height() + space * 2

    Object.assign(this.field.style, {
      width: `${width}px`,
      height: `${height}px`,
      padding: `${top}px ${padding}px ${padding}px`,
      font: textNode._getContextFont(),
      lineHeight: textNode.lineHeight(),
      letterSpacing: `${textNode.letterSpacing()}px`,
      textAlign: textNode.align(),
      direction: direction === 'inherit' ? '' : direction,
      whiteSpace: isWrapped ? 'pre-wrap' : 'pre',
      wordBreak: textNode.wrap() === 'char' ? 'break-all' : 'normal',
      caretColor: typeof fill === 'string' && fill !== '' ? fill : '#000',
      transform: `matrix(${textNode.getAbsoluteTransform().getMatrix().join()}) translate(${-space}px, ${-space}px)`
    })

    // a field that scrolls does not match a text that is cut off
    const { scrollHeight, scrollWidth } = this.field

    this.field.style.width = `${Math.max(width, scrollWidth)}px`
    this.field.style.height = `${Math.max(height, scrollHeight)}px`
  }

  /**
   * Returns the space above the first line of a text that is higher than its
   * lines
   */
  private getVerticalOffset() {
    const { textNode } = this
    const space =
      textNode.height() -
      textNode.padding() * 2 -
      textNode.textArr.length * textNode.fontSize() * textNode.lineHeight()

    if (textNode.verticalAlign() === 'middle') {
      return space / 2
    }

    return textNode.verticalAlign() === 'bottom' ? space : 0
  }

  /**
   * Returns the shape that a click on the text selects
   */
  private getTarget() {
    const { group } = this.shape

    return (group && this.board.groups.find(group)?.container) || this.shape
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
    this.start()
  }

  /**
   * Stops when the user leaves the field. It stays open while another window
   * is used, because it is still the active element of the page
   */
  private onBlur() {
    // the board can be in another document, such as an iframe
    if (this.field?.ownerDocument.activeElement !== this.field) {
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
   * Closes the field when another action, such as undo, changes the text
   */
  private onTextChange() {
    if (!this.isChanging) {
      this.close()
    }
  }
}
