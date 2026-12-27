import { getTextParts } from '../get-text-parts'

import type { TextPart } from '../../types'

/**
 * Splits a text where its font changes. Letters with the same font belong
 * together, also if they have another color
 *
 * @param text The text
 * @param parts The [[TextPart | parts]] of the text
 */
export function getFontRuns(text: string, parts?: TextPart[]) {
  return getTextParts<TextPart>(text, [
    { start: 0, end: text.length },
    ...(parts ?? [])
  ])
    .filter(
      ({ fontStyle }, index, all) =>
        index === 0 || fontStyle !== all[index - 1].fontStyle
    )
    .map(({ start, fontStyle }, index, runs) => ({
      text: text.slice(start, runs[index + 1]?.start),
      fontStyle
    }))
}
