import { getTextRange } from '.'

describe('getTextRange', () => {
  it.each([
    ['a part of the text', 'Open house', [5, 10], [5, 10]],
    ['a range that ends after the text', 'Open', [2, 99], [2, 4]],
    ['a range that starts before the text', 'Open', [-3, 2], [0, 2]],
    ['a range after the text', 'Open', [8, 9], [4, 4]],
    ['a turned range', 'Open', [3, 1], [3, 3]],
    ['a half of an emoji', 'a😀b', [2, 4], [1, 4]],
    ['a part of a family emoji', 'a👨‍👩‍👧b', [3, 5], [1, 9]],
    ['a part of a flag', '🇩🇪🇫🇷', [0, 2], [0, 4]],
    ['a letter without its accent', 'e\u0301a', [0, 1], [0, 2]],
    ['a part of an Arabic word', 'مرحبا بالعالم', [7, 9], [6, 13]],
    ['an Arabic digit', 'سعر ٥٠٪', [4, 5], [4, 5]],
    ['an Arabic sign', 'للبيع؟', [5, 6], [5, 6]],
    ['a part of a Hebrew word', 'שלום עולם', [6, 8], [6, 8]]
  ])(
    'should return the range of %s',
    (_name, text, [start, end], [first, last]) => {
      expect(getTextRange(text, { start, end })).toEqual({
        start: first,
        end: last
      })
    }
  )
})
