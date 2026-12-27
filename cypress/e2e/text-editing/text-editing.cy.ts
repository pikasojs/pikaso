/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

import type { Pikaso } from '../../../src/index.all'

const TYPES: ('text' | 'label')[] = ['text', 'label']

TYPES.forEach(type => {
  describe(`Text editing -> ${type}`, () => {
    beforeEach(() => {
      cy.reload()
    })

    it('should edit the text with a double click', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const width = shape.node.width()

        cy.get('canvas').dblclick(120, 120)
        cy.get('[contenteditable]').should('have.focus').type(' rocks')

        cy.get('canvas')
          .click(500, 400)
          .then(() => {
            expect(shape.textNode.text()).equal('Pikaso rocks')
            expect(shape.node.width()).greaterThan(width)
            expect(editor.selection.list).deep.equal([])
          })
        cy.get('[contenteditable]').should('not.exist')
      })
    })

    it('should edit the text with a double tap', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const touch = { clientX: 120, clientY: 120, identifier: 0 }
        // the shape gets the events once it is drawn
        editor.board.layer.draw()

        cy.get('canvas').then(([canvas]) => {
          const event = { changedTouches: [touch], touches: [touch] }

          ;['touchstart', 'touchend', 'touchstart', 'touchend'].forEach(name =>
            canvas.dispatchEvent(
              Object.assign(
                new Event(name, { bubbles: true, cancelable: true }),
                event
              )
            )
          )

          expect(shape.isEditing).equal(true)
        })
        cy.get('[contenteditable]').should('have.focus')
      })
    })

    it('should stay open when the window loses the focus', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        shape.startEditing()

        cy.get('[contenteditable]')
          .should('have.focus')
          .then(([field]) => {
            field.dispatchEvent(new FocusEvent('blur'))

            expect(shape.isEditing).equal(true)
          })
      })
    })

    it('should not use the shortcuts of the board', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)

        cy.get('canvas').dblclick(120, 120)
        cy.get('[contenteditable]')
          .type('s{backspace}{upArrow}{downArrow}{leftArrow}{rightArrow}{del}')
          .then(() => {
            expect(shape.isEditing).equal(true)
            expect(shape.textNode.text()).equal('Pikaso')
            expect(shape.node.position()).deep.equal({ x: 100, y: 100 })
            expect(editor.board.activeShapes).deep.equal([shape])
          })
      })
    })

    it('should show all of the text field when the text is cut off', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        shape.textNode.setAttrs({ width: 200, height: 60 })
        shape.startEditing()

        cy.get('[contenteditable]')
          .type(' and more text than the box can show')
          .then(([field]) => {
            expect(field.scrollTop).equal(0)
            expect(field.scrollHeight).equal(field.clientHeight)
          })
      })
    })

    it('should close when the stage is destroyed', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        shape.startEditing()

        cy.get('[contenteditable]')
          .type(' rocks')
          .then(() => {
            editor.board.stage.destroy()

            expect(shape.isEditing).equal(false)
          })
      })
    })

    it('should save the text when the board is removed from the page', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const { stage } = editor.board
        shape.startEditing()

        cy.get('[contenteditable]')
          .type(' rocks')
          .then(() => {
            stage.content.remove()

            expect(shape.isEditing).equal(false)
            expect(shape.textNode.text()).equal('Pikaso rocks')
          })
      })
    })

    it('should not cover the shapes around the text', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const { fontSize, height } = shape.textNode.getAttrs()
        shape.startEditing()

        cy.get('[contenteditable]').then(([field]) => {
          const { bottom } = field.getBoundingClientRect()
          const { top } = editor.board.stage.content.getBoundingClientRect()
          const edge = 100 + (height ?? shape.textNode.height())

          expect(bottom - top - edge).lessThan(fontSize / 2)
        })
      })
    })

    it('should bring back the text with Escape', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)

        cy.get('canvas').dblclick(120, 120)
        cy.get('[contenteditable]')
          .type(' rocks{esc}')
          .then(() => {
            expect(shape.textNode.text()).equal('Pikaso')
            expect(editor.selection.list).deep.equal([shape])
          })
      })
    })

    it('should select the shape that is clicked while editing', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const rect = editor.shapes.rect.insert({
          x: 400,
          y: 300,
          width: 100,
          height: 100,
          fill: 'red'
        })

        cy.get('canvas').dblclick(120, 120)
        cy.get('[contenteditable]').type(' rocks')
        cy.get('canvas')
          .click(450, 350)
          .then(() => {
            expect(shape.textNode.text()).equal('Pikaso rocks')
            expect(editor.selection.list).deep.equal([rect])
          })
      })
    })

    it('should not move the shape while the text is selected', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)

        cy.get('canvas').dblclick(120, 120)
        cy.get('[contenteditable]')
          .trigger('mousedown', 'center')
          .trigger('mousemove', 'right')
          .trigger('mouseup', 'right')
          .then(() => {
            expect(shape.node.position()).deep.equal({ x: 100, y: 100 })
            expect(shape.isEditing).equal(true)
          })
      })
    })

    it('should follow the zoom', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        shape.startEditing()

        editor.zoom.to(2)
        editor.board.layer.draw()

        cy.get('[contenteditable]').then(([field]) => {
          const box = field.getBoundingClientRect()
          const rect = shape.textNode.getClientRect()
          const canvas = editor.board.stage.content.getBoundingClientRect()

          // the field has some space around the text
          expect(box.left + box.width / 2 - canvas.left).closeTo(
            rect.x + rect.width / 2,
            1
          )
          expect(box.top + box.height / 2 - canvas.top).closeTo(
            rect.y + rect.height / 2,
            1
          )
        })
      })
    })
  })
})

function insertShape(editor: Pikaso, type: 'text' | 'label') {
  const text = { text: 'Pikaso', fontSize: 40, padding: 10, fill: '#000' }

  return type === 'text'
    ? editor.shapes.text.insert({ x: 100, y: 100, ...text })
    : editor.shapes.label.insert({
        container: { x: 100, y: 100 },
        tag: { fill: 'orange' },
        text
      })
}
