import type { TextPart } from '../../types'

/**
 * Checks whether a value is a part of a text with its own style
 *
 * @param value The value
 */
export function isTextPart(value: unknown): value is TextPart {
  if (typeof value !== 'object' || value === null) {
    return false
  }

  const { start, end, fontStyle, textDecoration, fill } = value as TextPart

  return (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    [fontStyle, textDecoration, fill].every(
      style => style === undefined || typeof style === 'string'
    )
  )
}
