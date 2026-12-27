/**
 * Returns the font style with the given weight and slant
 *
 * @param isItalic Whether the letters are italic
 * @param weight The weight of the letters, such as `bold` or `500`
 */
export function getFontStyle({
  isItalic,
  weight
}: {
  isItalic: boolean
  weight?: string
}) {
  return [isItalic ? 'italic' : '', weight].join(' ').trim() || 'normal'
}
