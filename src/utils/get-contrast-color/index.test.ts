import { getContrastColor } from '.'

describe('Utils -> getContrastColor', () => {
  it('should return a dark color on a light background', () => {
    expect(getContrastColor('#fff')).toBe('#1d2430')
  })

  it('should return a light color on a dark background', () => {
    expect(getContrastColor('#1a73f0')).toBe('#fff')
  })

  it('should return a dark color if the background is not a color', () => {
    expect(getContrastColor('nonsense')).toBe('#1d2430')
  })
})
