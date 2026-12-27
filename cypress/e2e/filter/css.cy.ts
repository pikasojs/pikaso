/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

describe('Filter -> CSS', () => {
  beforeEach(() => {
    cy.reload()
  })

  it('should draw, undo and load a css filter', () => {
    cy.getEditor().then(async editor => {
      const rect = editor.shapes.rect.insert({
        x: 50,
        y: 50,
        width: 100,
        height: 100,
        fill: 'red'
      })
      const image = editor.export.toImage()

      rect.addFilter({ css: 'blur(10px)' })
      const filteredImage = editor.export.toImage()
      expect(filteredImage === image).equal(false)

      editor.undo()
      expect(editor.export.toImage() === image).equal(true)

      editor.redo()
      await editor.load(JSON.stringify(editor.export.toJson()))
      expect(editor.export.toImage() === filteredImage).equal(true)
    })
  })
})
