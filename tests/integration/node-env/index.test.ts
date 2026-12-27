/**
 * @jest-environment node
 */

import 'konva/canvas-backend'
import Pikaso from '../../../src'

describe('NodeJs Environment', () => {
  it('should spin the board with its shapes', async () => {
    const editor = new Pikaso({
      width: 800,
      height: 800
    })

    editor.shapes.circle.insert({
      x: 100,
      y: 100,
      radius: 100,
      fill: 'red'
    })

    const json = editor.export.toJson()

    expect(json.shapes.length).toBe(1)
  })

  it('should load local images only with resolveImage', async () => {
    const editor = new Pikaso({ width: 800, height: 800 })
    const json = editor.export.toJson()
    const url = 'assets/logo.png'
    json.shapes = [{ className: 'Image', attrs: { url } }]

    await expect(editor.load(json)).rejects.toThrow(
      'A local image needs resolveImage: assets/logo.png'
    )
    expect(editor.board.shapes.length).toBe(0)

    await editor.load(json, { resolveImage: url => url })
    expect(editor.board.shapes.length).toBe(1)
    expect(editor.export.toJson().shapes[0].attrs.url).toBe(url)
  })
})
