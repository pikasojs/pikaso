/**
 * Returns the weight and the slant of a font style, such as `italic bold`
 *
 * @param fontStyle The font style
 */
export function parseFontStyle(fontStyle = '') {
  const words = fontStyle.split(' ')
  const weight = words.find(word => /^(bold|bolder|lighter|\d+)$/.test(word))

  return {
    weight,
    isBold: weight?.startsWith('bold') || Number(weight) >= 600,
    isItalic: words.some(word => word === 'italic' || word === 'oblique')
  }
}
