import Konva from 'konva'

const DARK_COLOR = '#1d2430'
const LIGHT_COLOR = '#fff'

/**
 * Returns a dark or a light color that is visible on the given color
 *
 * @see https://www.w3.org/TR/AERT/#color-contrast
 *
 * @param color The color of the background
 */
export function getContrastColor(color: string) {
  const rgba = Konva.Util.colorToRGBA(color)

  if (!rgba) {
    return DARK_COLOR
  }

  const brightness = (rgba.r * 299 + rgba.g * 587 + rgba.b * 114) / 1000

  return brightness < 128 ? LIGHT_COLOR : DARK_COLOR
}
