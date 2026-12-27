import Konva from 'konva'

import { mockTextSize } from '../../../jest/utils/mock-text-size'

import type { TextConfig } from '../../types'

import { getFontSize } from '.'

mockTextSize()

describe('getFontSize', () => {
  const box = { width: 300, height: 100, maxFontSize: 80 }

  it('should return the largest size if there is no box', () => {
    expect(getFontSize({ text: 'Text', maxFontSize: 80 })).toEqual({
      fontSize: 80,
      isFitting: true
    })
  })

  it.each<[string, TextConfig, number]>([
    ['two lines', { ...box, text: 'Open house this Sunday' }, 100 / 2],
    ['one line in a low box', { ...box, height: 50, text: 'Sold' }, 50],
    [
      'the lines of a text that has only a width',
      { width: 300, maxFontSize: 80, text: '$1,250,000\nAustin TX' },
      (300 / '$1,250,000'.length) * 2
    ],
    [
      'the longest word',
      { ...box, height: 400, text: 'An extraordinary home' },
      (300 / 'extraordinary'.length) * 2
    ],
    [
      'a text without spaces',
      { ...box, text: '今週の日曜日にオープンハウス' },
      100 / 2
    ],
    [
      'a word with the given smallest size',
      { ...box, text: 'W'.repeat(40), minFontSize: 5 },
      (300 / 40) * 2
    ]
  ])('should return the largest size that fits %s', (_, config, expected) => {
    const { fontSize, isFitting } = getFontSize(config)

    expect(isFitting).toBe(true)
    expect(fontSize).toBeCloseTo(expected, 0)
    expect(fontSize).toBeLessThanOrEqual(expected)
  })

  it('should not break a word', () => {
    const config = { ...box, height: 400, text: 'An extraordinary home' }

    const { textArr } = new Konva.Text({ ...config, ...getFontSize(config) })

    expect(textArr.map(({ text }) => text)).toEqual([
      'An',
      'extraordinary',
      'home'
    ])
  })

  it.each<[string, TextConfig]>([
    ['has too many lines', { ...box, text: 'Open house '.repeat(30) }],
    ['has a word that is too long', { ...box, text: 'W'.repeat(40) }],
    [
      'has a line that is too long',
      { width: 100, maxFontSize: 80, text: 'Open house this Sunday' }
    ]
  ])('should return the smallest size if the text %s', (_, config) => {
    expect(getFontSize(config)).toEqual({ fontSize: 40, isFitting: false })
  })

  it.each<[string, TextConfig, boolean]>([
    ['wraps', { text: 'Open house this Sunday', width: 200 }, true],
    ['has one line in a lower box', { text: '$950', height: 30 }, true],
    ['is cut', { text: 'Open house', width: 100, height: 40 }, false],
    [
      'is cut without wrapping',
      { text: '$1,250,000', width: 100, wrap: 'none' },
      false
    ],
    ['has a broken word', { text: '$1,250,000', width: 100 }, false],
    ['can be broken', { text: '$1,250,000', width: 100, wrap: 'char' }, true],
    [
      'ends with dots',
      { text: '$1,250,000', width: 100, height: 40, ellipsis: true },
      true
    ]
  ])(
    'should keep the size of a text without a largest size that %s',
    (_, config, isFitting) => {
      expect(getFontSize({ ...config, fontSize: 40 })).toEqual({
        fontSize: 40,
        isFitting
      })
    }
  )
})
