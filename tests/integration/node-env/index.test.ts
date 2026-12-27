/**
 * @jest-environment node
 */

import 'konva/canvas-backend'
import { createServer } from 'node:http'
import { readFileSync } from 'node:fs'

import type { AddressInfo } from 'node:net'

import Konva from 'konva'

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

  it('should not read the local images of a pattern', async () => {
    const editor = new Pikaso({ width: 800, height: 800 })
    const json = editor.export.toJson()
    json.images = ['assets/logo.png']
    json.shapes = [{ className: 'Rect', attrs: { fillPatternImage: 0 } }]

    await expect(editor.load(json)).rejects.toThrow(
      'A local image needs resolveImage: assets/logo.png'
    )
  })

  it('should export the url of an image from the web', async () => {
    const server = createServer((_, response) =>
      response.end(readFileSync('assets/logo.png'))
    ).listen(0)
    const { port } = server.address() as AddressInfo
    const url = `http://localhost:${port}/logo.png`
    const editor = new Pikaso({ width: 800, height: 800 })

    await editor.shapes.image.insert(url).finally(() => server.close())

    expect(editor.export.toJson().shapes[0].attrs.url).toBe(url)
  })

  it('should embed the image of a canvas', async () => {
    const editor = new Pikaso({ width: 800, height: 800 })
    const image = Object.assign(Konva.Util.createCanvasElement(), {
      width: 20,
      height: 10
    })
    await editor.shapes.image.insert(new Konva.Image({ image }))

    const json = JSON.stringify(editor.export.toJson())
    await editor.load(json)

    expect(JSON.parse(json).images).toEqual([
      expect.stringMatching(/^data:image\/png;base64,/)
    ])
    expect(JSON.parse(json).shapes[0].attrs).not.toHaveProperty('image')
    expect(JSON.stringify(editor.export.toJson())).toBe(json)
  })
})
