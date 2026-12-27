import { createEditor } from '../../../jest/utils/create-editor'

describe('Duplicate', () => {
  const shapeConfig = {
    id: 'circle',
    x: 100,
    y: 100,
    radius: 50,
    fill: 'red'
  }

  it('should create a copy next to the shape', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)

    const copy = circle.duplicate()

    expect(editor.board.shapes).toEqual([circle, copy])
    expect(copy.node).not.toBe(circle.node)
    expect(copy.node.attrs).toMatchObject({ x: 110, y: 110, fill: 'red' })
    expect(copy.node.id()).toBe('')
  })

  it('should use the given attributes', () => {
    const editor = createEditor()

    const copy = editor.shapes.circle
      .insert(shapeConfig)
      .duplicate({ x: 300, fill: 'blue' })

    expect(copy.node.attrs).toMatchObject({ x: 300, y: 110, fill: 'blue' })
  })

  it('should undo and redo in one step', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    const total = editor.history.getList().length

    const copy = circle.duplicate()
    expect(editor.history.getList().length).toBe(total + 1)

    editor.undo()
    expect(editor.board.activeShapes).toEqual([circle])

    editor.redo()
    expect(editor.board.activeShapes).toEqual([circle, copy])
  })

  it('should be independent from the original shape', () => {
    const editor = createEditor()
    const label = editor.shapes.label.insert({
      container: { x: 10, y: 10 },
      text: { text: 'first' }
    })

    const copy = label.duplicate()
    copy.updateText({ text: 'second' })

    expect(label.textNode.text()).toBe('first')
    expect(copy.config.transformer).toEqual(label.config.transformer)
  })

  it('should keep the filters', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    circle.addFilter({ name: 'Invert' })

    const copy = circle.duplicate()

    expect(copy.filters).toEqual([{ name: 'Invert' }])
    expect(copy.node.isCached()).toBe(true)
  })

  it('should stay in the group of the shape', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    editor.board.groups.attach([circle], 'group')

    const copy = circle.duplicate()

    expect(copy.group).toBe('group')
    expect(copy.node.draggable()).toBe(false)
  })

  it('should duplicate a group with its shapes', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    const rect = editor.shapes.rect.insert({ x: 5, width: 10, height: 10 })
    const { container } = editor.board.groups.attach([circle, rect], 'group')
    const total = editor.history.getList().length

    const copy = container.duplicate()

    const { children } = editor.board.groups.find('group copy')!
    expect(copy.name).toBe('group copy')
    expect(copy.x()).toBe(10)
    expect(children.map(shape => shape.x())).toEqual([100, 5])
    expect(editor.board.groups.find('group')?.children).toEqual([circle, rect])
    expect(editor.history.getList().length).toBe(total + 1)

    editor.undo()
    expect(editor.board.groups.find('group copy')).toBeUndefined()
    expect(editor.board.activeShapes).toEqual([circle, rect, container])
  })

  it('should duplicate and select the selected shapes', () => {
    const editor = createEditor()
    editor.shapes.circle.insert(shapeConfig)
    editor.shapes.rect.insert({ width: 10, height: 10 })
    const total = editor.history.getList().length
    editor.selection.selectAll()

    const copies = editor.selection.duplicate()

    expect(copies.length).toBe(2)
    expect(editor.selection.list).toEqual(copies)
    expect(editor.history.getList().length).toBe(total + 1)
  })

  it('should keep the hidden shapes of a group', () => {
    const editor = createEditor()
    const circle = editor.shapes.circle.insert(shapeConfig)
    const rect = editor.shapes.rect.insert({ width: 10, height: 10 })
    const { container } = editor.board.groups.attach([circle, rect], 'group')
    rect.hide()

    container.duplicate()

    const { children } = editor.board.groups.find('group copy')!
    expect(children.map(({ isVisible }) => isVisible)).toEqual([true, false])
  })
})
