import { LETTERS } from '../get-letters'

import type { TextRange } from '../../types'

/**
 * The units of a text that cannot have two styles: an Arabic word, because its
 * letters are joined, or a letter
 */
const UNITS = new RegExp(
  `(?:(?=[\\p{L}\\p{M}\\u200C\\u200D])[\\p{Script=Arabic}\\p{M}\\u0640\\u200C\\u200D])+|${LETTERS.source}`,
  'gu'
)

/**
 * Matches the texts that can have a unit with more than one character
 */
const LONG_UNITS = /[^\0-\u02FF]/

/**
 * Returns the range inside the text. It is extended if it starts or ends in the
 * middle of an emoji or a joined word
 *
 * @param text The text
 * @param range The [[TextRange]]
 */
export function getTextRange(text: string, range: TextRange): TextRange {
  const start = Math.min(Math.max(range.start, 0), text.length)
  const end = Math.min(Math.max(range.end, start), text.length)

  if (start === end || !LONG_UNITS.test(text)) {
    return { start, end }
  }

  const units = [...text.matchAll(UNITS)]
    .map(({ 0: unit, index }) => ({ start: index, end: index + unit.length }))
    .filter(unit => unit.start < end && unit.end > start)

  return {
    start: Math.min(start, ...units.map(unit => unit.start)),
    end: Math.max(end, ...units.map(unit => unit.end))
  }
}
