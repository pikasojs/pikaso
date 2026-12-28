/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

import { Pikaso } from '../../../src/index.all'

describe('Rescale', () => {
  beforeEach(() => {
    cy.reload()
  })

  it('should keep the board in its container after loading a design', () => {
    createLargeEditor().then(editor => {
      editor.rescale()

      cy.wrap(editor.load(editor.export.toJson())).then(() => {
        expect(getScale(editor)).closeTo(0.5, 0.01)
      })
    })
  })

  it('should keep the board in its container after a reset', () => {
    createLargeEditor().then(editor => {
      editor.rescale()
      editor.reset()

      expect(getScale(editor)).closeTo(0.5, 0.01)
    })
  })

  it('should not scale a new board that was never rescaled', () => {
    createLargeEditor().then(editor => {
      editor.reset()

      expect(getScale(editor)).equal(1)
    })
  })
})

/**
 * Creates an editor that is twice as large as its container
 */
function createLargeEditor() {
  return cy.document().then(({ body }) => {
    const container = body.ownerDocument.createElement('div')

    Object.assign(container.style, { width: '300px', height: '200px' })
    body.append(container)

    return new Pikaso({ container, width: 600, height: 400 })
  })
}

/**
 * Returns how large the board is shown, compared to its real size
 */
function getScale(editor: Pikaso) {
  const { stage } = editor.board

  return stage.content.getBoundingClientRect().width / stage.width()
}
