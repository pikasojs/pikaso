import { createEditor } from '../../../../jest/utils/create-editor'

describe('Shape -> Image -> Crop', () => {
  const imageConfig = {
    x: 100,
    y: 50,
    width: 200,
    height: 100
  }

  const createImage = async (config = {}) => {
    const editor = createEditor()

    // the photo is 400x200, so one pixel on the board has two pixels of it
    const image = await editor.shapes.image.insert('400x200', {
      ...imageConfig,
      ...config
    })

    return { editor, image }
  }

  it('should show only the given area in its place', async () => {
    const { image } = await createImage()

    image.crop({ x: 20, y: 10, width: 100, height: 50 })

    expect(image.node.position()).toEqual({ x: 120, y: 60 })
    expect(image.node.size()).toEqual({ width: 100, height: 50 })
    expect(image.node.crop()).toEqual({ x: 40, y: 20, width: 200, height: 100 })
  })

  it('should crop a cropped image again', async () => {
    const { image } = await createImage()

    image.crop({ x: 20, y: 10, width: 100, height: 50 })
    image.crop({ x: 10, y: 10, width: 50, height: 20 })

    expect(image.node.crop()).toEqual({ x: 60, y: 40, width: 100, height: 40 })
  })

  it('should bring back the hidden part of the image', async () => {
    const { image } = await createImage()

    image.crop({ x: 20, y: 10, width: 100, height: 50 })
    image.crop({ x: -20, y: -10, width: 200, height: 100 })

    expect(image.node.position()).toEqual({ x: 100, y: 50 })
    expect(image.node.crop()).toEqual({ x: 0, y: 0, width: 400, height: 200 })
  })

  it('should stay inside the image', async () => {
    const { image } = await createImage()

    image.crop({ x: -50, y: -50, width: 1000, height: 1000 })

    expect(image.node.position()).toEqual({ x: 100, y: 50 })
    expect(image.node.size()).toEqual({ width: 200, height: 100 })
  })

  it('should ignore an area outside of the image', async () => {
    const { editor, image } = await createImage()
    const total = editor.history.getList().length

    image.crop({ x: 500, y: 0, width: 100, height: 100 })

    expect(image.node.size()).toEqual({ width: 200, height: 100 })
    expect(editor.history.getList().length).toBe(total)
  })

  it('should crop a rotated and scaled image', async () => {
    const { image } = await createImage({ rotation: 90, scaleX: 2 })

    image.crop({ x: 20, y: 10, width: 100, height: 50 })

    expect(image.x()).toBeCloseTo(90)
    expect(image.y()).toBeCloseTo(90)
    expect(image.scaleX()).toBe(2)
  })

  it('should undo and redo', async () => {
    const { editor, image } = await createImage()

    image.crop({ x: 20, y: 10, width: 100, height: 50 })
    const { attrs } = image.node
    const cropped = { ...attrs }

    editor.undo()
    expect(image.node.attrs).toMatchObject(imageConfig)
    expect(image.node.cropWidth()).toBeFalsy()

    editor.redo()
    expect(image.node.attrs).toEqual(cropped)
  })

  it('should start and stop cropping with the transformer', async () => {
    const { editor, image } = await createImage()
    const { layer } = editor.board
    const total = layer.children.length

    image.startCropping()
    expect(image.isCropping).toBe(true)
    expect(editor.selection.list).toEqual([image])
    expect(editor.selection.transformer.rotateEnabled()).toBe(false)
    expect(layer.children.length).toBe(total + 1)

    image.stopCropping()
    expect(image.isCropping).toBe(false)
    expect(editor.selection.transformer.rotateEnabled()).toBe(true)
    expect(layer.children.length).toBe(total)
    expect(image.node.draggable()).toBe(true)
  })

  it('should crop instead of resizing while cropping', async () => {
    const { editor, image } = await createImage()
    image.startCropping()

    image.node.x(150)
    image.node.scaleX(0.75)
    image.node.fire('transform')

    expect(image.node.attrs).toMatchObject({ x: 150, scaleX: 1, width: 150 })
    expect(image.node.crop()).toEqual({
      x: 100,
      y: 0,
      width: 300,
      height: 200
    })
    expect(editor.export.toJson().shapes.length).toBe(1)
  })

  it('should keep the area when a handle passes the opposite side', async () => {
    const { image } = await createImage()
    image.startCropping()

    image.node.setPosition({ x: 500, y: 50 })
    image.node.scaleX(-1)
    image.node.fire('transform')

    expect(image.node.attrs).toMatchObject({ ...imageConfig, scaleX: 1 })
  })

  it('should stop cropping when the selection changes', async () => {
    const { editor, image } = await createImage()

    image.startCropping()
    editor.selection.deselectAll()

    expect(image.isCropping).toBe(false)
  })

  it('should stop cropping when the insertion is undone', async () => {
    const { editor, image } = await createImage()
    const total = editor.board.layer.children.length

    image.startCropping()
    editor.undo()

    expect(image.isCropping).toBe(false)
    expect(editor.board.layer.children.length).toBe(total)
  })

  it('should not export the hidden part of the image', async () => {
    const { editor, image } = await createImage()
    image.crop({ x: 20, y: 10, width: 100, height: 50 })
    image.startCropping()

    const opacities: number[][] = []
    const { stage } = editor.board
    const { toCanvas } = stage
    jest.spyOn(stage, 'toCanvas').mockImplementation(config => {
      opacities.push(
        editor.board.layer
          .find('Image')
          .filter(node => node.isVisible())
          .map(node => node.opacity())
      )

      return toCanvas.call(stage, config)
    })
    editor.export.toImage()

    expect(opacities).toEqual([[1, 1]])
  })

  it('should stop cropping when the board is destroyed', async () => {
    const editor = createEditor()
    const image = await editor.shapes.image.insert('400x300')
    image.startCropping()

    editor.reset()

    expect(image.isCropping).toBe(false)
  })
})
