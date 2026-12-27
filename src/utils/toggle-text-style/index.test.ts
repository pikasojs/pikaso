import type { TextConfig, TextStyleName } from '../../types'

import { toggleTextStyle } from '.'

describe('toggleTextStyle', () => {
  const text = 'Open house'
  const range = { start: 0, end: 4 }

  it.each<[TextStyleName, TextConfig]>([
    ['bold', { fontStyle: 'bold' }],
    ['italic', { fontStyle: 'italic' }],
    ['underline', { textDecoration: 'underline' }],
    ['strikethrough', { textDecoration: 'line-through' }]
  ])('should add and remove %s', (name, style) => {
    const attributes = toggleTextStyle({ text }, name, range)

    expect(attributes).toEqual({ styles: [{ ...range, ...style }] })
    expect(toggleTextStyle({ text, ...attributes }, name, range)).toEqual({
      styles: undefined
    })
  })

  it.each<[TextStyleName, TextConfig, TextConfig]>([
    ['bold', { fontStyle: 'italic' }, { fontStyle: 'italic bold' }],
    ['bold', { fontStyle: 'bold italic' }, { fontStyle: 'italic' }],
    ['bold', { fontStyle: '700' }, { fontStyle: 'normal' }],
    ['bold', { fontStyle: '500' }, { fontStyle: 'bold' }],
    ['italic', { fontStyle: 'bold' }, { fontStyle: 'italic bold' }],
    ['italic', { fontStyle: 'italic 500' }, { fontStyle: '500' }],
    [
      'underline',
      { textDecoration: 'line-through' },
      { textDecoration: 'underline line-through' }
    ],
    ['underline', { textDecoration: 'underline' }, { textDecoration: '' }]
  ])('should toggle %s of a text with %o', (name, style, expected) => {
    expect(toggleTextStyle({ text, ...style }, name)).toEqual({
      ...expected,
      styles: undefined
    })
  })

  it('should make everything bold if only a part of it is bold', () => {
    const styles = [{ start: 2, end: 4, fontStyle: 'bold' }]

    expect(
      toggleTextStyle({ text, styles }, 'bold', { start: 0, end: 7 }).styles
    ).toEqual([{ start: 0, end: 7, fontStyle: 'bold' }])
  })

  it('should remove bold from a part of a bold text', () => {
    expect(
      toggleTextStyle({ text, fontStyle: 'bold' }, 'bold', range).styles
    ).toEqual([{ ...range, fontStyle: 'normal' }])
  })

  it('should give a part the weight of the text again', () => {
    const config = {
      text,
      fontStyle: '500',
      styles: [{ ...range, fontStyle: 'bold' }]
    }

    expect(toggleTextStyle(config, 'bold', range).styles).toBeUndefined()
  })

  it('should keep the other styles', () => {
    const styles = [{ ...range, fontStyle: 'bold', fill: 'red' }]

    expect(toggleTextStyle({ text, styles }, 'italic', range).styles).toEqual([
      { ...range, fontStyle: 'italic bold', fill: 'red' }
    ])
  })
})
