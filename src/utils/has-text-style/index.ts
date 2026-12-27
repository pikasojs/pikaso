import { parseFontStyle } from '../parse-font-style'

import type { TextStyle, TextStyleName } from '../../types'

/**
 * Checks whether letters have a style
 *
 * @param style The [[TextStyle]] of the letters
 * @param name The [[TextStyleName]]
 */
export function hasTextStyle(
  { fontStyle, textDecoration = '' }: TextStyle,
  name: TextStyleName
) {
  if (name === 'bold') {
    return parseFontStyle(fontStyle).isBold
  }

  if (name === 'italic') {
    return parseFontStyle(fontStyle).isItalic
  }

  return textDecoration.includes(
    name === 'strikethrough' ? 'line-through' : name
  )
}
