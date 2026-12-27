import { createEditor } from '../../../jest/utils/create-editor'

describe('Export -> Image', () => {
  it('should export to an image url', () => {
    const { editor } = createBoard()
    const callback = jest.fn()

    const url = editor.export.toImage({ mimeType: 'image/jpeg', callback })

    expect(url).toMatch(/^data:image\/jpeg;base64,/)
    expect(callback).toHaveBeenCalledWith(url)
  })

  it('should export to a blob', async () => {
    const { editor } = createBoard()

    const blob = await editor.export.toBlob({ mimeType: 'image/jpeg' })

    expect(blob).toBeInstanceOf(Blob)
    expect(blob.type).toBe('image/jpeg')
  })

  it('should use the size of the config for a blob', async () => {
    const { editor } = createBoard()
    const toCanvas = jest.spyOn(editor.board.stage, 'toCanvas')

    await editor.export.toBlob({ width: 300, height: 200, pixelRatio: 2 })

    expect(toCanvas.mock.results[0].value).toMatchObject({
      width: 600,
      height: 400
    })
  })

  it('should draw a blob without the selection box and the zoom', async () => {
    const { editor, isRestored } = createBoard()
    const visible: boolean[] = []
    const { stage, selection } = editor.board
    const { toCanvas } = stage
    jest.spyOn(stage, 'toCanvas').mockImplementation(config => {
      visible.push(selection.transformer.visible(), stage.scaleX() !== 1)
      return toCanvas.call(stage, config)
    })

    const exporting = editor.export.toBlob()

    expect(visible).toEqual([false, false])
    expect(isRestored()).toBe(true)
    await exporting
  })

  it('should stop cropping before it exports to a blob', async () => {
    const { editor } = createBoard()
    editor.cropper.start()

    await editor.export.toBlob()

    expect(editor.cropper.isActive).toBe(false)
  })

  it.each([
    ['the canvas is too large for the browser', mockEmptyImage, '1280 × 720'],
    ['the canvas has another size', mockSmallCanvas, '1280 × 720']
  ])('should throw if %s', async (_, mock, size) => {
    const { editor, isRestored } = createBoard()
    const message = `The image could not be exported with a size of ${size} pixels`
    const callback = jest.fn()
    mock(editor)

    expect(() => editor.export.toImage({ callback })).toThrow(message)
    await expect(editor.export.toBlob()).rejects.toThrow(message)

    expect(callback).not.toHaveBeenCalled()
    expect(isRestored()).toBe(true)
  })

  it('should bring back the selection box if drawing fails', async () => {
    const { editor, isRestored } = createBoard()
    jest.spyOn(editor.board.stage, 'toCanvas').mockImplementation(() => {
      throw new Error('The filter failed')
    })

    expect(() => editor.export.toImage()).toThrow('The filter failed')
    expect(isRestored()).toBe(true)
    await expect(editor.export.toBlob()).rejects.toThrow('The filter failed')
    expect(isRestored()).toBe(true)
  })
})

type Editor = ReturnType<typeof createEditor>

/**
 * Creates a zoomed board with a selected shape
 */
function createBoard() {
  const editor = createEditor()
  const { selection, stage } = editor.board
  editor.shapes.rect.insert({ width: 200, height: 100 }).select()
  editor.zoom.to(2)

  return {
    editor,
    isRestored: () => selection.transformer.visible() && stage.scaleX() === 2
  }
}

/**
 * Exports nothing, like a browser with a canvas that is too large
 */
function mockEmptyImage() {
  jest
    .spyOn(HTMLCanvasElement.prototype, 'toDataURL')
    .mockReturnValueOnce('data:,')
    .mockReturnValueOnce('data:,')
}

/**
 * Ignores the size of the canvas, like NodeJs with a canvas that is too large
 */
function mockSmallCanvas(editor: Editor) {
  jest
    .spyOn(editor.board.stage, 'toCanvas')
    .mockReturnValue(document.createElement('canvas'))
}
