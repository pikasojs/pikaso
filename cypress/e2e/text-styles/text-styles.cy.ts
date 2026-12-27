/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

import Konva from 'konva'

import { StyledText } from '../../../src/StyledText'

import type { TextConfig, TextPart } from '../../../src/types'

const WIDTH = 460
const HEIGHT = 380
const COUNT = 80

const LATIN =
  'Open house Sunday, 2 to 4 pm. The AV Tower To Let WAVE $2,480,000 fi ffl well-known soft\u00ADhyphen a\u200Bb 東京は 日本の首都 https://pikaso.app/a-b long—dash'.split(
    ' '
  )
const HEBREW =
  'שלום עולם, טוב מחיר $2,500 (דירה) יפה! 12 חדרים 50% "בית" [א (ב)] 2-3'.split(
    ' '
  )
const ARABIC =
  'مرحبا بالعالم الجميل، السعر 2500 $90 منزل للبيع؟ ٢٥٠٠ ٥٠٪ (٣)'.split(' ')
const ENGLISH = LATIN.slice(0, 14)

describe('Text styles', () => {
  it('should draw a bold part like a bold text', () => {
    compareTexts(LATIN, text => ({
      expected: { fontStyle: 'bold' },
      styles: [{ start: 0, end: text.length, fontStyle: 'bold' }]
    }))
  })

  const words = {
    'a text': LATIN,
    'a Hebrew text': HEBREW,
    'an Arabic text': ARABIC,
    'a Hebrew and English text': [...HEBREW, ...ENGLISH],
    'an Arabic and English text': [...ARABIC, ...ENGLISH]
  }

  Object.entries(words).forEach(([name, list]) => {
    it(`should not move the letters of ${name}`, () => {
      compareTexts(list, (text, random) => ({
        styles: getRandomParts(text, random)
      }))
    })
  })

  it('should not cover the letters next to a part', () => {
    const config = {
      text: 'WAVE',
      fontSize: 60,
      fill: '#000',
      letterSpacing: -8
    }
    const styles = [
      { start: 1, end: 2, fill: '#000000' },
      { start: 3, end: 4, fill: '#000000' }
    ]
    const looks: TextConfig[] = [
      { stroke: '#f00', strokeWidth: 12, fillAfterStrokeEnabled: true },
      { shadowColor: '#f00', shadowOffsetX: -12 }
    ]

    looks.forEach(look => {
      const node = new StyledText({ ...config, ...look, styles })
      const letters = new Konva.Text(config)

      // each black pixel of the letters stays black
      const pixels = getPixels(node)
      const isCovered = getPixels(letters).some(
        (value, index) => value === 0 && pixels[index] > 90
      )

      expect(isCovered).equal(false)
    })
  })

  it('should draw the style of a part at its letters', () => {
    cy.getEditor().then(editor => {
      const label = editor.shapes.label.insert({
        container: { x: 20, y: 20 },
        tag: { fill: '#fff' },
        text: { text: 'Open house', fontSize: 50, fill: '#000' }
      })
      const width = label.tagNode.width()

      label.updateStyle(
        { fontStyle: 'bold', fill: '#f00', textDecoration: 'underline' },
        { start: 5, end: 10 }
      )

      const { left, right } = getRedArea(label.textNode)
      const open = new Konva.Text({ text: 'Open ', fontSize: 50 }).width()

      expect(label.tagNode.width()).greaterThan(width)
      expect(left).closeTo(open, 6)
      expect(right).closeTo(label.textNode.width(), 6)
    })
  })
})

/**
 * Compares random texts with the ones of Konva
 */
function compareTexts(
  words: string[],
  getStyles: (
    text: string,
    random: (max: number) => number
  ) => { styles: TextPart[]; expected?: TextConfig }
) {
  const random = createRandom()

  for (let index = 0; index < COUNT; index += 1) {
    const text = getRandomText(words, random)
    const config = getRandomConfig(random)
    const { styles, expected } = getStyles(text, random)

    const node = new StyledText({ ...config, text, styles })
    const konva = new Konva.Text({ ...config, text, ...expected })
    const name = JSON.stringify({ ...config, text, styles })

    expect(getLines(node), name).deep.equal(getLines(konva))
    expect(getDifference(node, konva), name).lessThan(0.02)
  }
}

/**
 * Creates random numbers that are the same in each run
 */
function createRandom() {
  let seed = 7

  return (max: number) => {
    seed = (seed * 16807) % 2147483647

    return seed % max
  }
}

function getRandomText(words: string[], random: (max: number) => number) {
  const spaces = [' ', ' ', ' ', '  ', '\n', ' \n ', '\n\n']

  return Array.from(
    { length: 2 + random(9) },
    () => words[random(words.length)] + spaces[random(spaces.length)]
  ).join('')
}

function getRandomConfig(random: (max: number) => number): TextConfig {
  const pick = <T>(list: T[]) => list[random(list.length)]
  const direction = pick(['ltr', 'rtl'])
  const align = pick(['left', 'center', 'right', 'justify'])

  return {
    direction,
    align,
    fontSize: 14 + random(30),
    fontFamily: pick(['Arial', 'Georgia', 'Times New Roman']),
    width: pick([undefined, 90 + random(300)]),
    padding: pick([0, 8]),
    wrap: pick(['word', 'word', 'char', 'none']),
    lineHeight: pick([1, 1.3]),
    fill: '#000',
    ...pick<TextConfig>([
      {},
      { letterSpacing: pick([-1, 2, 5]) },
      { stroke: '#f00', strokeWidth: 1 + random(4) },
      { stroke: '#f00', strokeWidth: 4, fillAfterStrokeEnabled: true },
      { shadowColor: '#00f', shadowBlur: 4, shadowOffsetX: 4 },
      { shadowColor: '#00f', shadowOffsetX: 4, opacity: 0.6 },
      { height: 40 + random(100), ellipsis: true },
      { textDecoration: align === 'justify' ? '' : 'underline line-through' }
    ])
  }
}

/**
 * Cuts the text into parts that all look like the text
 */
function getRandomParts(
  text: string,
  random: (max: number) => number
): TextPart[] {
  const edges = Array.from({ length: 5 }, () => random(text.length))
    .concat(0, text.length)
    .sort((first, second) => first - second)

  return edges.slice(1).map((end, index) => ({
    start: edges[index],
    end,
    fill: index % 2 === 0 ? '#000' : '#000000'
  }))
}

function getLines(node: Konva.Text) {
  return node.textArr.map(({ text, width, lastInParagraph }) => ({
    text,
    width: Math.round(width * 10),
    lastInParagraph
  }))
}

/**
 * Draws the text on a white canvas
 */
function getPixels(node: Konva.Text) {
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d') as CanvasRenderingContext2D

  canvas.width = WIDTH
  canvas.height = HEIGHT
  context.fillStyle = '#fff'
  context.fillRect(0, 0, WIDTH, HEIGHT)
  context.drawImage(
    node.toCanvas({
      x: -20,
      y: -20,
      width: WIDTH,
      height: HEIGHT,
      pixelRatio: 1
    }),
    0,
    0
  )

  return context.getImageData(0, 0, WIDTH, HEIGHT).data
}

/**
 * Returns the part of the drawn pixels that are different. The edge of a letter
 * can move by less than a pixel
 */
function getDifference(node: Konva.Text, konva: Konva.Text) {
  const first = getPixels(node)
  const second = getPixels(konva)
  const neighbours = [0, 4, -4, WIDTH * 4, -WIDTH * 4]
  let drawn = 0
  let different = 0

  const isMissing = (value: number, pixels: Uint8ClampedArray, index: number) =>
    neighbours.every(offset => Math.abs(pixels[index + offset] - value) > 100)

  // a loop, because a picture has 700,000 values
  for (let index = 0; index < first.length; index += 1) {
    if (first[index] < 155 || second[index] < 155) {
      drawn += 1

      if (
        isMissing(first[index], second, index) ||
        isMissing(second[index], first, index)
      ) {
        different += 1
      }
    }
  }

  return drawn > 0 ? different / drawn : 0
}

function getRedArea(node: Konva.Text) {
  const pixels = getPixels(node.clone({ x: 0, y: 0 }))
  const columns = Array.from({ length: WIDTH }, (_value, x) => x).filter(x =>
    Array.from({ length: HEIGHT }, (_value, y) => (y * WIDTH + x) * 4).some(
      index => pixels[index] > 200 && pixels[index + 1] < 80
    )
  )

  return { left: columns[0] - 20, right: columns[columns.length - 1] - 19 }
}
