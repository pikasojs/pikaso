import { getTextParts } from '.'

describe('getTextParts', () => {
  it('should sort the parts', () => {
    expect(
      getTextParts('Open house', [
        { start: 5, end: 10, fill: 'red' },
        { start: 0, end: 4, fontStyle: 'bold' }
      ])
    ).toEqual([
      { start: 0, end: 4, fontStyle: 'bold' },
      { start: 5, end: 10, fill: 'red' }
    ])
  })

  it('should combine the styles of parts that overlap', () => {
    expect(
      getTextParts('Open house', [
        { start: 0, end: 7, fontStyle: 'bold', fill: 'red' },
        { start: 5, end: 10, fill: 'blue' }
      ])
    ).toEqual([
      { start: 0, end: 5, fontStyle: 'bold', fill: 'red' },
      { start: 5, end: 7, fontStyle: 'bold', fill: 'blue' },
      { start: 7, end: 10, fill: 'blue' }
    ])
  })

  it('should leave out the parts that are not in the text', () => {
    expect(
      getTextParts('Open', [
        { start: 2, end: 2, fill: 'red' },
        { start: 8, end: 12, fill: 'red' }
      ])
    ).toEqual([])
  })

  it('should not change the given parts', () => {
    const styles = [Object.freeze({ start: 0, end: 99, fill: 'red' })]

    expect(
      getTextParts('Open', Object.freeze(styles) as typeof styles)
    ).toEqual([{ start: 0, end: 4, fill: 'red' }])
  })
})
