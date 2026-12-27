import { measureText } from '../measure-text'

import { splitKernedSpaces } from './'

jest.mock('../measure-text')

describe('splitKernedSpaces', () => {
  beforeEach(() => {
    // a page places a space closer to the letter A
    jest.mocked(measureText).mockImplementation(({ text, textRendering }) => {
      const isCloser = textRendering === 'optimizeLegibility'

      return text.length - (isCloser && /A | A/.test(text) ? 0.1 : 0)
    })
  })

  it.each([
    ['To A house', ['To', ' ', 'A', ' ', 'house']],
    ['A  house', ['A', ' ', ' house']],
    [' A', [' ', 'A']],
    ['A ', ['A', ' ']],
    ['the new house', ['the new house']],
    ['', []]
  ])('should cut "%s" into %j', (text, expected) => {
    expect(splitKernedSpaces(text, '40px Arial')).toEqual(expected)
  })
})
