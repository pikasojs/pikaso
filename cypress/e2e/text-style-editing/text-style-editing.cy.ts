/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

import type { Pikaso } from '../../../src/index.all'
import type { TextConfig, TextPart } from '../../../src/types'

const TYPES: ('text' | 'label')[] = ['text', 'label']

const TEXT = 'Open house Sunday'
const HOUSE: TextPart = { start: 5, end: 10, fontStyle: 'bold' }

const selectWord = Array.from({ length: 4 }, () => 'Shift+ArrowRight')

TYPES.forEach(type => {
  describe(`Text style editing -> ${type}`, () => {
    beforeEach(() => {
      cy.reload()
    })

    it('should add and remove a style of the selected letters', () => {
      checkKeys(
        type,
        { text: TEXT },
        [
          [[...selectWord, 'Ctrl+b'], 'Open=bold'],
          [['Ctrl+i'], 'Open=italic bold'],
          [['Ctrl+u'], 'Open=italic bold underline'],
          [['Ctrl+Shift+x'], 'Open=italic bold underline line-through'],
          [['Ctrl+b'], 'Open=italic underline line-through']
        ],
        0
      )
    })

    it('should add a style to all of the selected letters', () => {
      checkKeys(
        type,
        { text: TEXT, styles: [HOUSE] },
        [[[...selectWord, 'Ctrl+b'], 'n house=bold']],
        3
      )
    })

    it('should give the style to the letters that are typed next', () => {
      checkKeys(
        type,
        { text: TEXT },
        [
          [['Ctrl+b', 'e', 'd'], 'ed=bold'],
          [['Ctrl+b', '!'], 'ed=bold']
        ],
        4
      )
    })

    it('should keep the style after a part and after Enter', () => {
      checkKeys(
        type,
        { text: TEXT, styles: [HOUSE] },
        [
          [['s'], 'houses=bold'],
          [['Enter', 'a'], 'houses\na=bold'],
          [['Backspace', 'Backspace', 'Backspace'], 'house=bold']
        ],
        10
      )
    })

    it('should give new letters the style of the first replaced one', () => {
      checkKeys(
        type,
        { text: TEXT, styles: [HOUSE] },
        [[[...selectWord, 'x'], 'housx=bold']],
        9
      )
    })

    it('should undo and redo the steps of the edit', () => {
      checkKeys(
        type,
        { text: TEXT },
        [
          [['Enter', 'a', 'b', ' ', 'c'], ''],
          [['Ctrl+z', 'Ctrl+z', 'Ctrl+z', 'Ctrl+z'], ''],
          [[...selectWord.map(() => 'Shift+ArrowLeft'), 'Ctrl+b'], 'nday=bold'],
          [['Ctrl+z'], ''],
          [['Ctrl+Shift+z'], 'nday=bold'],
          [['Shift+ArrowLeft', 'Ctrl+b'], 'unday=bold']
        ],
        TEXT.length,
        TEXT
      )
    })

    it('should paste plain text in the style at the cursor', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type, { text: TEXT, styles: [HOUSE] })
        startEditing(shape, 10)

        const clipboardData = new DataTransfer()
        clipboardData.setData('text/plain', 's\nand')
        clipboardData.setData('text/html', '<h1>s</h1><i>and</i>')
        getField(shape).dispatchEvent(
          new ClipboardEvent('paste', {
            clipboardData,
            bubbles: true,
            cancelable: true
          })
        )

        cy.pressKeys('y').then(() => {
          expect(shape.textNode.text()).equal('Open houses\nandy Sunday')
          expect(getStyles(shape.textNode.getAttrs())).equal(
            'houses\nandy=bold'
          )
        })
      })
    })

    it('should bring back the text and the styles with Escape', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type, { text: TEXT, styles: [HOUSE] })
        startEditing(shape, 0)

        cy.pressKeys(...selectWord, 'Ctrl+i', 'x', 'Escape').then(() => {
          expect(shape.isEditing).equal(false)
          expect(shape.textNode.text()).equal(TEXT)
          expect(shape.textNode.getAttrs().styles).deep.equal([HOUSE])
        })
      })
    })

    it('should keep the board and its history out of it', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type, { text: TEXT })
        const step = editor.history.getStep()
        startEditing(shape, 0)

        cy.pressKeys('Ctrl+z', 'Ctrl+z', 'Backspace', 'ArrowRight').then(() => {
          expect(editor.history.getStep()).equal(step)
          expect(shape.isEditing).equal(true)
          expect(shape.node.x()).equal(100)
        })
      })
    })

    it('should use a button that keeps the focus', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type, { text: TEXT })
        const button = document.createElement('button')
        button.addEventListener('mousedown', e => e.preventDefault())
        button.addEventListener('click', () => shape.toggleStyle('bold'))
        editor.board.container?.after(button)
        startEditing(shape, 0)

        cy.pressKeys(...selectWord)
        cy.wrap(button)
          .click()
          .then(() => {
            expect(getStyles(shape.textNode.getAttrs())).equal('Open=bold')
            expect(shape.isEditing).equal(true)
            button.remove()
          })
      })
    })

    it('should place the letters of the field over the drawn ones', () => {
      cy.getEditor().then(editor => {
        const styles = [HOUSE, { start: 11, end: 17, fontStyle: 'italic' }]
        const looks: TextConfig[] = [
          {},
          { text: 'Open house\nSunday', width: 260, align: 'center' },
          { text: `${TEXT}\nand Monday`, align: 'right', lineHeight: 1.4 },
          { letterSpacing: 4, padding: 12 },
          // Chromium moves these letters closer on a page than on a canvas
          { text: 'Your Way To A New View', styles: [], width: 900 },
          // Konva draws it from the left
          {
            text: 'שלום עולם',
            styles: [],
            width: 500,
            align: 'justify',
            direction: 'rtl'
          }
        ]

        looks.forEach(look => {
          const shape = insertShape(editor, type, {
            text: TEXT,
            styles,
            ...look
          })
          shape.startEditing()

          const { left, top } =
            editor.board.stage.content.getBoundingClientRect()
          const box = shape.textNode.getClientRect({ skipStroke: true })
          const field = getField(shape)
          const range = field.ownerDocument.createRange()
          range.selectNodeContents(field)
          const letters = range.getBoundingClientRect()
          const padding = shape.textNode.padding()
          const width = Math.max(
            ...shape.textNode.textArr.map(line => line.width)
          )

          expect(letters.width, JSON.stringify(look)).closeTo(width, 1.5)
          expect(letters.left - left).closeTo(
            box.x + padding + getSpace(shape.textNode, width),
            1.5
          )
          expect(field.scrollHeight).equal(field.clientHeight)
          expect(letters.top + letters.height / 2 - top).closeTo(
            box.y + box.height / 2,
            1.5
          )
          shape.delete()
        })
      })
    })
  })
})

type Shape = ReturnType<typeof insertShape>

/**
 * Presses keys and compares the styles after each group of them
 */
function checkKeys(
  type: 'text' | 'label',
  config: TextConfig,
  steps: [string[], string][],
  cursor: number,
  text?: string
) {
  cy.getEditor().then(editor => {
    const shape = insertShape(editor, type, config)
    startEditing(shape, cursor)

    steps.forEach(([keys, expected]) => {
      cy.pressKeys(...keys).then(() => {
        expect(getStyles(shape.textNode.getAttrs())).equal(expected)
        expect(getField(shape).textContent).equal(shape.textNode.text())
      })
    })

    cy.wrap(null).then(() => {
      if (text) {
        expect(shape.textNode.text()).equal(text)
      }
    })
  })
}

function insertShape(
  editor: Pikaso,
  type: 'text' | 'label',
  config: TextConfig
) {
  const text = { fontSize: 40, fontFamily: 'Arial', fill: '#000', ...config }

  return type === 'text'
    ? editor.shapes.text.insert({ x: 100, y: 100, ...text })
    : editor.shapes.label.insert({
        container: { x: 100, y: 100 },
        tag: { fill: 'orange' },
        text
      })
}

/**
 * Starts editing with the cursor at a position of the text
 */
function startEditing(shape: Shape, cursor: number) {
  shape.startEditing()

  let offset = cursor
  const field = getField(shape)
  const child = [...field.children].find(({ textContent }) => {
    const length = textContent?.length ?? 0

    if (offset <= length) {
      return true
    }

    offset -= length
    return false
  })

  field.ownerDocument
    .getSelection()
    ?.collapse(child?.firstChild ?? field, offset)
}

function getField(shape: Shape) {
  const field = shape.node
    .getStage()
    ?.content.querySelector<HTMLElement>('[contenteditable]')

  if (!field) {
    throw new Error('There is no text field')
  }

  return field
}

/**
 * Returns the space that the alignment leaves in front of the longest line
 */
function getSpace(node: Shape['textNode'], width: number) {
  const space = node.width() - node.padding() * 2 - width

  return { center: space / 2, right: space }[node.align()] ?? 0
}

/**
 * Returns the parts and their styles in a short form
 */
function getStyles({ text = '', styles = [] }: TextConfig) {
  return styles
    .map(({ start, end, fontStyle, textDecoration }) =>
      [`${text.slice(start, end)}=${fontStyle ?? ''}`, textDecoration ?? '']
        .join(' ')
        .trim()
    )
    .join(', ')
}
