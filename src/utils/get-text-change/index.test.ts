import { getTextChange } from '.'

describe('Utils -> getTextChange', () => {
  it.each<[string, string, string, number, [number, number, string]]>([
    ['a typed letter', 'ac', 'abc', 2, [1, 1, 'b']],
    ['a letter between equal ones', 'aa', 'aaa', 2, [1, 1, 'a']],
    ['a letter before an equal one', 'aa', 'aaa', 1, [0, 0, 'a']],
    ['a letter after an equal one', 'aa', 'aaa', 3, [2, 2, 'a']],
    ['a deleted letter', 'abc', 'ac', 1, [1, 2, '']],
    ['a deleted letter between equal ones', 'aaa', 'aa', 1, [1, 2, '']],
    ['a typed letter over a selection', 'abcd', 'axd', 2, [1, 3, 'x']],
    ['a selection that ends like the letter', 'abc', 'c', 1, [0, 3, 'c']],
    [
      'a replaced word before the cursor',
      'teh cat',
      'the cat',
      0,
      [1, 3, 'he']
    ],
    ['an emptied text', 'abc', '', 0, [0, 3, '']],
    ['the first letter', '', 'a', 1, [0, 0, 'a']],
    ['no change', 'abc', 'abc', 2, [2, 2, '']]
  ])('should find %s', (_, before, after, cursor, expected) => {
    const [start, end, text] = expected

    expect(getTextChange({ before, after, cursor })).toEqual({
      start,
      end,
      text
    })
  })
})
