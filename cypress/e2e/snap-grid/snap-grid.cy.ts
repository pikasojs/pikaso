/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />
import type { Pikaso } from '../../../src/index.all'

// konva listens to the drag events of a page once, so the page is not reloaded
describe('Snap Grid', { testIsolation: false }, () => {
  before(() => {
    cy.reload()
  })

  it('should keep the distance of the selected shapes', () => {
    cy.getEditor().then(editor => {
      insertRect(editor, 300, 20)
      const first = insertRect(editor, 100, 150)
      const second = insertRect(editor, 142, 250)

      editor.snapGrid.enable()
      editor.selection.multi([first, second])
      cy.wait(100)

      cy.get('canvas')
        .trigger('mousedown', { clientX: 120, clientY: 170 })
        .trigger('mousemove', { clientX: 220, clientY: 170 })
        .trigger('mousemove', { clientX: 322, clientY: 170 })
        .trigger('mouseup', { clientX: 322, clientY: 170 })
        .then(() => {
          expect([first.x(), second.x()]).deep.equal([300, 342])

          editor.undo()
          expect([first.x(), second.x()]).deep.equal([100, 142])
        })
    })
  })

  it('should leave the lines out of an exported image', () => {
    cy.getEditor().then(editor => {
      insertRect(editor, 300, 20)
      const rect = insertRect(editor, 100, 150)

      editor.snapGrid.enable()
      cy.wait(100)

      cy.get('canvas')
        .trigger('mousedown', { clientX: 120, clientY: 170 })
        .trigger('mousemove', { clientX: 322, clientY: 170 })
        .then(() => {
          const lines = editor.board.layer.find('Line')
          const image = editor.export.toImage()

          expect(rect.x()).equal(300)
          expect(lines.length).equal(1)

          editor.snapGrid.disable()
          expect(editor.export.toImage() === image).equal(true)
        })

      cy.get('canvas').trigger('mouseup', { force: true })
    })
  })
})

function insertRect(editor: Pikaso, x: number, y: number) {
  return editor.shapes.rect.insert({
    x,
    y,
    width: 40,
    height: 40,
    fill: 'red'
  })
}
