import { getStyledParts } from '../get-styled-parts'
import { getTextStyle } from '../get-text-style'
import { hasTextStyle } from '../has-text-style'
import { switchTextStyle } from '../switch-text-style'
import { updateTextStyle } from '../update-text-style'

import type { TextConfig, TextRange, TextStyleName } from '../../types'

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
  const isAdded = !styles.every(style => hasTextStyle(style, name))

  return updateTextStyle(
    config,
    style => switchTextStyle({ style, textStyle, name, isAdded }),
    range
  )
}
