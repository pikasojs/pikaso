import Konva from 'konva'

let context: CanvasRenderingContext2D | null = null

/**
 * Returns the width of a text on the canvas
 *
 * @param text The text
 * @param font The CSS font
 * @param letterSpacing The space that the canvas adds between the letters
 * @param hasKerning Whether the distance of two letters depends on both of them
 * @param textRendering How exactly the letters are placed
 */
export function measureText({
  text,
  font,
  letterSpacing = 0,
  hasKerning = true,
  textRendering = 'auto'
}: {
  text: string
  font: string
  letterSpacing?: number
  hasKerning?: boolean
  textRendering?: CanvasTextRendering
}) {
  context ??= Konva.Util.createCanvasElement().getContext('2d')

  if (!context) {
    return 0
  }

  context.font = font
  context.fontKerning = hasKerning ? 'auto' : 'none'
  context.textRendering = textRendering
  context.letterSpacing = `${letterSpacing}px`

  return context.measureText(text).width
}
