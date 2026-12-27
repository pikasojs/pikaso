import { getTextRange } from '../get-text-range'

import type { TextPart } from '../../types'

/**
 * Returns the parts of a text in their order and without overlaps. Where given
 * parts overlap, the styles of the later one win
 *
 * @param text The text
 * @param styles The list of the [[TextPart | parts]]
 */
export function getTextParts<T extends TextPart>(
  text: string,
  styles: T[] = []
): T[] {
  const parts = styles
    .map(part => ({ ...part, ...getTextRange(text, part) }))
    .filter(({ start, end }) => start < end)

  const edges = [...new Set(parts.flatMap(({ start, end }) => [start, end]))]
    .sort((first, second) => first - second)
    .map((start, index, list) => ({ start, end: list[index + 1] }))
    .slice(0, -1)

  return edges.flatMap(({ start, end }) => {
    const [first, ...others] = parts.filter(
      part => part.start <= start && part.end >= end
    )

    return first ? [Object.assign({}, first, ...others, { start, end })] : []
  })
}
