import type { TextPart } from '../../types'

/**
 * Returns the parts of a line. Their positions are the ones in the line
 *
 * @param text The whole text
 * @param parts The [[TextPart | parts]] of the whole text
 * @param line The text of the line
 * @param start The position of the line in the text
 */
export function getLineParts({
  text,
  parts,
  line,
  start
}: {
  text: string
  parts: TextPart[]
  line: string
  start: number
}): TextPart[] {
  const last = line.length - 1
  // dots that are not in the text have the style of the letter before them
  const length =
    last > 0 && line.endsWith('…') && text[start + last] !== '…'
      ? last
      : line.length

  return parts
    .map(part => ({
      ...part,
      start: Math.max(part.start - start, 0),
      end: part.end - start >= length ? line.length : part.end - start
    }))
    .filter(part => part.start < Math.min(part.end, length))
}
