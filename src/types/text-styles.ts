/**
 * The styles that [[LabelModel.toggleStyle]] adds and removes
 */
export type TextStyleName = 'bold' | 'italic' | 'underline' | 'strikethrough'

export interface TextStyle {
  /**
   * The weight and the slant of the letters, such as `italic bold`
   */
  fontStyle?: string

  /**
   * The lines of the letters, `underline`, `line-through`, both or an empty
   * string
   */
  textDecoration?: string

  /**
   * The color of the letters
   */
  fill?: string
}

export interface TextRange {
  /**
   * The position of the first letter
   */
  start: number

  /**
   * The position after the last letter
   */
  end: number
}

/**
 * A part of a text with its own style. A style that it does not have is the one
 * of the text
 */
export interface TextPart extends TextRange, TextStyle {}

/**
 * A piece of a line that is drawn at once
 *
 * @internal
 */
export interface TextPiece extends TextStyle {
  text: string
  x: number
  width: number

  /**
   * The distance between `x` and the letters
   */
  shift?: number

  isRightToLeft: boolean
}
