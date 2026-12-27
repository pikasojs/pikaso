import { getStyledParts } from '../get-styled-parts'
import { getTextStyle } from '../get-text-style'

import type { TextConfig, TextStyle } from '../../types'

/**
 * Returns the style that a letter gets if it is typed at the cursor, which is
 * the one of the letter before it
 *
 * @param config The attributes of the text
 * @param position The position of the cursor
 */
export function getCursorStyle(
  config: TextConfig,
  position: number
): TextStyle {
  const start = Math.max(position - 1, 0)
  const [part] = getStyledParts(config, { start, end: start + 1 })
  const { fontStyle, textDecoration, fill } = part ?? getTextStyle(config)

  return { fontStyle, textDecoration, fill }
}
