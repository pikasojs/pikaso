import Konva from 'konva'

import { createEditor } from '../../../../jest/utils/create-editor'
import { omit } from '../../../../src/utils/omit'

describe('Shape -> Image -> Set image', () => {
  it('should cover the frame from the center', async () => {
    const editor = createEditor()
    const image = await editor.shapes.image.insert('400x300', {
      x: 10,
      width: 200,
      height: 100
    })

    await image.setImage('300x600')

    expect(image.node.size()).toEqual({ width: 200, height: 100 })
    expect(image.node.crop()).toEqual({ x: 0, y: 225, width: 300, height: 150 })
    await image.setImage('600x100')
    expect(image.node.crop()).toEqual({ x: 200, y: 0, width: 200, height: 100 })
  })

  it('should not stretch the image in a resized frame', async () => {
    const editor = createEditor()
    const image = await editor.shapes.image.insert('400x300', {
      width: 200,
      height: 100,
      scaleX: -0.5
    })

    await image.setImage('400x200')

    expect(image.node.crop()).toEqual({ x: 100, y: 0, width: 200, height: 200 })
  })

  it('should keep the attributes and the filters', async () => {
    const editor = createEditor()
    const image = await editor.shapes.image.insert('400x300', {
      x: 10,
      y: 20,
      width: 200,
      height: 100,
      cornerRadius: 12,
      name: 'photo'
    })
    image.crop({ x: 20, y: 10, width: 100, height: 50 })
    image.flipX()
    image.rotate(30)
    image.addFilter({ name: 'Sepia' })
    const before = getAttributes(image.node)

    await image.setImage('300x600')

    expect(getAttributes(image.node)).toEqual(before)
    expect(image.filters).toEqual([{ name: 'Sepia' }])
  })

  it('should bring back the old image with one undo', async () => {
    const editor = createEditor()
    const { node, crop, setImage } = await insertImage(editor)
    crop({ x: 20, y: 10, width: 100, height: 50 })
    const before = { ...node.attrs }

    await setImage('300x600')
    expect(getUrl(editor)).toContain('300x600')

    editor.undo()
    expect(node.attrs).toEqual(before)
    expect(getUrl(editor)).toContain('400x300')
  })

  it('should use a file and a canvas', async () => {
    const editor = createEditor()
    const { node, setImage } = await insertImage(editor)
    const image = document.createElement('canvas')

    await setImage(new File(['image'], 'image.png', { type: 'image/png' }))
    expect((node.image() as HTMLImageElement).src).toMatch(/^data:image\/png/)

    await setImage(new Konva.Image({ image }))
    expect(node.image()).toBe(image)
  })

  it('should keep the last image if an older one is slower', async () => {
    const editor = createEditor()
    const { setImage } = await insertImage(editor)

    await Promise.all([setImage('slow/300x600'), setImage('600x300')])

    expect(getUrl(editor)).toContain('/600x300')
  })

  it('should reject and keep the image if it cannot be loaded', async () => {
    const editor = createEditor()
    const { setImage } = await insertImage(editor)

    await expect(setImage('missing.png')).rejects.toThrow(
      'The image could not be loaded'
    )

    expect(getUrl(editor)).toContain('400x300')
  })

  it('should ignore the image if the board is replaced', async () => {
    const editor = createEditor()
    const { node, setImage } = await insertImage(editor)
    const image = node.image()
    const setting = setImage('300x600')

    editor.reset()
    await setting

    expect(node.image()).toBe(image)
  })
})

async function insertImage(editor: ReturnType<typeof createEditor>) {
  const image = await editor.shapes.image.insert('400x300', {
    width: 200,
    height: 100
  })

  return {
    node: image.node,
    crop: image.crop.bind(image),
    setImage: image.setImage.bind(image)
  }
}

function getUrl(editor: ReturnType<typeof createEditor>) {
  return editor.export.toJson().shapes[0].attrs.url
}

function getAttributes({ attrs }: Konva.Image) {
  return omit(attrs, ['image', 'cropX', 'cropY', 'cropWidth', 'cropHeight'])
}
