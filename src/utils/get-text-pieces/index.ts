import { getTextLevels } from '../get-text-levels'
import { getTextParts } from '../get-text-parts'

import type { TextPart, TextPiece } from '../../types'

/**
 * Splits a line into the pieces that the canvas can draw at once and returns
 * them from left to right. The letters stay where they are without the styles
 *
 * @param line The text of the line
 * @param parts The [[TextPart | parts]] of the line
 * @param isRightToLeft Whether the text is written from right to left
 * @param measure Returns the width of a text with the given font style
 */
export function getTextPieces({
  line,
  parts,
  isRightToLeft,
  measure
}: {
  line: string
  parts: TextPart[]
  isRightToLeft: boolean
  measure: (text: string, fontStyle?: string) => number
}): TextPiece[] {
  let run = { start: 0, width: 0, key: '' }

  const pieces = getTextParts<TextPart & { level?: number }>(line, [
    ...getTextLevels(line, isRightToLeft),
    ...parts
  ]).map(({ start, end, level = 0, ...style }) => {
    const key = `${level} ${style.fontStyle}`

    if (key !== run.key) {
      run = { start, width: 0, key }
    }

    // letters with the same font and direction are measured together, because
    // their distance depends on the next one
    const total = measure(line.slice(run.start, end), style.fontStyle)
    const text = line.slice(start, end)
    const width = total - run.width
    // the first letter can move closer to the letter before it
    const shift =
      level === 1 || !run.width ? 0 : width - measure(text, style.fontStyle)
    run.width = total

    return { ...style, level, text, width, shift }
  })

  let x = 0

  return turnPieces(turnPieces(pieces, 2), 1).map(({ level, ...piece }) => {
    x += piece.width

    return { ...piece, x: x - piece.width, isRightToLeft: level === 1 }
  })
}

/**
 * Turns the order of neighbours that have at least the given level
 *
 * @param pieces The pieces of a line
 * @param level The level
 */
function turnPieces<T extends { level: number }>(pieces: T[], level: number) {
  return pieces
    .reduce<T[][]>((groups, piece) => {
      const last = groups[groups.length - 1]

      if (last && last[0].level >= level && piece.level >= level) {
        last.unshift(piece)
        return groups
      }

      return [...groups, [piece]]
    }, [])
    .flat()
}
