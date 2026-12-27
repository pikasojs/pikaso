import Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'
import fixture from '../../../jest/fixtures/json-exported.json'

describe('Import', () => {
  it('should import json file', async () => {
    const editor = createEditor()

    await editor.load(JSON.stringify(fixture) as any)

    expect(editor.board.activeShapes.length).toBe(14)
  })

  it('should restore the background', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('400x300')
    editor.board.background.fill('red')
    editor.board.background.image.addFilter({ name: 'Invert' })

    await editor.load(JSON.stringify(editor.export.toJson()))

    const { image, overlay } = editor.board.background
    expect(overlay.node.fill()).toBe('red')
    expect(image.node.filters()).toEqual([Konva.Filters.Invert])
  })

  it('should restore the filters of a shape', async () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    circle.addFilter([
      { name: 'Sepia' },
      { customFn: () => undefined },
      { name: 'Invert' }
    ])

    await editor.load(JSON.stringify(editor.export.toJson()))
    const [shape] = editor.board.shapes

    expect(shape.node.filters()).toEqual([
      Konva.Filters.Sepia,
      Konva.Filters.Invert
    ])
    expect(shape.filters).toEqual([{ name: 'Sepia' }, { name: 'Invert' }])
  })

  it('should keep the order of the shapes', async () => {
    const editor = createEditor()
    await editor.shapes.image.insert('slow/400x300', { name: 'first' })
    editor.shapes.circle.insert({ radius: 50, name: 'second' })
    await editor.shapes.image.insert('400x300', { name: 'third' })
    editor.shapes.circle.insert({ radius: 50, name: 'fourth' })

    await editor.load(JSON.stringify(editor.export.toJson()))

    const names = editor.board.layer.children
      .map(node => node.name())
      .filter(name => name.length > 0)
    expect(names).toEqual(['first', 'second', 'third', 'fourth'])
  })

  it('should restore the groups and their shapes', async () => {
    const editor = createEditor()
    const list = [100, 200, 300].map(x =>
      editor.shapes.circle.insert({ x, radius: 50, name: 'group' })
    )
    editor.board.groups.attach(list.slice(0, 2), 'group')

    await editor.load(JSON.stringify(editor.export.toJson()))

    const positions = editor.board.groups
      .find('group')
      ?.children.map(shape => shape.x())
    expect(positions).toEqual([100, 200])
    expect(editor.board.shapes.length).toBe(4)
  })

  it('should restore the hidden shapes', async () => {
    const editor = createEditor()
    editor.shapes.circle.insert({ radius: 50, name: 'visible' })
    editor.shapes.circle.insert({ radius: 50, name: 'hidden' }).hide()
    editor.shapes.circle.insert({ radius: 50, name: 'deleted' }).delete()

    await editor.load(JSON.stringify(editor.export.toJson()))

    const { shapes } = editor.board
    expect(shapes.map(({ name }) => name)).toEqual(['visible', 'hidden'])
    expect(shapes.map(({ isVisible }) => isVisible)).toEqual([true, false])
  })

  it('should restore a hidden group', async () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    editor.board.groups.attach([circle], 'group').container.hide()

    await editor.load(JSON.stringify(editor.export.toJson()))

    const { container, children } = editor.board.groups.find('group')!
    expect(editor.board.groups.list.length).toBe(1)
    expect(children.length).toBe(1)
    expect(children[0].isVisible).toBe(false)

    container.show()
    expect(children[0].isVisible).toBe(true)
  })

  it('should not restore the shapes of a deleted group', async () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert({ radius: 50 })
    editor.board.groups.attach([circle], 'group').container.delete()

    await editor.load(JSON.stringify(editor.export.toJson()))

    expect(editor.board.shapes).toEqual([])
  })

  it('should restore a label that was being edited', async () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: { x: 100, y: 100 },
      text: { text: 'Label' }
    })
    label.textNode.fire('dblclick', {}, true)
    expect(label.isEditing).toBe(true)

    await editor.load(JSON.stringify(editor.export.toJson()))

    const [shape] = editor.board.shapes
    expect(shape.type).toBe('label')
    expect(shape.isVisible).toBe(true)
  })
})
