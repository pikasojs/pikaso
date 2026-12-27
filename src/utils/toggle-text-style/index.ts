import { getFontStyle } from '../get-font-style'
import { getStyledParts } from '../get-styled-parts'
import { getTextStyle } from '../get-text-style'
import { parseFontStyle } from '../parse-font-style'
import { updateTextStyle } from '../update-text-style'

import type {
  TextConfig,
  TextRange,
  TextStyle,
  TextStyleName
} from '../../types'

const LINES: { name: TextStyleName; line: string }[] = [
  { name: 'underline', line: 'underline' },
  { name: 'strikethrough', line: 'line-through' }
]

/**
 * Adds a style to a part of a text, or removes it if the whole part has it
 *
 * @param config The attributes of the text
 * @param name The [[TextStyleName]]
 * @param range The [[TextRange]], the whole text by default
 * @returns The changed attributes of the text
 */
export function toggleTextStyle(
  config: TextConfig,
  name: TextStyleName,
  range?: TextRange
): Partial<TextConfig> {
  const textStyle = getTextStyle(config)
  const parts = getStyledParts(config, range)
  // an empty text has no parts
  const styles = parts.length > 0 ? parts : [textStyle]
  const isAdded = !styles.every(style => hasStyle(style, name))

  return updateTextStyle(
    config,
    style => {
      if (name === 'bold') {
        return toggleBold(style, textStyle, isAdded)
      }

      if (name === 'italic') {
        const { weight } = parseFontStyle(style.fontStyle)

        return { fontStyle: getFontStyle({ isItalic: isAdded, weight }) }
      }

      return {
        textDecoration: LINES.filter(decoration =>
          decoration.name === name ? isAdded : hasStyle(style, decoration.name)
        )
          .map(({ line }) => line)
          .join(' ')
      }
    },
    range
  )
}

/**
 * Checks whether the letters have a style
 *
 * @param style The [[TextStyle]] of the letters
 * @param name The [[TextStyleName]]
 */
function hasStyle(
  { fontStyle, textDecoration = '' }: TextStyle,
  name: TextStyleName
) {
  if (name === 'bold') {
    return parseFontStyle(fontStyle).isBold
  }

  if (name === 'italic') {
    return parseFontStyle(fontStyle).isItalic
  }

  return LINES.some(
    decoration =>
      decoration.name === name && textDecoration.includes(decoration.line)
  )
}

/**
 * Returns the font style with or without bold. Letters that are not bold any
 * more get the weight of the text
 *
 * @param style The [[TextStyle]] of the letters
 * @param textStyle The [[TextStyle]] of the text
 * @param isBold Whether the letters become bold
 */
function toggleBold(style: TextStyle, textStyle: TextStyle, isBold: boolean) {
  const { isItalic } = parseFontStyle(style.fontStyle)
  const text = parseFontStyle(textStyle.fontStyle)
  const weight = text.isBold ? undefined : text.weight

  return {
    fontStyle: getFontStyle({ isItalic, weight: isBold ? 'bold' : weight })
  }
}
