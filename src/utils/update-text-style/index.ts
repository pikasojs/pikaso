import { getStyledParts } from '../get-styled-parts'
import { getTextRange } from '../get-text-range'
import { getTextStyle } from '../get-text-style'

import type { TextConfig, TextPart, TextRange, TextStyle } from '../../types'

const STYLES = ['fontStyle', 'textDecoration', 'fill'] as const

/**
 * Changes the style of a part of a text. A style that all letters have becomes
 * the one of the text itself
 *
 * @param config The attributes of the text
 * @param getStyle Returns the new styles of a part
 * @param range The [[TextRange]], the whole text by default
 * @returns The changed attributes of the text
 */
export function updateTextStyle(
  config: TextConfig,
  getStyle: (style: TextStyle) => TextStyle,
  range?: TextRange
): Partial<TextConfig> {
  const { text = '', fillPriority } = config
  const all = { start: 0, end: text.length }
  const { start, end } = getTextRange(text, range ?? all)

  const parts = [
    ...getStyledParts(config, { start: 0, end: start }),
    ...getStyledParts(config, { start, end }).map(part => ({
      ...part,
      ...getStyle(part)
    })),
    ...getStyledParts(config, { start: end, end: text.length })
  ]

  const style = getTextStyle(config)
  // an empty text has no parts
  const [first] = parts.length > 0 || range ? parts : [getStyle(style)]

  const shared = STYLES.filter(
    name =>
      first?.[name] !== undefined &&
      first[name] !== style[name] &&
      parts.every(part => part[name] === first[name])
  )
  const attributes = Object.fromEntries(
    shared.map(name => [name, first?.[name]])
  )

  return {
    ...attributes,
    ...(shared.includes('fill') &&
      fillPriority &&
      fillPriority !== 'color' && { fillPriority: 'color' }),
    styles: getStyles(parts, { ...style, ...attributes })
  }
}

/**
 * Returns the parts that do not look like the text. Neighbours with the same
 * style become one part
 *
 * @param parts The parts with all of their styles
 * @param textStyle The style of the text
 */
function getStyles(parts: TextPart[], textStyle: TextStyle) {
  const styles = parts
    .map<TextPart>(({ start, end, ...style }) => ({
      start,
      end,
      ...Object.fromEntries(
        STYLES.filter(
          name => style[name] !== undefined && style[name] !== textStyle[name]
        ).map(name => [name, style[name]])
      )
    }))
    .reduce<TextPart[]>((list, part) => {
      const last = list[list.length - 1]

      if (
        last?.end === part.start &&
        STYLES.every(name => last[name] === part[name])
      ) {
        return [...list.slice(0, -1), { ...last, end: part.end }]
      }

      return [...list, part]
    }, [])
    .filter(part => STYLES.some(name => part[name] !== undefined))

  return styles.length > 0 ? styles : undefined
}
