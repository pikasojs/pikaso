/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />
import type { Pikaso } from '../../../src/index.all'

describe('Grouping -> Clip', () => {
  beforeEach(() => {
    cy.reload()
  })

  it('should clip the shapes of a group', () => {
    cy.getEditor().then(async editor => {
      const rect = editor.shapes.rect.insert({
        width: 300,
        height: 300,
        fill: 'red'
      })

      editor.board.groups
        .attach([rect], 'frame')
        .container.update({ clip: { x: 50, y: 50, width: 100, height: 80 } })

      expect(await getColor(editor, 60, 60)).deep.equal([255, 0, 0, 255])
      expect(await getColor(editor, 40, 60)).deep.equal([0, 0, 0, 0])
      expect(await getColor(editor, 60, 140)).deep.equal([0, 0, 0, 0])
    })
  })
})

async function getColor(editor: Pikaso, x: number, y: number) {
  const image = new Image()
  image.src = editor.export.toImage({ pixelRatio: 1 })
  await image.decode()

  const context = document.createElement('canvas').getContext('2d')!
  context.drawImage(image, -x, -y)

  return Array.from(context.getImageData(0, 0, 1, 1).data)
}
