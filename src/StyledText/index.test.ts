import Konva from 'konva'

import { mockTextSize } from '../../jest/utils/mock-text-size'

import type { TextConfig } from '../types'

import { StyledText } from '.'

mockTextSize()

describe('StyledText', () => {
  // a letter is 1 px wide, and a bold letter 2 px
  const getLines = (config: TextConfig) =>
    new StyledText({ fontSize: 2, ...config }).textArr.map(
      ({ text, width }) => [text, width]
    )

  const bold = (start: number, end: number) => ({
    styles: [{ start, end, fontStyle: 'bold' }]
  })

  it.each<[string, TextConfig, [string, number][]]>([
    ['a line', { text: 'aa bb', ...bold(3, 5) }, [['aa bb', 7]]],
    [
      'a paragraph',
      { text: 'aa\nbb', ...bold(3, 5) },
      [
        ['aa', 2],
        ['bb', 4]
      ]
    ],
    [
      'a paragraph of Windows',
      { text: 'aa\r\nbb', ...bold(4, 6) },
      [
        ['aa', 2],
        ['bb', 4]
      ]
    ],
    [
      'a part over two paragraphs',
      { text: 'aa\n\nbb', ...bold(1, 5) },
      [
        ['aa', 3],
        ['', 0],
        ['bb', 3]
      ]
    ],
    [
      'the second of two equal words',
      { text: 'aa aa aa', width: 5, ...bold(3, 5) },
      [
        ['aa', 2],
        ['aa', 4],
        ['aa', 2]
      ]
    ],
    [
      'a line after several spaces',
      { text: 'aaaa   bb', width: 4, ...bold(7, 8) },
      [
        ['aaaa', 4],
        ['bb', 3]
      ]
    ],
    [
      'a paragraph after a cut one',
      { text: 'aaaa aaaa\nbb', width: 5, wrap: 'none', ...bold(10, 12) },
      [
        ['aaaa', 4],
        ['bb', 4]
      ]
    ],
    [
      'a paragraph after one that has no room',
      { text: 'b\na\naa', width: 1, wrap: 'none', ...bold(0, 1) },
      [
        ['a', 1],
        ['a', 1]
      ]
    ],
    [
      'a justified line that starts with spaces',
      { text: '  aa bb', width: 7, align: 'justify', ...bold(2, 4) },
      [
        ['aa', 4],
        ['bb', 2]
      ]
    ],
    [
      'a line after a soft hyphen',
      { text: 'aaa\u00ADbbb', width: 4, ...bold(4, 5) },
      [
        ['aaa-', 4],
        ['bbb', 4]
      ]
    ]
  ])('should measure %s', (_name, config, lines) => {
    expect(getLines(config)).toEqual(lines)
  })

  it('should give the dots the style of the letter before them', () => {
    const config = { text: 'aa bb', width: 5, height: 2, ellipsis: true }

    expect(getLines({ ...config, ...bold(1, 2) })).toEqual([['aa…', 5]])
    expect(getLines({ ...config, ...bold(0, 5) })).toEqual([['a…', 4]])
    expect(
      getLines({ ...config, text: 'a\n\nb', height: 4, ...bold(0, 4) })
    ).toEqual([
      ['a', 2],
      ['…', 2]
    ])
  })

  it('should find the paragraph after a line with dots', () => {
    const config = { text: 'aaaa aaaa\naaaaa\nbb', width: 5, ellipsis: true }

    expect(getLines({ ...config, wrap: 'none', ...bold(16, 18) })).toEqual([
      ['aaaa…', 5],
      ['aaaaa', 5],
      ['bb', 4]
    ])
  })

  it('should add the letter spacing to each letter', () => {
    expect(getLines({ text: 'a😀b', letterSpacing: 3, ...bold(3, 4) })).toEqual(
      [['a😀b', 1 + 2 + 2 + 3 * 3]]
    )
  })

  it('should measure the text again when its styles change', () => {
    const node = new StyledText({ text: 'aa bb', fontSize: 2 })

    node.setAttrs(bold(0, 5))
    expect(node.width()).toBe(10)

    node.setAttrs({ styles: undefined })
    expect(node.width()).toBe(5)
  })

  it('should keep the styles of a shorter text in their place', () => {
    const node = new StyledText({ text: 'aa bb', fontSize: 2, ...bold(1, 5) })
    node.text('aaa')

    expect(node.width()).toBe(5)
  })

  it('should have space for the line below the last letters', () => {
    const height = (textDecoration: string, end: number) =>
      new StyledText({
        text: 'aa\nbb',
        fontSize: 20,
        styles: [{ start: 0, end, textDecoration }]
      }).getSelfRect().height

    const underlined = new Konva.Text({
      text: 'aa\nbb',
      fontSize: 20,
      textDecoration: 'underline'
    }).getSelfRect().height

    expect(underlined).toBeGreaterThan(40)
    expect(height('underline', 4)).toBe(underlined)
    expect(height('underline', 2)).toBe(40)
    expect(height('line-through', 4)).toBe(40)
  })

  it('should let the text draw its letters itself', () => {
    const charRenderFunc = () => {}

    expect(getLines({ text: 'aa', charRenderFunc, ...bold(0, 1) })).toEqual([
      ['aa', 2]
    ])
  })

  it('should be a text of Konva', () => {
    const node = new StyledText({ text: 'aa', x: 5, y: 6 })

    expect(node).toBeInstanceOf(Konva.Text)
    expect(node.getClassName()).toBe('Text')
    expect(node.position()).toEqual({ x: 5, y: 6 })
  })
})
