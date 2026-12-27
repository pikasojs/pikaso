import Konva from 'konva'

import { getTextParts } from '../get-text-parts'

import type { TextConfig } from '../../types'

/**
 * Returns the CSS fonts of a text and its parts with the letters that need them
 *
 * @param config The attributes of the text
 */
export function getTextFonts(config: Partial<TextConfig>) {
  const { fontFamily, fontSize, fontStyle, fontVariant, styles } = config
  const text = config.text ?? ''

  const parts = getTextParts(text, styles)
    .filter(part => part.fontStyle && part.fontStyle !== fontStyle)
    .map(part => ({
      fontStyle: part.fontStyle,
      text: text.slice(part.start, part.end)
    }))

  return [{ fontStyle, text }, ...parts].map(part => ({
    text: part.text,
    font: new Konva.Text({
      fontFamily,
      fontSize,
      fontStyle: part.fontStyle,
      fontVariant
    })._getContextFont()
  }))
}
