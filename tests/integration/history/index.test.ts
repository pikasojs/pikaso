import Konva from 'konva'

import Pikaso from '../../../src'

import { createEditor } from '../../../jest/utils/create-editor'

describe('History -> Actions', () => {
  it.each<[string, (board: Workspace) => unknown]>([
    ['inserting a shape', ({ editor }) => insertRect(editor, 600, 400)],
    ['updating a shape', ({ rect }) => rect.update({ fill: 'cyan' })],
    ['clearing an attribute', ({ rect }) => rect.update({ stroke: undefined })],
    ['updating a circle', ({ circle }) => circle.update({ radius: 80 })],
    ['updating a label', ({ label }) => label.updateText({ text: 'changed' })],
    ['updating a tag', ({ label }) => label.updateTag({ fill: 'lime' })],
    ['animating a shape', ({ rect }) => rect.to({ x: 500, duration: 0.01 })],
    ['flipping a shape', ({ rect }) => rect.flipX()],
    ['flipping the board', ({ editor }) => editor.flip.vertical()],
    ['rotating a rect', ({ rect }) => rect.rotate(30)],
    ['rotating a circle', ({ circle }) => circle.rotate(30)],
    ['rotating a label', ({ label }) => label.rotate(30)],
    ['rotating a group', ({ editor }) => getGroup(editor).rotate(30)],
    ['hiding a shape', ({ rect }) => rect.hide()],
    ['hiding a filtered shape', ({ filtered }) => filtered.hide()],
    ['hiding a group', ({ editor }) => getGroup(editor).hide()],
    ['deleting a shape', ({ rect }) => rect.delete()],
    ['deleting a filtered shape', ({ filtered }) => filtered.delete()],
    ['adding a filter', ({ rect }) => rect.addFilter({ name: 'Invert' })],
    ['adding a css filter', ({ rect }) => rect.addFilter({ css: 'blur(5px)' })],
    [
      'removing a filter',
      ({ filtered }) => filtered.removeFilter({ name: 'Invert' })
    ],
    [
      'adding a filter to the selection',
      ({ editor, rect }) => {
        rect.select()
        editor.selection.addFilter({ name: 'Invert' })
      }
    ],
    [
      'moving the selection',
      ({ editor, rect }) => {
        rect.select()
        return editor.selection.moveX(80)
      }
    ],
    [
      'deleting the selection',
      ({ editor }) => {
        editor.selection.selectAll()
        editor.selection.delete()
      }
    ],
    ['creating a group', ({ editor }) => editor.board.groups.create('new')],
    [
      'attaching to a new group',
      ({ editor, rect, circle }) =>
        editor.board.groups.attach([rect, circle], 'new')
    ],
    [
      'attaching to a moved group',
      ({ editor, rect }) => editor.board.groups.attach([rect], 'group')
    ],
    [
      'detaching from a moved group',
      ({ editor, child }) => editor.board.groups.detach([child], 'group')
    ],
    ['ungrouping', ({ editor }) => editor.board.groups.ungroup('group')],
    ['deleting a group', ({ editor }) => editor.board.groups.delete('group')],
    [
      'moving a shape to another group',
      ({ child }) => {
        child.group = 'new'
      }
    ],
    [
      'renaming a group',
      ({ editor }) => getGroup(editor).update({ name: 'renamed' })
    ],
    ['loading a background', ({ editor }) => editor.loadFromUrl('400x300')],
    [
      'filling the background',
      ({ editor }) => editor.board.background.fill('red')
    ],
    ['transforming the board', ({ editor }) => editor.rotation.transform(20)],
    ['straightening the board', ({ editor }) => editor.rotation.straighten(20)],
    [
      'cropping',
      ({ editor }) =>
        editor.cropper.crop({ rect: { x: 50, y: 50, width: 400, height: 300 } })
    ]
  ])('should undo and redo %s in one step', async (_, action) => {
    const workspace = createWorkspace()
    const { editor } = workspace
    const before = getBoardState(editor)
    const total = editor.history.getList().length

    await action(workspace)
    const after = getBoardState(editor)

    expect(after).not.toEqual(before)
    expect(editor.history.getList().length).toBe(total + 1)

    editor.undo()
    expect(getBoardState(editor)).toEqual(before)

    editor.redo()
    expect(getBoardState(editor)).toEqual(after)
  })

  it('should undo and redo a sequence of group actions', () => {
    const { editor, rect, child } = createWorkspace()
    const actions = [
      () => getGroup(editor).update({ x: 200 }),
      () => editor.board.groups.attach([rect], 'group'),
      () => editor.board.groups.ungroup('group'),
      () => child.update({ x: 300 }),
      () => editor.board.groups.attach([child], 'other'),
      () => editor.board.groups.delete('other')
    ]
    const states = [getBoardState(editor)]

    actions.forEach(action => {
      action()
      states.push(getBoardState(editor))
    })

    actions.forEach((_, index) => {
      editor.undo()
      expect(getBoardState(editor)).toEqual(states[states.length - index - 2])
    })

    actions.forEach((_, index) => {
      editor.redo()
      expect(getBoardState(editor)).toEqual(states[index + 1])
    })
  })

  it('should undo and redo showing a shape', () => {
    const { editor, rect } = createWorkspace()
    rect.hide()

    rect.show()
    expect(rect.isVisible).toBe(true)

    editor.undo()
    expect(rect.isVisible).toBe(false)

    editor.redo()
    expect(rect.isVisible).toBe(true)
  })

  it('should not record showing a visible shape', () => {
    const { editor, rect } = createWorkspace()
    const total = editor.history.getList().length

    rect.show()

    expect(editor.history.getList().length).toBe(total)
  })

  it('should not undo a background that is still loading', async () => {
    const editor = createEditor()
    const loading = editor.loadFromUrl('400x300')

    editor.undo()
    await loading
    expect(editor.board.stage.width()).toBe(400)

    editor.undo()
    expect(editor.board.stage.width()).toBe(1280)
    expect(editor.board.background.image.node.image()).toBe(undefined)
  })

  it('should forget a destroyed shape', () => {
    const editor = createEditor()
    const first = insertRect(editor, 0, 0)
    const second = insertRect(editor, 200, 0)

    first.update({ x: 10 })
    second.update({ x: 210 })
    second.destroy()
    editor.undo()

    expect(first.x()).toBe(0)
  })

  it('should forget the shapes that gc removes', () => {
    const editor = createEditor()
    const first = insertRect(editor, 0, 0)
    const second = insertRect(editor, 200, 0)

    first.update({ x: 10 })
    second.delete()
    editor.board.gc()
    editor.undo()

    expect(first.x()).toBe(0)
  })

  it.each<[string, (editor: Pikaso) => void]>([
    ['an action', editor => editor.flip.vertical(editor.selection.list)],
    ['undo', editor => editor.undo()],
    [
      'redo',
      editor => {
        editor.undo()
        editor.redo()
      }
    ]
  ])('should not update the transformer for every shape of %s', (_, action) => {
    const [single, multiple] = [1, 10].map(total => {
      const editor = createEditor()
      const shapes = Array.from({ length: total }, (_, index) =>
        insertRect(editor, index * 100, 100)
      )
      editor.selection.multi(shapes)
      editor.flip.horizontal(shapes)
      const update = jest.spyOn(editor.selection.transformer as any, '_update')

      action(editor)

      return update.mock.calls.length
    })

    expect(multiple).toBe(single)
  })
})

describe('History -> Events', () => {
  it('should emit the shape events on undo and redo', () => {
    const { editor, rect } = createWorkspace()

    rect.delete()

    expect(getEvents(editor, () => editor.undo())).toContain('shape:undelete')
    expect(getEvents(editor, () => editor.redo())).toContain('shape:delete')
  })

  it('should emit the group events on undo and redo', () => {
    const { editor, rect } = createWorkspace()

    editor.board.groups.attach([rect], 'new')

    expect(getEvents(editor, () => editor.undo())).toEqual(
      expect.arrayContaining(['group:detach', 'group:delete'])
    )
    expect(getEvents(editor, () => editor.redo())).toEqual(
      expect.arrayContaining(['group:attach', 'group:undelete'])
    )
  })

  it('should emit the label event on undo and redo', () => {
    const { editor, label } = createWorkspace()

    label.updateText({ text: 'changed' })

    expect(getEvents(editor, () => editor.undo())).toContain(
      'label:update-text'
    )
    expect(getEvents(editor, () => editor.redo())).toContain(
      'label:update-text'
    )
  })

  it('should deselect a shape when its insertion is undone', () => {
    const editor = createEditor()

    insertRect(editor, 0, 0).select()
    editor.undo()

    expect(editor.selection.shapes.length).toBe(0)
    expect(editor.selection.transformer.nodes().length).toBe(0)
  })
})

type Workspace = ReturnType<typeof createWorkspace>

/**
 * Creates an editor with one shape for each case that history has to restore
 */
function createWorkspace() {
  const editor = createEditor()

  const rect = insertRect(editor, 40, 40)
  const circle = editor.shapes.circle.insert({
    x: 330,
    y: 110,
    radius: 45,
    fill: 'blue'
  })
  const label = editor.shapes.label.insert({
    container: { x: 480, y: 60 },
    tag: { fill: 'yellow' },
    text: { text: 'label', fontSize: 30 }
  })
  const filtered = insertRect(editor, 60, 420)
  const child = insertRect(editor, 300, 300)
  const sibling = insertRect(editor, 360, 340)

  filtered.addFilter({ name: 'Invert' })

  editor.board.groups.attach([child, sibling], 'group')
  getGroup(editor).update({ x: 60, y: 25, rotation: 10 })

  insertRect(editor, 700, 300)

  return { editor, rect, circle, label, filtered, child }
}

function insertRect(editor: Pikaso, x: number, y: number) {
  return editor.shapes.rect.insert({
    x,
    y,
    width: 90,
    height: 70,
    fill: 'red',
    stroke: 'black'
  })
}

function getGroup(editor: Pikaso) {
  return editor.board.groups.find('group')!.container
}

/**
 * Returns everything that undo and redo have to restore
 */
function getBoardState(editor: Pikaso) {
  const { board } = editor

  return {
    stage: board.stage.size(),
    background: board.background.nodes.map(node => ({ ...node.attrs })),
    groups: board.groups.list
      .filter(({ container }) => container.isActive)
      .map(({ container, children }) => [container.name, children.length]),
    shapes: [...board.activeShapes]
      .sort((a, b) => a.node.getAbsoluteZIndex() - b.node.getAbsoluteZIndex())
      .map(shape => ({
        id: shape.node._id,
        group: shape.group,
        filters: [...shape.filters],
        cached: shape.node.isCached(),
        attributes: getTreeAttributes(shape.node)
      }))
  }
}

function getTreeAttributes(node: Konva.Node): object[] {
  const children = node instanceof Konva.Container ? node.getChildren() : []

  return [{ ...node.attrs }, ...children.flatMap(getTreeAttributes)]
}

function getEvents(editor: Pikaso, action: () => void) {
  const names: (string | undefined)[] = []

  editor.on('*', ({ name }) => names.push(name))
  action()

  return names
}
