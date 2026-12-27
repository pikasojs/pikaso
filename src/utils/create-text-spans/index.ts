import Konva from 'konva'

import { getFontRuns } from '../get-font-runs'
import { getTextFont } from '../get-text-font'
import { parseFontStyle } from '../parse-font-style'
import { splitKernedSpaces } from '../split-kerned-spaces'

import type { TextConfig } from '../../types'

/**
 * Creates an element for each part of a text that has its own font, so the
 * letters of a page are at the same places as the ones of the canvas
 *
 * @param textNode The text node
 */
export function createTextSpans(textNode: Konva.Text) {
  const { text = '', styles }: TextConfig = textNode.getAttrs()

  return getFontRuns(text, styles).flatMap(({ text: letters, fontStyle }) =>
    splitKernedSpaces(letters, getTextFont(textNode, fontStyle)).map(piece => {
      const span = document.createElement('span')

      span.textContent = piece
      // another font does not change the height of the line, and the browser
      // does not move the letters of two elements together
      Object.assign(span.style, { all: 'unset', verticalAlign: 'top' })

      if (fontStyle) {
        const { isItalic, weight = 'normal' } = parseFontStyle(fontStyle)

        span.style.fontStyle = isItalic ? 'italic' : 'normal'
        span.style.fontWeight = weight
      }

      return span
    })
  )
}
