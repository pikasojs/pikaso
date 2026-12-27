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
})
