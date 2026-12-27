/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

describe('Crop -> Image', { testIsolation: false }, () => {
  before(() => {
    cy.reload()
  })

  it('should crop with the handles of the transformer', () => {
    cy.getEditor().then(async editor => {
      const image = await editor.shapes.image.insert(createPhoto(), {
        x: 100,
        y: 100,
        width: 200,
        height: 100
      })
      const total = editor.history.getList().length

      image.startCropping()
      cy.wait(100)

      // the bottom right handle moves 100 pixels to the left
      cy.draw([301, 201], [201, 201]).then(() => {
        expect(image.width()).closeTo(100, 2)
        expect(image.height()).closeTo(100, 2)
        expect(image.scaleX()).equal(1)
        expect(image.node.cropWidth()).closeTo(200, 4)
        expect(editor.history.getList().length).equal(total + 1)

        editor.undo()
        expect(image.width()).equal(200)
        expect(image.isCropping).equal(true)

        image.stopCropping()
      })
    })
  })
})

function createPhoto() {
  const canvas = document.createElement('canvas')
  canvas.width = 400
  canvas.height = 200

  return canvas.toDataURL()
}
