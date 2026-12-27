import Konva from 'konva'

let context: CanvasRenderingContext2D | null = null

/**
 * Returns the width of a text on the canvas
 *
 * @param text The text
 * @param font The CSS font
 * @param letterSpacing The space that the canvas adds between the letters
 * @param hasKerning Whether the distance of two letters depends on both of them
 */
export function measureText({
  text,
  font,
  letterSpacing = 0,
  hasKerning = true
}: {
  text: string
  font: string
  letterSpacing?: number
  hasKerning?: boolean
}) {
  context ??= Konva.Util.createCanvasElement().getContext('2d')

  if (!context) {
    return 0
  }

  context.font = font
  context.fontKerning = hasKerning ? 'auto' : 'none'
  context.letterSpacing = `${letterSpacing}px`

  return context.measureText(text).width
}
