import Konva from 'konva'

import { getFontRuns } from '../utils/get-font-runs'
import { parseFontStyle } from '../utils/parse-font-style'

import type { Nullable, TextConfig, TextFieldRange } from '../types'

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
 * An editable element with invisible letters over a text of the board. It has
 * the cursor and gets the keys, and the canvas draws the text
 *
 * @internal
 */
export class TextField {
  /**
   * Represents the element that the user types in
   */
  public readonly element: HTMLElement

  /**
   * Represents whether the keyboard composes a word, such as a Japanese one
   */
  public isComposing = false

  /**
   * Represents the text of the board
   */
  private readonly textNode: Konva.Text

  constructor(textNode: Konva.Text) {
    this.textNode = textNode
    this.element = this.createElement()
  }

  /**
   * Returns the text of the element
   */
  public get text() {
    return this.element.textContent ?? ''
  }

  /**
   * Returns the selected part of the text, or `null` if the selection is
   * somewhere else on the page
   */
  public get range(): Nullable<TextFieldRange> {
    const { element } = this
    const selection = element.ownerDocument.getSelection()
    const root = element.getRootNode()

    if (!selection || selection.rangeCount === 0) {
      return null
    }

    // Safari hides the selection inside of a web component
    const [range = selection.getRangeAt(0)] =
      root instanceof ShadowRoot && 'getComposedRanges' in selection
        ? selection.getComposedRanges({ shadowRoots: [root] })
        : []
    const position = this.getRange(range)

    return (
      position && {
        ...position,
        isBackward:
          !range.collapsed &&
          selection.anchorNode === range.endContainer &&
          selection.anchorOffset === range.endOffset
      }
    )
  }

  /**
   * Returns the positions of a range of the page in the text
   *
   * @param range The range of the page
   */
  public getRange(range: AbstractRange): Nullable<TextFieldRange> {
    const { element } = this

    if (
      !element.contains(range.startContainer) ||
      !element.contains(range.endContainer)
    ) {
      return null
    }

    return {
      start: this.getPosition(range.startContainer, range.startOffset),
      end: this.getPosition(range.endContainer, range.endOffset)
    }
  }

  /**
   * Selects a part of the text
   *
   * @param range The [[TextFieldRange]]
   */
  public select({ start, end, isBackward }: TextFieldRange) {
    const first = this.getPoint(start)
    const last = this.getPoint(end)
    const [anchor, focus] = isBackward ? [last, first] : [first, last]

    this.element.ownerDocument
      .getSelection()
      ?.setBaseAndExtent(anchor.node, anchor.offset, focus.node, focus.offset)
  }

  /**
   * Shows the text of the board and its fonts, and places the element over it
   *
   * @param range The part to select, the selected one by default
   */
  public update(range?: TextFieldRange) {
    // a keyboard loses the word that it composes if the element changes
    if (!this.isComposing) {
      this.write(range)
    }

    this.place()
  }

  /**
   * Creates the element. It ignores the CSS of the page
   */
  private createElement() {
    const element = document.createElement('div')

    element.setAttribute('contenteditable', 'true')
    element.setAttribute('role', 'textbox')
    element.setAttribute('aria-multiline', 'true')
    element.setAttribute('aria-label', 'Text')
    element.style.all = 'initial'

    Object.assign(element.style, {
      position: 'absolute',
      left: '0',
      top: '0',
      boxSizing: 'border-box',
      overflow: 'hidden',
      color: 'transparent',
      cursor: 'text',
      overflowWrap: 'break-word',
      transformOrigin: '0 0',
      // Safari does not edit an element without them
      userSelect: 'text',
      webkitUserSelect: 'text',
      webkitUserModify: 'read-write'
    })

    element.addEventListener('compositionstart', () => {
      this.isComposing = true
    })
    element.addEventListener('compositionend', () => {
      this.isComposing = false
    })

    POINTER_EVENTS.forEach(name =>
      element.addEventListener(name, e => e.stopPropagation())
    )

    return element
  }

  /**
   * Writes the text into the element, if the browser did not do it already
   *
   * @param range The part to select, the selected one by default
   */
  private write(range?: TextFieldRange) {
    const { element, range: current } = this
    const children = this.createChildren()
    const isWritten =
      children.length === element.childNodes.length &&
      children.every((child, index) =>
        child.isEqualNode(element.childNodes[index])
      )
    const { start, end, isBackward } = range ?? current ?? {}

    if (!isWritten) {
      element.replaceChildren(...children)
    }

    // the keyboard of a phone starts a new word if the selection is set again
    if (
      start !== undefined &&
      end !== undefined &&
      (!isWritten || start !== current?.start || end !== current.end)
    ) {
      this.select({ start, end, isBackward })
    }
  }

  /**
   * Creates an element for each part of the text that has its own font
   */
  private createChildren() {
    const { text = '', styles }: TextConfig = this.textNode.getAttrs()

    const children: HTMLElement[] = getFontRuns(text, styles).map(run => {
      const child = document.createElement('span')

      child.textContent = run.text
      // another font does not change the height of the line
      Object.assign(child.style, { all: 'unset', verticalAlign: 'top' })

      if (run.fontStyle) {
        const { isItalic, weight = 'normal' } = parseFontStyle(run.fontStyle)

        child.style.fontStyle = isItalic ? 'italic' : 'normal'
        child.style.fontWeight = weight
      }

      return child
    })

    // a browser shows an empty last line only with this element
    return text === '' || text.endsWith('\n')
      ? [...children, document.createElement('br')]
      : children
  }

  /**
   * Places the letters of the element exactly over the ones of the board
   */
  private place() {
    const { textNode } = this
    const { style } = this.element

    const fill = textNode.fill()
    const direction = textNode.direction()
    // the getter of the width returns a number for each text
    const isWrapped =
      typeof textNode.getAttrs().width === 'number' &&
      textNode.wrap() !== 'none'

    // the element is larger than the text, so the cursor fits at its edges
    const space = textNode.fontSize() / 4
    const padding = textNode.padding() + space
    const top = padding + this.getVerticalOffset()
    const width = textNode.width() + space * 2
    const height = textNode.height() + space * 2

    Object.assign(style, {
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

    // Konva does not justify a text that is written from right to left
    if (
      textNode.align() === 'justify' &&
      getComputedStyle(this.element).direction === 'rtl'
    ) {
      style.textAlign = 'left'
    }

    // an element that scrolls does not match a text that is cut off
    const { scrollHeight, scrollWidth } = this.element

    style.width = `${Math.max(width, scrollWidth)}px`
    style.height = `${Math.max(height, scrollHeight)}px`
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
   * Returns the position of a point of the page in the text
   *
   * @param node The node of the point
   * @param offset The position in the node
   */
  private getPosition(node: Node, offset: number) {
    const range = this.element.ownerDocument.createRange()

    range.setStart(this.element, 0)
    range.setEnd(node, offset)

    return range.toString().length
  }

  /**
   * Returns the point of the page at a position in the text
   *
   * @param position The position in the text
   */
  private getPoint(position: number) {
    let offset = position

    const child = [...this.element.children].find(({ textContent }) => {
      const length = textContent?.length ?? 0

      if (offset <= length) {
        return true
      }

      offset -= length
      return false
    })

    return child?.firstChild
      ? { node: child.firstChild, offset }
      : { node: this.element, offset: 0 }
  }
}
