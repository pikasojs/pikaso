import { getTextParts } from '../get-text-parts'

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
  const all = getTextParts<TextPart>(line, [
    { start: 0, end: line.length },
    ...parts
  ])

  return all
    .filter(
      ({ fontStyle }, index) =>
        index === 0 || fontStyle !== all[index - 1].fontStyle
    )
    .reduce(
      (width, { start, fontStyle }, index, runs) =>
        width + measure(line.slice(start, runs[index + 1]?.start), fontStyle),
      0
    )
}
