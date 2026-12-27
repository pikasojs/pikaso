import { StyledText } from '../../StyledText'

import type { TextConfig } from '../../types'

/**
 * The parts of a text that Konva keeps on one line. Chinese and Japanese have
 * no spaces, so a line can end after each of their characters
 */
const WORDS =
  /[\p{Script=Han}\u3000-\u30FF\uFF00-\uFF9F]|[^\p{Script=Han}\u3000-\u30FF\uFF00-\uFF9F\u200B \r\n-]+-*|-+/gu

/**
 * Finds the largest font size that fits the text into its box without breaking
 * a word. A text without `maxFontSize` keeps its size
 *
 * @param config The attributes of the text
 * @returns The font size and whether the whole text is visible with it
 */
export function getFontSize(config: TextConfig) {
  const { width, height, wrap, ellipsis, maxFontSize, minFontSize } = config

  const box = new StyledText({
    ...config,
    fontSize: maxFontSize || config.fontSize,
    ellipsis: false
  })
  const lines = new StyledText({ ...box.getAttrs(), height: undefined })
  const words = new StyledText({
    ...box.getAttrs(),
    ...getWords(config),
    width: undefined,
    height: undefined
  })

  const maxWidth =
    typeof width === 'number' ? width - box.padding() * 2 : Infinity

  const isFitting = (fontSize: number) => {
    const nodes = [box, lines, words]
    nodes.forEach(node => node.fontSize(fontSize))

    return (
      words.getTextWidth() <= maxWidth &&
      box.textArr.length === lines.textArr.length &&
      // Konva always shows the first line, even if it is higher than the box
      (!maxFontSize || lines.height() <= box.height())
    )
  }

  const largest = box.fontSize()
  const smallest = maxFontSize
    ? Math.min(minFontSize ?? maxFontSize / 2, maxFontSize)
    : largest

  if (isFitting(largest)) {
    return { fontSize: largest, isFitting: true }
  }

  if (!isFitting(smallest)) {
    return {
      fontSize: smallest,
      // the text is allowed to end with dots
      isFitting:
        ellipsis === true && (typeof height === 'number' || wrap === 'none')
    }
  }

  let low = smallest
  let high = largest

  // a fixed number of steps ends with any size that a JSON can have
  for (let step = 0; step < 10; step += 1) {
    const fontSize = (low + high) / 2

    if (isFitting(fontSize)) {
      low = fontSize
    } else {
      high = fontSize
    }
  }

  return { fontSize: low, isFitting: true }
}

/**
 * Returns the parts of the text that have to stay on one line, each on its own
 * line
 *
 * @param config The attributes of the text
 */
function getWords({
  text = '',
  height,
  wrap,
  maxFontSize,
  styles = []
}: TextConfig): TextConfig {
  if (wrap === 'none' || (maxFontSize && typeof height !== 'number')) {
    return { text, styles }
  }

  const words = [...text.matchAll(wrap === 'char' ? /./gu : WORDS)].map(
    ({ 0: word, index }) => ({ word, start: index, end: index + word.length })
  )
  let position = 0

  return {
    // a line that ends at a soft hyphen shows a dash
    text: words.map(({ word }) => word.replace(/\u00AD/g, '-')).join('\n'),
    styles: words.flatMap(({ start, end }) => {
      const shift = position - start
      position += end - start + 1

      return styles
        .filter(part => part.start < end && part.end > start)
        .map(part => ({
          ...part,
          start: Math.max(part.start, start) + shift,
          end: Math.min(part.end, end) + shift
        }))
    })
  }
}
