import type { TextConfig } from '../../types'

import { updateTextStyle } from '.'

describe('updateTextStyle', () => {
  const text = 'Open house'
  const red = () => ({ fill: 'red' })

  it('should change the style of the whole text without a range', () => {
    expect(updateTextStyle({ text, fill: 'black' }, red)).toEqual({
      fill: 'red',
      styles: undefined
    })
  })

  it('should add a part with the style', () => {
    expect(
      updateTextStyle({ text, fill: 'black' }, red, { start: 5, end: 10 })
    ).toEqual({ styles: [{ start: 5, end: 10, fill: 'red' }] })
  })

  it('should keep the other styles of the parts', () => {
    const styles = [{ start: 0, end: 6, fontStyle: 'bold' }]

    expect(
      updateTextStyle({ text, styles }, red, { start: 4, end: 8 }).styles
    ).toEqual([
      { start: 0, end: 4, fontStyle: 'bold' },
      { start: 4, end: 6, fontStyle: 'bold', fill: 'red' },
      { start: 6, end: 8, fill: 'red' }
    ])
  })

  it('should join neighbours with the same style', () => {
    const styles = [{ start: 0, end: 4, fill: 'red' }]

    expect(
      updateTextStyle({ text, styles }, red, { start: 4, end: 8 }).styles
    ).toEqual([{ start: 0, end: 8, fill: 'red' }])
  })

  it('should remove a part that looks like the text again', () => {
    const config = {
      text,
      fill: 'black',
      styles: [{ start: 0, end: 4, fill: 'red' }]
    }

    expect(
      updateTextStyle(config, () => ({ fill: 'black' }), { start: 0, end: 4 })
    ).toEqual({ styles: undefined })
  })

  it('should give a style of all parts to the text', () => {
    const styles = [{ start: 0, end: 4, fontStyle: 'bold', fill: 'red' }]

    expect(
      updateTextStyle({ text, styles }, red, { start: 4, end: 10 })
    ).toEqual({
      fill: 'red',
      styles: [{ start: 0, end: 4, fontStyle: 'bold' }]
    })
  })

  it('should change the style of an empty text', () => {
    expect(updateTextStyle({ text: '' }, red)).toEqual({
      fill: 'red',
      styles: undefined
    })
  })

  it('should not change a text with an empty range', () => {
    expect(updateTextStyle({ text }, red, { start: 4, end: 4 })).toEqual({
      styles: undefined
    })
  })

  it('should show the color of a text with a gradient', () => {
    const config: TextConfig = { text, fillPriority: 'linear-gradient' }

    expect(updateTextStyle(config, red)).toEqual({
      fill: 'red',
      fillPriority: 'color',
      styles: undefined
    })
  })

  it('should keep a color of a part that is hidden by the gradient', () => {
    const config: TextConfig = {
      text,
      fill: 'red',
      fillPriority: 'linear-gradient'
    }

    expect(updateTextStyle(config, red, { start: 0, end: 4 })).toEqual({
      styles: [{ start: 0, end: 4, fill: 'red' }]
    })
  })
})
