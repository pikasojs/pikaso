import { updateTextStyle } from '../update-text-style'

import type { TextChange, TextConfig, TextStyle } from '../../types'

/**
 * Replaces a part of a text, and its other letters keep their styles. The new
 * letters get the style of the first replaced one, or of the letter before them
 *
 * @param config The attributes of the text
 * @param change The [[TextChange]]
 * @param style The [[TextStyle]] of the new letters, if they have their own
 * @returns The changed attributes of the text
 */
export function replaceText(
  config: TextConfig,
  { start, end, text }: TextChange,
  style?: TextStyle
): Partial<TextConfig> {
  const { text: before = '', styles = [] } = config
  const shift = text.length - (end - start)
  const source = start === end ? Math.max(start - 1, 0) : start

  const updated = {
    ...config,
    text: before.slice(0, start) + text + before.slice(end),
    styles: styles.map(part => {
      const hasSource = part.start <= source && part.end > source
      const newLetters = hasSource ? text.length : 0

      return {
        ...part,
        start:
          part.start < start || hasSource
            ? part.start
            : Math.max(part.start, end) + shift,
        end:
          part.end > end
            ? part.end + shift
            : Math.min(part.end, start) + newLetters
      }
    })
  }

  return {
    text: updated.text,
    ...updateTextStyle(updated, current => style ?? current, {
      start,
      end: start + text.length
    })
  }
}
