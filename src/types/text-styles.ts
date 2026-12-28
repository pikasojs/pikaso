import Konva from 'konva'

import type { TextField } from '../TextField'
import type { TextConfig } from './shapes'

/**
 * The styles that [[LabelModel.toggleStyle]] adds and removes
 */
export type TextStyleName = 'bold' | 'italic' | 'underline' | 'strikethrough'

/**
 * The style of some letters of a text
 */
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

/**
 * A part of a text
 */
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
 * The data of the event `text:select`
 */
export interface TextSelection {
  /**
   * The selected part, or the position of the cursor if both ends are equal
   */
  range: TextRange

  /**
   * The styles that all of the selected letters have. Without a selection, the
   * ones of the next typed letter
   */
  style: SelectedTextStyle
}

/**
 * The style of the selected letters
 */
export interface SelectedTextStyle extends Record<TextStyleName, boolean> {
  /**
   * The color of the letters, if they have the same one
   */
  fill?: string
}

/**
 * A part of a text that is replaced by another text
 *
 * @internal
 */
export interface TextChange extends TextRange {
  text: string
}

/**
 * The selected part of a text field
 *
 * @internal
 */
export interface TextFieldRange extends TextRange {
  /**
   * Whether the user selects towards the start of the text
   */
  isBackward?: boolean
}

/**
 * The attributes that a step of an edit changes, and the selection
 *
 * @internal
 */
export interface TextState {
  attributes: Partial<TextConfig>
  range: TextFieldRange
}

/**
 * What a shortcut or a menu does with a text that is edited
 *
 * @internal
 */
export type TextShortcut = TextStyleName | 'undo' | 'redo'

/**
 * @internal
 */
export interface TextSessionOptions {
  /**
   * The field that the user types in
   */
  field: TextField

  /**
   * The text of the board
   */
  textNode: Konva.Text

  /**
   * Changes the attributes of the text
   */
  setAttributes: (attributes: Partial<TextConfig>) => void

  /**
   * Is called with another selection, or another style of it
   */
  onSelect: (selection: TextSelection) => void
}

/**
 * A step of an edit. Typed letters that follow each other are one step, and
 * deleted ones too
 *
 * @internal
 */
export interface TextStep {
  type: 'typing' | 'deleting' | 'other'
  before: TextState
  after: TextState
}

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
