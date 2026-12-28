/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />
import type { Pikaso } from '../../../src/index.all'

// konva listens to the drag events of a page once, so the page is not reloaded
describe('Opening a group', { testIsolation: false }, () => {
  before(() => {
    cy.reload()
  })

  it('should move one shape after a double click and the group after closing', () => {
    cy.getEditor().then(editor => {
      const photo = insertRect(editor, 100, 'red')
      const badge = insertRect(editor, 200, 'green')
      const { container } = editor.board.groups.attach([photo, badge], 'card')
      const getPositions = () => [photo.x(), badge.x(), container.x()]

      cy.wait(100)
      drag(120, 150).then(() => {
        expect(getPositions()).deep.equal([100, 200, 30])
      })

      click(150)
      click(150).then(() => {
        expect(editor.selection.list).deep.equal([photo])
      })

      // the clicks are not part of the next double click
      cy.wait(500)
      drag(150, 170).then(() => {
        expect(getPositions()).deep.equal([120, 200, 30])
      })

      cy.wait(500)
      drag(250, 270).then(() => {
        expect(editor.selection.list).deep.equal([badge])
        expect(getPositions()).deep.equal([120, 220, 30])

        editor.undo()
        expect(getPositions()).deep.equal([120, 200, 30])
      })

      cy.wait(500)
      click(500).then(() => {
        expect(editor.selection.list).deep.equal([])
      })

      cy.wait(500)
      drag(250, 270).then(() => {
        expect(getPositions()).deep.equal([120, 200, 50])
      })
    })
  })
})

function insertRect(editor: Pikaso, x: number, fill: string) {
  return editor.shapes.rect.insert({ x, y: 100, width: 40, height: 40, fill })
}

/**
 * Presses the mouse on the canvas and releases it
 */
function click(x: number) {
  return cy
    .get('canvas')
    .trigger('mousedown', { clientX: x, clientY: 120 })
    .trigger('mouseup', { clientX: x, clientY: 120 })
}

/**
 * Drags the mouse horizontally over the canvas
 */
function drag(from: number, to: number) {
  return cy
    .get('canvas')
    .trigger('mousedown', { clientX: from, clientY: 120 })
    .trigger('mousemove', { clientX: from + 5, clientY: 120 })
    .trigger('mousemove', { clientX: to, clientY: 120 })
    .trigger('mouseup', { clientX: to, clientY: 120 })
}
