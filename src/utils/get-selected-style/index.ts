import { getCursorStyle } from '../get-cursor-style'
import { getStyledParts } from '../get-styled-parts'
import { hasTextStyle } from '../has-text-style'

import type {
  SelectedTextStyle,
  TextConfig,
  TextRange,
  TextStyle,
  TextStyleName
} from '../../types'

/**
 * Returns the styles that all letters of a range have
 *
 * @param config The attributes of the text
 * @param range The [[TextRange]]
 * @param cursorStyle The style of the next letter if nothing is selected, the
 * one of the letter before the cursor by default
 */
export function getSelectedStyle(
  config: TextConfig,
  range: TextRange,
  cursorStyle: TextStyle = getCursorStyle(config, range.start)
): SelectedTextStyle {
  const styles =
    range.start === range.end ? [cursorStyle] : getStyledParts(config, range)
  const has = (name: TextStyleName) =>
    styles.every(style => hasTextStyle(style, name))

  return {
    bold: has('bold'),
    italic: has('italic'),
    underline: has('underline'),
    strikethrough: has('strikethrough'),
    fill: styles.every(({ fill }) => fill === styles[0].fill)
      ? styles[0]?.fill
      : undefined
  }
}
