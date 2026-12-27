import type { TextPart } from '../../types'

const STYLES = ['fontStyle', 'textDecoration', 'fill']

/**
 * Checks whether a value is a part of a text with its own style
 *
 * @param value The value
 */
export function isTextPart(value: unknown): value is TextPart {
  return (
    typeof value === 'object' &&
    value !== null &&
    'start' in value &&
    'end' in value &&
    Number.isInteger(value.start) &&
    Number.isInteger(value.end) &&
    Object.entries(value).every(
      ([name, style]) =>
        !STYLES.includes(name) || ['string', 'undefined'].includes(typeof style)
    )
  )
}
