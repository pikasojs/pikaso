import { getTextParts } from '../get-text-parts'
import { getTextRange } from '../get-text-range'
import { getTextStyle } from '../get-text-style'

import type { TextConfig, TextPart, TextRange } from '../../types'

/**
 * Returns the parts of a range with all of their styles, also the ones that
 * come from the text
 *
 * @param config The attributes of the text
 * @param range The [[TextRange]], the whole text by default
 */
export function getStyledParts(
  config: TextConfig,
  range?: TextRange
): TextPart[] {
  const { text = '', styles = [] } = config
  const all = { start: 0, end: text.length }
  const { start, end } = getTextRange(text, range ?? all)

  if (start === end) {
    return []
  }

  return getTextParts(text, [{ ...getTextStyle(config), ...all }, ...styles])
    .filter(part => part.start < end && part.end > start)
    .map(part => ({
      ...part,
      start: Math.max(part.start, start),
      end: Math.min(part.end, end)
    }))
}
