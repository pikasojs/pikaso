/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />
import type { Pikaso } from '../../../src/index.all'

describe('Filter -> Padding', () => {
  beforeEach(() => {
    cy.reload()
  })

  it('should draw outside of the shape', () => {
    cy.getEditor().then(async editor => {
      const rect = editor.shapes.rect.insert({
        x: 100,
        y: 100,
        width: 50,
        height: 50,
        fill: 'red'
      })

      rect.addFilter({ customFn: fillBlue, padding: 20 })

      // the padding has to stay the same when the filter is drawn again
      rect.update({ x: 120 })
      rect.update({ x: 100 })
      editor.selection.deselectAll()

      expect(await getColor(editor, 85, 125)).deep.equal([0, 0, 255, 255])
      expect(await getColor(editor, 165, 125)).deep.equal([0, 0, 255, 255])
      expect(await getColor(editor, 75, 125)).deep.equal([0, 0, 0, 0])
      expect(await getColor(editor, 175, 125)).deep.equal([0, 0, 0, 0])
    })
  })
})

function fillBlue({ data }: ImageData) {
  data.forEach((_, index) => {
    data[index] = index % 4 > 1 ? 255 : 0
  })
}

async function getColor(editor: Pikaso, x: number, y: number) {
  const image = new Image()
  image.src = editor.export.toImage({ pixelRatio: 1 })
  await image.decode()

  const context = document.createElement('canvas').getContext('2d')!
  context.drawImage(image, -x, -y)

  return Array.from(context.getImageData(0, 0, 1, 1).data)
}
