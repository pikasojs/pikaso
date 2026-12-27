import { createEditor } from '../../../../jest/utils/create-editor'
import { mockTextSize } from '../../../../jest/utils/mock-text-size'

mockTextSize()

describe('Shape -> Text', () => {
  const box = { width: 300, height: 60, maxFontSize: 60 }

  it('should fit a new text into its box', () => {
    const { text } = createText('A very long headline for a small box')

    expect(text.node.fontSize()).toBeLessThan(60)
    expect(text.node.fontSize()).toBeGreaterThanOrEqual(30)
  })

  it('should fit the text again when it changes', () => {
    const { text } = createText('A very long headline for a small box')

    text.update({ text: 'Short' })
    expect(text.node.fontSize()).toBe(60)

    text.update({ width: 100 })
    expect(text.node.fontSize()).toBeLessThan(60)

    text.update({ width: 300, fontSize: 200 })
    expect(text.node.fontSize()).toBe(60)
  })

  it('should fit the text of a label', () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: {},
      text: { text: 'Label', width: 300, maxFontSize: 60 }
    })
    expect(label.textNode.fontSize()).toBe(60)

    label.updateText({ text: 'A longer label' })

    expect(label.textNode.fontSize()).toBeLessThan(60)
    expect(label.textNode.textArr.length).toBe(1)
  })

  it('should change the font size when fitting is turned off', () => {
    const { text } = createText('Text')

    text.update({ fontSize: 20, maxFontSize: undefined })

    expect(text.node.fontSize()).toBe(20)
  })

  it.each([-40, 0, NaN])(
    'should keep the font size if the largest one is %s',
    maxFontSize => {
      const editor = createEditor()
      const text = editor.shapes.text.insert({
        text: 'Text',
        width: 20,
        fontSize: 40,
        maxFontSize
      })

      text.update({ text: 'Other' })

      expect(text.node.fontSize()).toBe(40)
    }
  )

  it('should bring back the font size with one undo', () => {
    const editor = createEditor()
    const text = editor.shapes.text.insert({
      text: 'A text that is not fitted',
      fontSize: 40,
      width: 50
    })
    const { attrs } = text.node
    const before = { ...attrs }

    text.update({ width: 500, height: 100, maxFontSize: 40 })
    const after = { ...attrs }
    text.update({ width: 90, text: 'Other', maxFontSize: 70 })

    editor.undo()
    expect(attrs).toEqual(after)
    editor.undo()
    expect(attrs).toEqual(before)
    editor.redo()
    expect(attrs).toEqual(after)
  })

  it('should keep fitting a copy and a loaded text', async () => {
    const { editor, text } = createText('Text')
    text.duplicate()

    await editor.load(editor.export.toJson())

    editor.board.shapes.forEach(shape => {
      shape.update({ text: 'A very long headline for a small box' })
      expect(shape.node.getAttrs().fontSize).toBeLessThan(60)
    })
    expect(editor.board.shapes.length).toBe(2)
  })

  function createText(value: string) {
    const editor = createEditor()

    return { editor, text: editor.shapes.text.insert({ ...box, text: value }) }
  }
})
