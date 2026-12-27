import Konva from 'konva'

import './commands'

// konva redraws living stages while a page unloads and never gets that frame,
// which blocks every later draw in the same window
afterEach(() => {
  cy.window().then(
    page =>
      new Cypress.Promise(resolve => {
        ;[...Konva.stages].forEach(stage => stage.destroy())
        page.requestAnimationFrame(() => resolve())
      })
  )
})
