/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />
import type { Pikaso } from '../../../src/index.all'

// konva listens to the drag events of a page once, so the page is not reloaded
describe('History -> Gestures', { testIsolation: false }, () => {
  before(() => {
    cy.reload()
  })

  it('should record dragging as one step', () => {
    cy.getEditor().then(editor => {
      const rect = insertRect(editor, 100, 100)
      const total = editor.history.getList().length

      cy.wait(100)

      cy.draw([130, 130], [230, 180]).then(() => {
        expect(rect.x()).equal(200)
        expect(editor.history.getList().length).equal(total + 1)

        editor.undo()
        expect(rect.node.position()).deep.equal({ x: 100, y: 100 })
      })
    })
  })

  it('should record resizing as one step', () => {
    cy.getEditor().then(editor => {
      const rect = insertRect(editor, 100, 100)
      const total = editor.history.getList().length

      rect.select()
      cy.wait(100)

      cy.draw([191, 171], [231, 201]).then(() => {
        expect(rect.scaleX()).greaterThan(1)
        expect(editor.history.getList().length).equal(total + 1)

        editor.undo()
        expect(rect.scaleX()).equal(1)
      })
    })
  })

  it('should undo after deleting a shape that is being dragged', () => {
    cy.getEditor().then(editor => {
      const rect = insertRect(editor, 100, 100)

      cy.wait(100)

      cy.get('canvas')
        .trigger('mousedown', { clientX: 130, clientY: 130 })
        .trigger('mousemove', { clientX: 230, clientY: 180 })
        .then(() => {
          expect(rect.x()).equal(200)
          editor.selection.delete()
        })

      cy.get('canvas')
        .trigger('mouseup', { force: true })
        .then(() => {
          expect(rect.isDeleted).equal(true)

          editor.undo()
          expect(rect.isActive).equal(true)
          expect(rect.x()).equal(100)
        })
    })
  })

  it('should ignore undo while a shape is being dragged', () => {
    cy.getEditor().then(editor => {
      const rect = insertRect(editor, 100, 100)

      cy.wait(100)

      cy.get('canvas')
        .trigger('mousedown', { clientX: 130, clientY: 130 })
        .trigger('mousemove', { clientX: 230, clientY: 180 })
        .then(() => editor.undo())

      cy.get('canvas')
        .trigger('mouseup', { force: true })
        .then(() => {
          expect(rect.x()).equal(200)

          editor.undo()
          expect(rect.x()).equal(100)
        })
    })
  })
})

function insertRect(editor: Pikaso, x: number, y: number) {
  return editor.shapes.rect.insert({ x, y, width: 90, height: 70, fill: 'red' })
}
