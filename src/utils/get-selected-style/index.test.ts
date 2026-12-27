import { getSelectedStyle } from '.'

const NONE = {
  bold: false,
  italic: false,
  underline: false,
  strikethrough: false
}

describe('Utils -> getSelectedStyle', () => {
  const config = {
    text: 'Open house',
    fill: 'black',
    styles: [
      { start: 0, end: 2, fontStyle: 'bold' },
      { start: 2, end: 4, fontStyle: 'italic bold', fill: 'red' }
    ]
  }

  it('should return the styles that all of the letters have', () => {
    expect(getSelectedStyle(config, { start: 0, end: 4 })).toEqual({
      ...NONE,
      bold: true,
      fill: undefined
    })
    expect(getSelectedStyle(config, { start: 0, end: 5 })).toEqual({
      ...NONE,
      fill: undefined
    })
  })

  it('should return the style of the letter before the cursor', () => {
    expect(getSelectedStyle(config, { start: 4, end: 4 })).toEqual({
      ...NONE,
      bold: true,
      italic: true,
      fill: 'red'
    })
    expect(getSelectedStyle(config, { start: 5, end: 5 })).toEqual({
      ...NONE,
      fill: 'black'
    })
  })

  it('should return the style of the first letter at the start', () => {
    expect(getSelectedStyle(config, { start: 0, end: 0 }).bold).toBe(true)
  })

  it('should return the style of an empty text', () => {
    expect(
      getSelectedStyle(
        { text: '', fontStyle: 'italic', textDecoration: 'underline' },
        { start: 0, end: 0 }
      )
    ).toEqual({ ...NONE, italic: true, underline: true, fill: undefined })
  })
})
