/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

import type { Pikaso } from '../../../src/index.all'

const TEXT = 'AAAAAA'
const FONT_SIZE = 40
const FONT_URL = 'https://fonts.test'

const TYPES: ('text' | 'label')[] = ['text', 'label']

TYPES.forEach(type => {
  describe(`Late fonts -> ${type}`, () => {
    let documents: Document[]
    let count = 0
    let styles: HTMLStyleElement[]

    beforeEach(() => {
      cy.reload()
      // the board has its own document, and Pikaso runs in the one of the test.
      // Pikaso waits only for its own fonts, so they have to arrive last
      interceptFont('board', 100)
      interceptFont('test', 300)
      cy.document().then(board => {
        count += 1
        documents = [board, document]
        styles = [
          addFont(board, `board-${type}-${count}`),
          addFont(document, `test-${type}-${count}`)
        ]
      })
    })

    afterEach(() => {
      styles.forEach(style => style.remove())
    })

    it('should draw the text again when its font arrives', () => {
      cy.getEditor().then(async editor => {
        const shape = insertShape(editor, type)
        const image = getScreen(editor)

        await waitForFont(documents)

        // each letter is half as wide as the font size, and Linux rounds it
        expect(shape.textNode.width()).closeTo(
          (TEXT.length * FONT_SIZE) / 2,
          0.01
        )
        expect(getScreen(editor) === image).equal(false)
        expect(getScreen(editor) === getExpectedScreen(editor)).equal(true)
      })
    })

    it('should update the filter of the text and its group', () => {
      cy.getEditor().then(async editor => {
        const shape = insertShape(editor, type)
        const { container } = editor.board.groups.attach([shape], 'card')
        container.addFilter({ name: 'Invert' })

        await waitForFont(documents)
        const image = getScreen(editor)

        container.node.clearCache()
        container.node.cache()

        expect(image === getExpectedScreen(editor)).equal(true)
      })
    })
  })
})

function insertShape(editor: Pikaso, type: 'text' | 'label') {
  const text = {
    text: TEXT,
    fontSize: FONT_SIZE,
    fontFamily: 'Late',
    fill: '#c00'
  }

  const shape =
    type === 'text'
      ? editor.shapes.text.insert({ x: 50, y: 50, ...text })
      : editor.shapes.label.insert({
          container: { x: 50, y: 50 },
          tag: { fill: 'orange' },
          text
        })

  editor.board.layer.draw()

  return shape
}

/**
 * Answers the requests of a document with the font
 */
function interceptFont(name: string, delay: number) {
  cy.intercept(`${FONT_URL}/${name}-*`, {
    fixture: 'box.ttf,null',
    headers: { 'access-control-allow-origin': '*' },
    delay
  })
}

/**
 * Adds a font that arrives late. The browser remembers the fonts by their URL
 */
function addFont(document: Document, name: string) {
  const style = document.createElement('style')
  style.textContent = `@font-face { font-family: Late; src: url(${FONT_URL}/${name}.ttf) }`
  document.head.append(style)

  return style
}

/**
 * Waits for the font and for the next frame, which draws the board
 */
async function waitForFont(documents: Document[]) {
  await Promise.all(
    documents.map(({ fonts }) => {
      expect(fonts.check('40px Late', TEXT)).equal(false)

      return fonts.load('40px Late', TEXT)
    })
  )
  await new Promise(resolve => setTimeout(resolve, 100))
}

/**
 * Returns the picture that is on the screen, without drawing it again
 */
function getScreen(editor: Pikaso) {
  return editor.board.layer.getCanvas()._canvas.toDataURL()
}

function getExpectedScreen(editor: Pikaso) {
  editor.board.layer.draw()

  return getScreen(editor)
}
