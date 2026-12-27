import { getFontRuns } from '../get-font-runs'

import type { TextPart } from '../../types'

/**
 * Returns the width of a line. Letters with the same font are measured together
 *
 * @param line The text of the line
 * @param parts The [[TextPart | parts]] of the line
 * @param measure Returns the width of a text with the given font style
 */
export function getLineWidth({
  line,
  parts,
  measure
}: {
  line: string
  parts: TextPart[]
  measure: (text: string, fontStyle?: string) => number
}) {
  return getFontRuns(line, parts).reduce(
    (width, { text, fontStyle }) => width + measure(text, fontStyle),
    0
  )
}
