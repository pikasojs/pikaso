import { getLetters } from '../get-letters'
import { getTextParts } from '../get-text-parts'

import type { TextPart, TextPiece } from '../../types'

/**
 * Splits a line into its letters, the way Konva draws a text with a letter
 * spacing or a justified text
 *
 * @param line The text of the line
 * @param parts The [[TextPart | parts]] of the line
 * @param gap The width that is added to each space
 * @param measure Returns the width of a letter with the given font style
 */
export function getLetterPieces({
  line,
  parts,
  gap,
  measure
}: {
  line: string
  parts: TextPart[]
  gap: number
  measure: (letter: string, fontStyle?: string) => number
}): TextPiece[] {
  let x = 0

  return getTextParts<TextPart>(line, [
    { start: 0, end: line.length },
    ...parts
  ]).flatMap(({ start, end, ...style }) =>
    getLetters(line.slice(start, end)).map(text => {
      const width = measure(text, style.fontStyle) + (text === ' ' ? gap : 0)
      x += width

      return { ...style, text, width, x: x - width, isRightToLeft: false }
    })
  )
}
