/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />

import type { Pikaso } from '../../../src/index.all'

const TYPES: ('text' | 'label')[] = ['text', 'label']

TYPES.forEach(type => {
  describe(`Text resizing -> ${type}`, () => {
    beforeEach(() => {
      cy.reload()
    })

    it('should wrap the text with the handle of a side', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const { fontSize, width } = getSize(shape)

        dragHandle(editor, 'middle-right', { x: -100, y: 0 }).then(() => {
          expect(getSize(shape).width).closeTo(width - 100, 1)
          expect(getSize(shape).fontSize).equal(fontSize)
          expect(shape.textNode.textArr.length).equal(2)
          expect(shape.node.scale()).deep.equal({ x: 1, y: 1 })
        })
      })
    })

    it('should change the font size with the handle of a corner', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const { fontSize, width, height } = getSize(shape)

        dragHandle(editor, 'bottom-right', { x: width, y: height }).then(() => {
          expect(getSize(shape).fontSize).closeTo(fontSize * 2, 1)
          expect(getSize(shape).width).closeTo(width * 2, 4)
          expect(shape.textNode.textArr.length).equal(1)
          expect(shape.node.scale()).deep.equal({ x: 1, y: 1 })
        })
      })
    })

    it('should not pass the opposite side', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const { x, width } = shape.node.getClientRect()

        dragHandle(editor, 'middle-left', { x: width + 100, y: 0 }).then(() => {
          const rect = shape.node.getClientRect()

          expect(rect.x + rect.width).closeTo(x + width, 0.5)
          expect(getSize(shape).width).closeTo(40 + 20, 0.5)
          expect(shape.node.scale()).deep.equal({ x: 1, y: 1 })
        })
      })
    })

    it('should show a text with a filter while it is resized', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        shape.addFilter({ name: 'Invert' })

        const images = [editor.export.toImage()]
        editor.on('selection:transform', () => {
          images.push(editor.export.toImage())
        })

        dragHandle(editor, 'bottom-right', { x: 80, y: 20 }).then(() => {
          expect(new Set(images).size).equal(images.length)
          expect(images.length).greaterThan(1)
        })
      })
    })

    it('should look the same after undo', () => {
      cy.getEditor().then(editor => {
        const shape = insertShape(editor, type)
        const image = editor.export.toImage()

        dragHandle(editor, 'bottom-right', { x: 80, y: 20 }).then(() => {
          expect(editor.export.toImage() === image).equal(false)

          editor.undo()

          expect(editor.export.toImage() === image).equal(true)
          expect(shape.textNode.getAttrs().width).equal(undefined)
        })
      })
    })
  })
})

type TextShape = ReturnType<typeof insertShape>

function insertShape(editor: Pikaso, type: 'text' | 'label') {
  const text = { text: 'Pikaso rocks', fontSize: 40, padding: 10, fill: '#000' }

  const shape =
    type === 'text'
      ? editor.shapes.text.insert({ x: 100, y: 100, ...text })
      : editor.shapes.label.insert({
          container: { x: 100, y: 100 },
          tag: { fill: 'orange' },
          text
        })

  shape.select()
  editor.board.layer.draw()

  return shape
}

function getSize({ textNode }: TextShape) {
  return {
    fontSize: textNode.fontSize(),
    width: textNode.width(),
    height: textNode.height()
  }
}

function dragHandle(
  editor: Pikaso,
  name: string,
  distance: { x: number; y: number }
) {
  const { x, y } = editor.selection.transformer
    .findOne(`.${name}`)!
    .getAbsolutePosition()

  cy.mouseTrigger('mousedown', [x, y])

  ;[0.5, 1].forEach(step =>
    cy.mouseTrigger('mousemove', [x + distance.x * step, y + distance.y * step])
  )

  return cy.mouseTrigger('mouseup', [x + distance.x, y + distance.y])
}
