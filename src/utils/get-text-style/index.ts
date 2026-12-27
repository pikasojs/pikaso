import { getFontStyle } from '../get-font-style'
import { parseFontStyle } from '../parse-font-style'

import type { TextConfig, TextStyle } from '../../types'

/**
 * Returns the style of the text itself, without the one of its parts
 *
 * @param config The attributes of the text
 */
export function getTextStyle(config: TextConfig): TextStyle {
  const { fontStyle, textDecoration = '', fill, fillPriority } = config
  const isColorVisible = (fillPriority ?? 'color') === 'color'

  return {
    fontStyle: getFontStyle(parseFontStyle(fontStyle)),
    textDecoration,
    fill: typeof fill === 'string' && isColorVisible ? fill : undefined
  }
}
