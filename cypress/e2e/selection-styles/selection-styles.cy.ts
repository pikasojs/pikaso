/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

import type Konva from 'konva'

import type { Pikaso } from '../../../src/index.all'

describe('Selection styles', () => {
  beforeEach(() => {
    cy.reload()
  })

  it('should keep the size of the handles on the screen', () => {
    cy.getEditor().then(editor => {
      insertRect(editor, 0.5).select()
      expect(getScreenSize(editor)).closeTo(12, 0.1)

      resizeContainer(editor, 0.4)

      cy.wait(50).then(() => {
        expect(getScreenSize(editor)).closeTo(12, 0.1)
      })
    })
  })

  it('should keep the size of the handles after loading a design', () => {
    cy.getEditor().then(editor => {
      insertRect(editor, 0.5)
      resizeContainer(editor, 0.4)

      cy.wrap(editor.load(editor.export.toJson())).then(() => {
        editor.board.rescale()
        editor.selection.selectAll()

        expect(getScreenSize(editor)).closeTo(12, 0.1)
        expect(getHandles(editor)[0].stroke()).equal('#1a73f0')
      })
    })
  })

  it('should not cut off the handles at the edge of the board', () => {
    cy.getEditor().then(editor => {
      insertRect(editor, 1.2).select()
      const { width, height } = editor.board.stage.size()

      getHandles(editor).forEach(handle => {
        const rect = handle.getClientRect({ skipShadow: true })

        expect(rect.x).least(0)
        expect(rect.y).least(0)
        expect(rect.x + rect.width).most(width)
        expect(rect.y + rect.height).most(height)
      })
    })
  })
})

/**
 * Inserts a rectangle in the center of the board
 */
function insertRect(editor: Pikaso, ratio: number) {
  const { width, height } = editor.board.stage.size()

  return editor.shapes.rect.insert({
    x: (width * (1 - ratio)) / 2,
    y: (height * (1 - ratio)) / 2,
    width: width * ratio,
    height: height * ratio,
    fill: 'red'
  })
}

/**
 * Shows the board in another size on the screen
 */
function resizeContainer(editor: Pikaso, ratio: number) {
  const { width, height } = editor.board.stage.size()

  Object.assign(editor.board.container!.style, {
    width: `${width * ratio}px`,
    height: `${height * ratio}px`
  })
  editor.board.rescale()
}

/**
 * Returns the visible handles
 */
function getHandles(editor: Pikaso) {
  return editor.selection.transformer
    .find<Konva.Rect>('._anchor')
    .filter(handle => handle.visible())
}

/**
 * Returns the width of a corner in pixels of the screen
 */
function getScreenSize(editor: Pikaso) {
  const { stage } = editor.board
  const { width } = stage.content.getBoundingClientRect()

  return getHandles(editor)[0].width() * (width / stage.width())
}
