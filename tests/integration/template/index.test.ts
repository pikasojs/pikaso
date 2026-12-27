import Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import { mockTextSize } from '../../../jest/utils/mock-text-size'

import type { TemplateValues } from '../../../src/types'

mockTextSize()

describe('Template', () => {
  it('should find a shape by its id', async () => {
    const editor = createEditor()
    editor.shapes.circle.insert({ id: 'deleted', radius: 50 }).delete()
    const circle = editor.shapes.circle.insert({ id: 'circle', radius: 50 })
    const { image } = editor.board.background
    image.update({ id: 'background' })

    expect(editor.board.find('circle')).toBe(circle)
    expect(editor.board.find('background')).toBe(image)
    expect(editor.board.find('deleted')).toBeUndefined()
    expect(editor.board.find('other')).toBeUndefined()
  })

  it('should fill the texts, the labels and the images', async () => {
    const { editor, headline, badge, photo } = await createTemplate()

    await editor.fillTemplate({
      headline: 'Just sold',
      badge: '$950',
      photo: '300x600'
    })

    expect(headline.node.text()).toBe('Just sold')
    expect(badge.textNode.text()).toBe('$950')
    expect((photo.node.image() as HTMLImageElement).src).toContain('300x600')
  })

  it('should fill a loaded template', async () => {
    const { editor } = await createTemplate()
    await editor.load(editor.export.toJson())

    await editor.fillTemplate({ headline: 'Just sold' })

    const headline = editor.board.find('headline')
    expect(headline?.node.getAttrs().text).toBe('Just sold')
  })

  it('should fill the image of the background', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('400x300')
    const { image } = editor.board.background
    image.update({ id: 'photo' })

    await editor.fillTemplate({ photo: '300x600' })

    expect((image.node.image() as HTMLImageElement).src).toContain('300x600')
    expect(image.node.size()).toEqual({ width: 400, height: 300 })
  })

  it('should fit the new texts into their boxes', async () => {
    const { editor, price } = await createTemplate()

    await editor.fillTemplate({ price: '$1,250,000' })

    expect(price.node.fontSize()).toBeCloseTo((160 / 10) * 2, 0)
    expect(price.node.textArr.length).toBe(1)
  })

  it('should be one step of the history', async () => {
    const { editor, headline, badge, photo } = await createTemplate()
    const image = photo.node.image()

    await editor.fillTemplate({ headline: 'A', badge: 'B', photo: '300x600' })
    editor.undo()

    expect(headline.node.text()).toBe('Headline')
    expect(badge.textNode.text()).toBe('Badge')
    expect(photo.node.image()).toBe(image)
  })

  it.each<[string, TemplateValues, string]>([
    ['an unknown id', { other: '$1' }, 'There is no shape with the id "other"'],
    [
      'an id that is used twice',
      { twin: 'Text' },
      'Several shapes have the id "twin"'
    ],
    [
      'a shape that cannot be filled',
      { frame: 'Text' },
      'The shape "frame" is not a text, a label or an image'
    ],
    [
      'a value that is missing',
      { badge: undefined as unknown as string },
      'The value of "badge" is not a text'
    ],
    [
      'a file for a text',
      { badge: new File([''], 'image.png') },
      'The value of "badge" is not a text'
    ],
    ['an empty url', { photo: '' }, 'The value of "photo" is not an image'],
    [
      'an image that is missing',
      { photo: 'missing.png' },
      'The image of "photo" could not be loaded'
    ],
    [
      'a fitted text that is too long',
      { price: 'Price on request, please call' },
      'The text of "price" does not fit its box'
    ],
    [
      'a text that is too long for its fixed size',
      { fixed: 'Price on request, please call' },
      'The text of "fixed" does not fit its box'
    ],
    [
      'a label that is too long',
      { badge: 'Price on request, please call' },
      'The text of "badge" does not fit its box'
    ]
  ])('should change nothing if it has %s', async (_, values, message) => {
    const { editor } = await createTemplate()
    const json = JSON.stringify(editor.export.toJson())
    const steps = editor.history.getList().length
    const listener = jest.fn()
    editor.on('*', listener)

    await expect(
      editor.fillTemplate({ headline: 'Just sold', ...values })
    ).rejects.toThrow(message)

    expect(listener).not.toHaveBeenCalled()
    expect(JSON.stringify(editor.export.toJson())).toBe(json)
    expect(editor.history.getList().length).toBe(steps)
  })

  it.each<[string, (editor: ReturnType<typeof createEditor>) => void]>([
    ['the workspace is reset', editor => editor.reset()],
    ['a shape is deleted', editor => editor.board.find('photo')?.delete()]
  ])('should reject when %s before it finishes', async (_, action) => {
    const { editor, headline } = await createTemplate()
    const filling = editor.fillTemplate({ headline: 'A', photo: '300x600' })

    action(editor)

    await expect(filling).rejects.toThrow()
    expect(headline.node.text()).toBe('Headline')
  })

  it('should apply the values in the order of the calls', async () => {
    const { editor, headline, photo } = await createTemplate()

    await Promise.all([
      editor.fillTemplate({ headline: 'First', photo: 'slow/300x600' }),
      expect(editor.fillTemplate({ other: '$1' })).rejects.toThrow(),
      editor.fillTemplate({ headline: 'Second', photo: '600x300' })
    ])

    expect(headline.node.text()).toBe('Second')
    expect((photo.node.image() as HTMLImageElement).src).toContain('/600x300')
  })

  it('should ignore an older image that is loaded later', async () => {
    const { editor, photo } = await createTemplate()

    await Promise.all([
      photo.setImage('slow/300x600'),
      editor.fillTemplate({ photo: '600x300' })
    ])

    expect((photo.node.image() as HTMLImageElement).src).toContain('/600x300')
  })

  it('should wait for the fonts of the new texts', async () => {
    const { editor, headline } = await createTemplate()
    const load = jest.fn(async () => [])
    Object.assign(document, { fonts: { load } })

    await editor
      .fillTemplate({ headline: 'Satılık' })
      .finally(() => Reflect.deleteProperty(document, 'fonts'))

    expect(load.mock.calls).toEqual([
      [headline.node._getContextFont(), 'Satılık']
    ])
  })
})

/**
 * Creates an editor with a text, a label, an image and other shapes
 */
async function createTemplate() {
  const editor = createEditor()
  const { shapes } = editor

  shapes.rect.insert({ id: 'frame', width: 10, height: 10 })
  shapes.text.insert({ id: 'twin', text: 'Twin' })
  shapes.text.insert({ id: 'twin', text: 'Twin' })

  return {
    editor,
    headline: shapes.text.insert({ id: 'headline', text: 'Headline' }),
    price: shapes.text.insert({
      id: 'price',
      text: '$950',
      width: 160,
      maxFontSize: 40
    }),
    fixed: shapes.text.insert({
      id: 'fixed',
      text: '$950',
      fontSize: 40,
      width: 160,
      height: 40
    }),
    badge: shapes.label.insert({
      container: { id: 'badge' },
      text: { text: 'Badge', width: 160, maxFontSize: 40 }
    }),
    photo: await shapes.image.insert(
      new Konva.Image({ image: document.createElement('canvas') }),
      { id: 'photo', width: 200, height: 100 }
    )
  }
}
