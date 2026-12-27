import type { TextConfig } from '../../types'

import { replaceText } from '.'

const BOLD = 'bold'

describe('Utils -> replaceText', () => {
  it.each<[string, [number, number, string], string, [number, number][]]>([
    ['before the part', [0, 0, 'An '], 'An Open house', [[8, 13]]],
    [
      'before the last letter in front of it',
      [4, 4, '!'],
      'Open! house',
      [[6, 11]]
    ],
    ['right before the part', [5, 5, 'a '], 'Open a house', [[7, 12]]],
    ['inside the part', [7, 7, 'xx'], 'Open hoxxuse', [[5, 12]]],
    ['right after the part', [10, 10, 's'], 'Open houses', [[5, 11]]],
    ['a line break after the part', [10, 10, '\n'], 'Open house\n', [[5, 11]]],
    ['over the end of the part', [8, 10, 'xyz'], 'Open houxyz', [[5, 11]]],
    ['over letters before and in the part', [3, 7, 'x'], 'Opexuse', [[4, 7]]],
    ['nothing over the part', [4, 10, ''], 'Open', []],
    ['nothing over letters before the part', [0, 5, ''], 'house', [[0, 5]]]
  ])('should write %s', (_, [start, end, text], expected, parts) => {
    const config = {
      text: 'Open house',
      styles: [{ start: 5, end: 10, fontStyle: BOLD }]
    }

    const changed = { ...config, ...replaceText(config, { start, end, text }) }

    expect(changed.text).toBe(expected)
    expect(getBoldParts(changed)).toEqual(parts)
  })

  it('should give the first letter the style of the one after it', () => {
    const config = {
      text: 'Open house',
      styles: [{ start: 0, end: 4, fontStyle: BOLD }]
    }

    expect(replaceText(config, { start: 0, end: 0, text: 'x' })).toEqual({
      text: 'xOpen house',
      styles: [{ start: 0, end: 5, fontStyle: BOLD }]
    })
  })

  it('should give the new letters the style of the first replaced one', () => {
    const config = {
      text: 'Open house',
      styles: [{ start: 0, end: 4, fontStyle: BOLD }]
    }

    expect(replaceText(config, { start: 3, end: 7, text: 'xx' })).toEqual({
      text: 'Opexxuse',
      styles: [{ start: 0, end: 5, fontStyle: BOLD }]
    })
  })

  it('should give the new letters the given style', () => {
    const config = { text: 'Open house' }
    const change = { start: 4, end: 4, text: 'x' }

    expect(replaceText(config, change, { fill: 'red' })).toEqual({
      text: 'Openx house',
      styles: [{ start: 4, end: 5, fill: 'red' }]
    })
  })

  it('should keep a text without parts as it is', () => {
    const config = { text: 'Open', fontStyle: 'italic', fill: 'red' }

    expect(replaceText(config, { start: 4, end: 4, text: 's' })).toEqual({
      text: 'Opens',
      styles: undefined
    })
  })

  it('should not split an emoji', () => {
    const config = {
      text: 'a😀',
      styles: [{ start: 1, end: 3, fill: 'red' }]
    }

    expect(replaceText(config, { start: 2, end: 3, text: '\uDE03' })).toEqual({
      text: 'a😃',
      styles: [{ start: 1, end: 3, fill: 'red' }]
    })
  })
})

/**
 * Returns the bold parts of a text, also if all of it is bold
 */
function getBoldParts({ text = '', fontStyle, styles }: TextConfig) {
  return fontStyle === BOLD
    ? [[0, text.length]]
    : (styles ?? []).map(({ start, end }) => [start, end])
}
