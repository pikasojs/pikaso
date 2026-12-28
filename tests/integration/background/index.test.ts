import { createEditor } from '../../../jest/utils/create-editor'

describe('Background', () => {
  it('should load background with "auto" size option', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('400x300')

    expect(editor.board.background.image.node.attrs.width).toBe(400)
    expect(editor.board.background.image.node.attrs.height).toBe(300)
  })

  it('should load background with "stretch" size option', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('400x300', {
      size: 'stretch'
    })

    expect(editor.board.background.image.node.attrs.width).toBe(
      editor.board.stage.width()
    )
    expect(editor.board.background.image.node.attrs.height).toBe(
      editor.board.stage.height()
    )
  })

  it('should load background with "cover" size option', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('400x300', {
      size: 'cover'
    })

    expect(editor.board.background.image.node.attrs.width).toBe(1280)
    expect(editor.board.background.image.node.attrs.height).toBe(960)
  })

  it('should load background with "contain" size option', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('400x300', {
      size: 'contain'
    })

    expect(editor.board.background.image.node.attrs.width).toBe(960)
    expect(editor.board.background.image.node.attrs.height).toBe(720)
  })

  it('should load background with different x and y', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('400x300', {
      size: 'contain',
      x: -200,
      y: -300
    })

    expect(editor.board.background.image.node.attrs.width).toBe(960)
    expect(editor.board.background.image.node.attrs.height).toBe(720)
    expect(editor.board.background.image.node.attrs.x).toBe(-200)
    expect(editor.board.background.image.node.attrs.y).toBe(-300)
  })

  it('should resize the board when only the position is given', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('400x300', { x: 10 })

    expect(editor.board.stage.size()).toEqual({ width: 400, height: 300 })
    expect(editor.board.background.image.x()).toBe(10)
  })

  it('should wait until the file is loaded', async () => {
    const editor = createEditor()

    await editor.loadFromFile(new File(['content'], 'photo.png'))

    expect(editor.board.background.image.node.image()).toBeDefined()
  })

  it('should reject when the image cannot be loaded', async () => {
    const editor = createEditor()

    await expect(editor.loadFromUrl('missing')).rejects.toThrow(
      'The image could not be loaded'
    )
  })

  it('should keep the last requested image', async () => {
    const editor = createEditor()

    await Promise.all([
      editor.loadFromUrl('slow/1000x500'),
      editor.loadFromUrl('400x300')
    ])

    expect(editor.board.background.image.width()).toBe(400)
  })

  it('should load the images with the given cross origin', async () => {
    const editor = createEditor({ image: { crossOrigin: 'use-credentials' } })

    await editor.loadFromUrl('400x300')

    const image = editor.board.background.image.node.image() as HTMLImageElement
    expect(image.crossOrigin).toBe('use-credentials')
  })

  it('should load the images without cross origin', async () => {
    const editor = createEditor({ image: { crossOrigin: null } })

    const { node } = await editor.shapes.image.insert('400x300')

    expect((node.image() as HTMLImageElement).crossOrigin).toBeNull()
  })

  it.each(['auto', 'cover', 'contain', 'stretch'] as const)(
    'should keep the size of the board with a "%s" image',
    async size => {
      const editor = createEditor()

      await editor.loadFromUrl('400x300', { size })
      expect(editor.board.getDimensions()).toEqual({ width: 1280, height: 720 })

      editor.rotation.transform(90)
      expect(editor.board.getDimensions()).toEqual({ width: 1280, height: 720 })
      expect(editor.board.stage.width()).toBeCloseTo(405)
      expect(editor.board.stage.height()).toBe(720)

      editor.rotation.transform(0)
      expect(editor.board.stage.size()).toEqual({ width: 1280, height: 720 })
    }
  )

  it.each([
    ['fits', 1280, 720, 1],
    ['is wider', 640, 720, 0.5],
    ['is higher', 1280, 180, 0.25]
  ])(
    'should rescale a covered board that %s',
    async (_, clientWidth, clientHeight, scale) => {
      const editor = createEditor()
      Object.defineProperties(editor.board.container, {
        clientWidth: { value: clientWidth },
        clientHeight: { value: clientHeight }
      })
      await editor.loadFromUrl('400x300', { size: 'cover' })

      editor.rescale()

      expect(editor.board.getContainerTransform()).toBe(
        `translate(-50%, -50%) scale(${scale.toFixed(6)})`
      )
    }
  )
})
