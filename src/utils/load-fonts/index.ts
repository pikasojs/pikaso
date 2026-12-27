import Konva from 'konva'

import { isBrowser } from '../detect-environment'

/**
 * Waits for the fonts of the given texts, so the texts have the right size.
 * The fonts of NodeJs have to be registered before
 *
 * @param texts The attributes of the texts
 */
export async function loadFonts(texts: Partial<Konva.TextConfig>[]) {
  if (!isBrowser() || !document.fonts) {
    return
  }

  const fonts = new Map<string, string>()

  texts.forEach(({ text, fontFamily, fontSize, fontStyle, fontVariant }) => {
    const font = new Konva.Text({
      fontFamily,
      fontSize,
      fontStyle,
      fontVariant
    })._getContextFont()

    fonts.set(font, `${fonts.get(font) ?? ''}${text ?? ''}`)
  })

  await Promise.all([...fonts].map(([font, text]) => loadFont(font, text)))
}

/**
 * Waits for the files of a font that have the letters of the text
 *
 * @param font The CSS font
 * @param text The text
 */
async function loadFont(font: string, text: string) {
  try {
    await document.fonts.load(font, text)
  } catch (error) {
    // the canvas ignores an invalid font name
    if (error instanceof DOMException && error.name === 'SyntaxError') {
      return
    }

    throw new Error(`The font could not be loaded: ${font}`)
  }
}
