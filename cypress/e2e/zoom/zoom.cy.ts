/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

describe('Zoom', () => {
  beforeEach(() => {
    cy.reload()
  })

  it('should export the whole board', () => {
    cy.getEditor().then(editor => {
      editor.shapes.rect.insert({
        x: 20,
        y: 20,
        width: 100,
        height: 50,
        fill: 'red'
      })
      const image = editor.export.toImage()

      editor.zoom.to(3)

      expect(editor.export.toImage() === image).equal(true)
      expect(editor.zoom.scale).equal(3)
    })
  })

  it('should place the text input over the label', () => {
    cy.getEditor().then(editor => {
      const label = editor.shapes.label.insert({
        container: { x: 50, y: 60 },
        tag: { fill: 'orange' },
        text: { text: 'Zoomed label', fontSize: 20, padding: 10, fill: '#000' }
      })
      editor.zoom.to(2, { x: 0, y: 0 })
      const rect = label.node.getClientRect()

      label.textNode.fire('dblclick', {}, true)

      cy.get('[contenteditable]').then(([input]) => {
        const box = input.getBoundingClientRect()
        const canvas = editor.board.stage.content.getBoundingClientRect()

        expect(box.left - canvas.left).closeTo(rect.x, 2)
        expect(box.top - canvas.top).closeTo(rect.y, 2)
        expect(input.style.fontSize).equal('40px')
      })
    })
  })
})
