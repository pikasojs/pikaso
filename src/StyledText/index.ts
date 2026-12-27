import Konva from 'konva'

import type { SceneContext } from 'konva/lib/Context'

import { drawTextPieces } from '../utils/draw-text-pieces'
import { getLetterPieces } from '../utils/get-letter-pieces'
import { getLetters } from '../utils/get-letters'
import { getLineParts } from '../utils/get-line-parts'
import { getLineWidth } from '../utils/get-line-width'
import { getTextFont } from '../utils/get-text-font'
import { getTextParts } from '../utils/get-text-parts'
import { getTextPieces } from '../utils/get-text-pieces'
import { measureText } from '../utils/measure-text'

import type { TextConfig, TextPart, TextPiece } from '../types'

/**
 * A text whose parts can have their own style. Konva breaks the lines, this
 * class measures and draws the parts. Without `styles` it is a usual text
 *
 * It replaces private methods of Konva, so `cypress/e2e/text-styles` compares
 * it with the texts of Konva
 *
 * @internal
 */
export class StyledText extends Konva.Text {
  /**
   * Represents the parts that have their own style, in their order
   */
  private parts: TextPart[]

  /**
   * Represents the position of the first letter of each line
   */
  private lineStarts: number[]

  /**
   * Represents the positions of the paragraphs that Konva still has to measure
   */
  private paragraphs: number[]

  /**
   * Represents the position of the line that Konva is measuring
   */
  private lineStart: number

  constructor(config?: TextConfig) {
    super(config)

    // the parts have an effect on everything that depends on the font
    this.on('stylesChange.konva', () => this.fire('fontStyleChange'))
  }

  /**
   * Returns whether a part of the text has its own style
   */
  private get isStyled() {
    // a text with this function draws its letters itself
    return this.parts.length > 0 && !this.charRenderFunc()
  }

  /**
   * Returns the bounds of the text with the line below its last letters
   *
   * @override
   */
  public getSelfRect() {
    const rect = super.getSelfRect()
    const index = this.textArr.length - 1

    if (
      !this.isStyled ||
      !this.getParts(this.textArr[index]?.text, this.lineStarts[index]).some(
        part => part.textDecoration?.includes('underline')
      )
    ) {
      return rect
    }

    const bottom =
      this._getTextTop() +
      this.getBaseline(index) +
      this._getUnderlineOffset() +
      this.fontSize() / 30

    return { ...rect, height: Math.max(rect.height, bottom - rect.y) }
  }

  /**
   * Breaks the text into lines
   *
   * @override
   */
  public _setTextData() {
    const text = this.text()
    const { styles }: TextConfig = this.attrs
    const paragraphs = [...text.matchAll(/\n/g)].map(({ index }) => index + 1)

    this.parts = getTextParts(text, styles)
    this.lineStarts = []
    // Konva measures the dots before the first paragraph
    this.paragraphs = [...(this.ellipsis() ? [0] : []), 0, ...paragraphs]

    super._setTextData()
  }

  /**
   * Returns the width of a text at the position of the current line
   *
   * @override
   */
  public _getTextWidth(text: string, letters?: number): number {
    if (!this.isStyled) {
      return super._getTextWidth(text, letters)
    }

    // Konva does not tell the number of letters when it starts a paragraph
    if (letters === undefined) {
      this.lineStart = this.paragraphs.shift() ?? this.lineStart
    }

    return this.getWidthOf(text, this.lineStart)
  }

  /**
   * Adds a line and moves to the position of the next one
   *
   * @override
   */
  public _addTextLine(line: string, width?: number) {
    if (!this.isStyled) {
      return super._addTextLine(line, width)
    }

    const text = this.align() === 'justify' ? line.trim() : line
    const start = this.lineStart + line.indexOf(text)
    const rest = this.text().slice(this.lineStart + line.length)

    this.lineStarts.push(start)
    this.lineStart = this.text().length - rest.trimStart().length

    return this.textArr.push({
      text,
      width: this.getWidthOf(text, start),
      lastInParagraph: false
    })
  }

  /**
   * Ends the last line with dots
   *
   * @override
   */
  public _tryToAddEllipsisToLastLine() {
    const { paragraphs } = this

    this.paragraphs = []
    this.lineStart = this.lineStarts[this.lineStarts.length - 1]
    super._tryToAddEllipsisToLastLine()
    this.paragraphs = paragraphs
  }

  /**
   * Checks whether the text needs its own canvas, so the shadow of a part does
   * not cover the letters next to it
   *
   * @override
   */
  public _useBufferCanvas(forceFill?: boolean, opacity?: number) {
    if (
      this.isStyled &&
      this.hasShadow() &&
      this.attrs.perfectDrawEnabled !== false
    ) {
      return true
    }

    return super._useBufferCanvas(forceFill, opacity)
  }

  /**
   * Draws the text
   *
   * @override
   */
  public _sceneFunc(context: SceneContext) {
    if (!this.isStyled) {
      super._sceneFunc(context)
      return
    }

    const direction =
      this.direction() === 'inherit' ? context.direction : this.direction()
    const isRightToLeft = direction === 'rtl'

    context.setAttr(
      'textBaseline',
      Konva.legacyTextRendering ? 'middle' : 'alphabetic'
    )
    context.setAttr('textAlign', 'left')
    context.translate(this.padding(), this._getTextTop())

    if (isRightToLeft && this.letterSpacing() !== 0) {
      context.setAttr('letterSpacing', `${this.letterSpacing()}px`)
    }

    this.textArr.forEach((_line, index) =>
      drawTextPieces({
        context,
        node: this,
        pieces: this.getPieces(index, isRightToLeft),
        y: this.getBaseline(index)
      })
    )
  }

  /**
   * Returns the position of the letters of a line
   *
   * @param index The index of the line
   */
  private getBaseline(index: number) {
    const shift = Konva.legacyTextRendering ? 0 : this._baselineShift

    return (index + 0.5) * this.lineHeight() * this.fontSize() + shift
  }

  /**
   * Returns whether Konva draws each letter of a text on its own
   *
   * @param isRightToLeft Whether the text is written from right to left
   */
  private isSplit(isRightToLeft: boolean) {
    return (
      !isRightToLeft &&
      (this.letterSpacing() !== 0 || this.align() === 'justify')
    )
  }

  /**
   * Returns the width of letters that have the same font
   *
   * @param text The letters
   * @param fontStyle The font style, the one of the text by default
   */
  private measure(text: string, fontStyle?: string): number {
    const letterSpacing = this.letterSpacing()
    const spacing = letterSpacing && letterSpacing * getLetters(text).length

    return (
      spacing +
      measureText({
        text,
        font: getTextFont(this, fontStyle),
        hasKerning: !this.isSplit(this.direction() === 'rtl')
      })
    )
  }

  /**
   * Returns the parts of a line. Their positions are the ones in the line
   *
   * @param line The text of the line
   * @param start The position of the line in the text
   */
  private getParts(line = '', start = 0) {
    return getLineParts({ text: this.text(), parts: this.parts, line, start })
  }

  /**
   * Returns the width of a line
   *
   * @param line The text of the line
   * @param start The position of the line in the text
   */
  private getWidthOf(line: string, start: number): number {
    return getLineWidth({
      line,
      parts: this.getParts(line, start),
      measure: this.measure.bind(this)
    })
  }

  /**
   * Returns the pieces of a line with their positions in the text box
   *
   * @param index The index of the line
   * @param isRightToLeft Whether the text is written from right to left
   */
  private getPieces(index: number, isRightToLeft: boolean): TextPiece[] {
    const { text: line, width, lastInParagraph } = this.textArr[index]
    const parts = this.getParts(line, this.lineStarts[index])
    const letterSpacing = isRightToLeft ? this.letterSpacing() : 0
    // only the canvas knows which letters of a right-to-left text get a space
    // shortcut: Chrome puts a space at a styled quote mark before an Arabic
    // word, measure the mark with its word when spaced Arabic texts need it
    const measure = (text: string, fontStyle?: string) =>
      letterSpacing
        ? measureText({
            text,
            font: getTextFont(this, fontStyle),
            letterSpacing
          })
        : this.measure(text, fontStyle)
    const space = this.getWidth() - this.padding() * 2 - width
    const left = { right: space, center: space / 2 }[this.align()] ?? 0
    const isJustified = this.align() === 'justify' && !lastInParagraph

    const pieces = this.isSplit(isRightToLeft)
      ? getLetterPieces({
          line,
          parts,
          gap: isJustified ? space / (line.split(' ').length - 1) : 0,
          measure
        })
      : getTextPieces({ line, parts, isRightToLeft, measure })

    return pieces.map(piece => ({ ...piece, x: piece.x + left }))
  }
}
