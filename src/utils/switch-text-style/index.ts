import { getFontStyle } from '../get-font-style'
import { hasTextStyle } from '../has-text-style'
import { parseFontStyle } from '../parse-font-style'

import type { TextStyle, TextStyleName } from '../../types'

/**
 * Returns the style of letters with or without the given one. Letters that are
 * not bold any more get the weight of the text
 *
 * @param style The [[TextStyle]] of the letters
 * @param textStyle The [[TextStyle]] of the text itself
 * @param name The [[TextStyleName]]
 * @param isAdded Whether the letters get the style or lose it
 */
export function switchTextStyle({
  style,
  textStyle,
  name,
  isAdded
}: {
  style: TextStyle
  textStyle: TextStyle
  name: TextStyleName
  isAdded: boolean
}): TextStyle {
  const { isItalic, weight } = parseFontStyle(style.fontStyle)
  const has = (other: TextStyleName) =>
    other === name ? isAdded : hasTextStyle(style, other)

  if (name === 'bold') {
    const text = parseFontStyle(textStyle.fontStyle)
    const textWeight = text.isBold ? undefined : text.weight

    return {
      fontStyle: getFontStyle({
        isItalic,
        weight: isAdded ? 'bold' : textWeight
      })
    }
  }

  if (name === 'italic') {
    return { fontStyle: getFontStyle({ isItalic: isAdded, weight }) }
  }

  return {
    textDecoration: [
      has('underline') ? 'underline' : '',
      has('strikethrough') ? 'line-through' : ''
    ]
      .join(' ')
      .trim()
  }
}
