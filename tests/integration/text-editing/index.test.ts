import { createEditor } from '../../../jest/utils/create-editor'
import { mockTextSize } from '../../../jest/utils/mock-text-size'

import type { Settings } from '../../../src/types'

type ShapeType = 'text' | 'label'

describe.each<ShapeType>(['text', 'label'])('Text editing -> %s', type => {
  beforeAll(() => {
    mockTextSize()
  })

  afterEach(() => {
    document.body.replaceChildren()
  })

  it.each(['dblclick', 'dbltap'])('should start with a %s', name => {
    const { shape } = createShape(type)

    shape.textNode.fire(name, {}, true)

    expect(shape.isEditing).toBe(true)
    expect(document.activeElement).toBe(getField())
    expect(getField().textContent).toBe('Pikaso')
    expect(getSelection()?.focusOffset).toBe('Pikaso'.length)
  })

  it('should keep the shape visible and hide the handles', () => {
    const { editor, shape } = createShape(type)

    shape.startEditing()

    expect(shape.node.visible()).toBe(true)
    expect(editor.selection.list).toEqual([shape])
    expect(editor.selection.transformer.visible()).toBe(false)
  })

  it('should open one field', () => {
    const { shape } = createShape(type)

    shape.startEditing()
    shape.startEditing()

    expect(document.querySelectorAll('[contenteditable]').length).toBe(1)
  })

  it('should change the text while typing', () => {
    const { editor, shape } = createShape(type)
    const text = 'Pikaso  <b> \n\n rocks'
    shape.startEditing()

    write(text)

    expect(shape.textNode.text()).toBe(text)
    expect(shape.node.width()).toBe(('Pikaso  <b> '.length * 40) / 2)
    expect(JSON.stringify(editor.export.toJson())).toContain(
      JSON.stringify(text)
    )
  })

  it('should record an edit as one step', () => {
    const { editor, shape } = createShape(type)
    const steps = editor.history.getList().length
    const onUpdate = jest.fn()
    editor.on(`${type}:update-text`, onUpdate)
    shape.startEditing()

    write('Pik')
    write('Pikaso rocks')
    shape.stopEditing()

    expect(editor.history.getList().length).toBe(steps + 1)
    expect(onUpdate).toHaveBeenCalledTimes(1)
    expect(onUpdate).toHaveBeenCalledWith(
      expect.objectContaining({
        shapes: [shape],
        data: { text: 'Pikaso rocks' }
      })
    )

    editor.undo()
    expect(shape.textNode.text()).toBe('Pikaso')
    expect(onUpdate).toHaveBeenCalledTimes(2)

    editor.redo()
    expect(shape.textNode.text()).toBe('Pikaso rocks')
  })

  it('should not record an edit that changes nothing', () => {
    const { editor, shape } = createShape(type, { text: 'a\r\n\r\n  b  c' })
    const steps = editor.history.getList().length

    shape.startEditing()
    shape.stopEditing()

    expect(shape.textNode.text()).toBe('a\r\n\r\n  b  c')
    expect(editor.history.getList().length).toBe(steps)
  })

  it('should save and select the shape when the field loses the focus', () => {
    const { editor, shape } = createShape(type)
    shape.startEditing()
    write('Pikaso rocks')

    getField().blur()

    expect(shape.isEditing).toBe(false)
    expect(document.querySelector('[contenteditable]')).toBeNull()
    expect(shape.textNode.text()).toBe('Pikaso rocks')
    expect(editor.selection.list).toEqual([shape])
    expect(editor.selection.transformer.visible()).toBe(true)
  })

  it('should stay open when the window loses the focus', () => {
    const { shape } = createShape(type)
    shape.startEditing()

    // the field is still the active element of the page
    getField().dispatchEvent(new FocusEvent('blur'))

    expect(shape.isEditing).toBe(true)
  })

  it('should bring back the text with Escape', () => {
    const { editor, shape } = createShape(type)
    const steps = editor.history.getList().length
    shape.startEditing()
    write('Pikaso rocks')

    press('Escape')

    expect(shape.isEditing).toBe(false)
    expect(shape.textNode.text()).toBe('Pikaso')
    expect(editor.history.getList().length).toBe(steps)
    expect(editor.selection.list).toEqual([shape])
  })

  it('should ignore Escape while composing a letter', () => {
    const { shape } = createShape(type)
    shape.startEditing()

    press('Escape', { isComposing: true })

    expect(shape.isEditing).toBe(true)
  })

  it('should delete an emptied text and bring it back with undo', () => {
    const { editor, shape } = createShape(type)
    const steps = editor.history.getList().length
    shape.startEditing()
    write(' \n')

    shape.stopEditing()

    expect(shape.isDeleted).toBe(true)
    expect(editor.history.getList().length).toBe(steps + 1)

    editor.undo()
    expect(shape.isActive).toBe(true)
    expect(shape.textNode.text()).toBe('Pikaso')
  })

  it('should save when another shape is selected', () => {
    const { editor, shape } = createShape(type)
    const rect = editor.shapes.rect.insert({ width: 10, height: 10 })
    shape.startEditing()
    write('Pikaso rocks')

    editor.selection.multi([rect])

    expect(shape.isEditing).toBe(false)
    expect(shape.textNode.text()).toBe('Pikaso rocks')
    expect(editor.selection.list).toEqual([rect])
  })

  it('should save the text before undo', () => {
    const { editor, shape } = createShape(type)
    shape.startEditing()
    write('Pikaso rocks')

    editor.undo()

    expect(shape.isEditing).toBe(false)
    expect(shape.textNode.text()).toBe('Pikaso')

    editor.redo()
    expect(shape.textNode.text()).toBe('Pikaso rocks')
  })

  it('should stay open when the style changes', () => {
    const { editor, shape } = createShape(type)
    shape.startEditing()
    write('Pikaso rocks')

    editor.history.create(shape.textNode, () => shape.textNode.fontSize(80))
    write('Pikaso rocks!')
    shape.stopEditing()

    const texts = [0, 1, 2].map(() => {
      editor.undo()
      return [shape.textNode.text(), shape.textNode.fontSize()]
    })
    expect(texts).toEqual([
      ['Pikaso rocks', 80],
      ['Pikaso rocks', 40],
      ['Pikaso', 40]
    ])
    expect(shape.node.width()).toBe(('Pikaso'.length * 40) / 2)
  })

  it('should bring back the first text with Escape after a style change', () => {
    const { editor, shape } = createShape(type)
    shape.startEditing()
    write('Pikaso rocks')
    editor.history.create(shape.textNode, () => shape.textNode.fill('red'))

    press('Escape')

    expect(shape.textNode.text()).toBe('Pikaso')
    expect(shape.textNode.fill()).toBe('red')
  })

  it('should close when the text is changed from outside', async () => {
    const { editor, shape } = createShape(type)
    shape.startEditing()
    write('Pikaso rocks')

    await editor.fillTemplate({ title: 'Filled' })

    expect(shape.isEditing).toBe(false)
    expect(shape.textNode.text()).toBe('Filled')

    editor.undo()
    expect(shape.textNode.text()).toBe('Pikaso rocks')
  })

  it.each<'delete' | 'hide' | 'destroy'>(['delete', 'hide', 'destroy'])(
    'should close when the shape is gone after %s()',
    action => {
      const { editor, shape } = createShape(type)
      const { textNode } = shape
      shape.startEditing()
      write('Pikaso rocks')

      shape[action]()

      expect(shape.isEditing).toBe(false)
      expect(document.querySelector('[contenteditable]')).toBeNull()
      expect(editor.board.activeShapes).toEqual([])
      expect(textNode.text()).toBe('Pikaso rocks')
    }
  )

  it.each<'delete' | 'hide' | 'destroy'>(['delete', 'hide', 'destroy'])(
    'should close after %s() on a board that is not interactive',
    action => {
      const { editor, shape } = createShape(
        type,
        {},
        { selection: { interactive: false } }
      )
      shape.startEditing()
      write('Pikaso rocks')

      shape[action]()
      editor.board.layer.draw()

      expect(shape.isEditing).toBe(false)
      expect(document.querySelector('[contenteditable]')).toBeNull()
    }
  )

  it.each<'reset' | 'destroy'>(['reset', 'destroy'])(
    'should remove the field after %s()',
    action => {
      const { editor, shape } = createShape(type)
      shape.startEditing()
      write('Pikaso rocks')

      editor[action]()

      expect(shape.isEditing).toBe(false)
      expect(document.querySelector('[contenteditable]')).toBeNull()
    }
  )

  it('should keep a shape that cannot be dragged in its place', () => {
    const { shape } = createShape(type)
    shape.node.draggable(false)

    shape.startEditing()
    shape.stopEditing()

    expect(shape.node.draggable()).toBe(false)
  })

  it('should update the filters while typing', () => {
    const { shape } = createShape(type)
    shape.addFilter({ name: 'Brighten', options: { brightness: 0.3 } })
    const cache = jest.spyOn(shape.node, 'cache')

    shape.textNode.fire('dblclick', {}, true)
    write('Pikaso rocks')

    expect(shape.isEditing).toBe(true)
    expect(cache).toHaveBeenCalledTimes(1)
  })

  it('should open the group of a grouped shape', () => {
    const { editor, shape } = createShape(type)
    editor.board.groups.attach([shape], 'card')

    shape.textNode.fire('dblclick', {}, true)
    write('Pikaso rocks')
    expect(shape.isEditing).toBe(true)

    shape.stopEditing()
    expect(shape.textNode.text()).toBe('Pikaso rocks')
    expect(editor.selection.list).toEqual([shape])
    expect(shape.node.draggable()).toBe(true)
  })

  it('should select the group of a grouped shape with a method', () => {
    const { editor, shape } = createShape(type)
    editor.board.groups.attach([shape], 'card')

    shape.startEditing()
    write('Pikaso rocks')
    shape.stopEditing()

    expect(shape.textNode.text()).toBe('Pikaso rocks')
    expect(editor.selection.list).toEqual([
      editor.board.groups.find('card')?.container
    ])
  })

  it.each<[string, Partial<Settings>]>([
    ['the board is not interactive', { selection: { interactive: false } }],
    ['editing is disabled', { text: { editable: false } }]
  ])('should only start with a method if %s', (_, settings) => {
    const { editor, shape } = createShape(type, {}, settings)

    shape.textNode.fire('dblclick', {}, true)
    expect(shape.isEditing).toBe(false)

    shape.startEditing()
    write('Pikaso rocks')
    shape.stopEditing()

    expect(shape.textNode.text()).toBe('Pikaso rocks')
    expect(editor.selection.list.length).toBe(
      settings.selection?.interactive === false ? 0 : 1
    )
  })

  it('should not start if the shape is not selectable', () => {
    const { shape } = createShape(type)
    shape.isSelectable = false

    shape.textNode.fire('dblclick', {}, true)

    expect(shape.isEditing).toBe(false)
  })

  it('should not start if the board is not interactive and the shape is selectable', () => {
    const { shape } = createShape(
      type,
      {},
      { selection: { interactive: false } }
    )
    shape.isSelectable = true

    shape.textNode.fire('dblclick', {}, true)

    expect(shape.isEditing).toBe(false)
  })

  it('should not start if only the group of the shape is selectable', () => {
    const { editor, shape } = createShape(type)
    editor.board.groups.attach([shape], 'card')
    shape.isSelectable = false

    shape.textNode.fire('dblclick', {}, true)

    expect(shape.isEditing).toBe(false)
  })

  it.each<'reset' | 'destroy'>(['reset', 'destroy'])(
    'should close without an error after %s() with a new text',
    async action => {
      const { editor, shape } = createShape(type)
      shape.startEditing()
      write('Pikaso rocks')

      expect(() => editor[action]()).not.toThrow()
      expect(shape.isEditing).toBe(false)
      expect(document.querySelector('[contenteditable]')).toBeNull()
    }
  )

  it('should keep the handles hidden when the board changes', async () => {
    const { editor, shape } = createShape(type)
    const { transformer } = editor.board.selection
    shape.startEditing()

    editor.zoom.to(2)
    shape.textNode.fill('red')
    shape.update({ x: 150 })
    await editor.export.toImage()

    expect(shape.isEditing).toBe(true)
    expect(transformer.visible()).toBe(false)
  })

  it('should emit the start and the end of an edit', () => {
    const { editor, shape } = createShape(type)
    const names: (string | undefined)[] = []
    editor.on(['text:editstart', 'text:editend'], ({ name, shapes }) => {
      names.push(name)
      expect(shapes).toEqual([shape])
    })

    shape.startEditing()
    expect(names).toEqual(['text:editstart'])

    shape.stopEditing()
    shape.stopEditing()
    expect(names).toEqual(['text:editstart', 'text:editend'])
  })

  it('should not pass the pointer to the board', () => {
    const { editor, shape } = createShape(type)
    const onPointer = jest.fn()
    editor.board.container?.addEventListener('mousedown', onPointer)
    shape.startEditing()

    getField().dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))

    expect(onPointer).not.toHaveBeenCalled()
  })
})

/**
 * Creates a board on the page with one shape
 */
function createShape(
  type: ShapeType,
  attributes: { text?: string } = {},
  settings: Partial<Settings> = {}
) {
  const editor = createEditor(settings)
  const text = { text: 'Pikaso', fontSize: 40, fill: '#000', ...attributes }
  document.body.append(editor.board.container ?? '')

  const shape =
    type === 'text'
      ? editor.shapes.text.insert({ id: 'title', ...text })
      : editor.shapes.label.insert({ container: { id: 'title' }, text })

  return { editor, shape }
}

/**
 * Returns the field of the open edit
 */
function getField() {
  const field = document.querySelector<HTMLElement>('[contenteditable]')

  if (!field) {
    throw new Error('There is no text field')
  }

  return field
}

/**
 * Replaces the text of the field like a user
 */
function write(text: string) {
  getField().textContent = text
  getField().dispatchEvent(new Event('input', { bubbles: true }))
}

/**
 * Presses a key in the field
 */
function press(key: string, options: KeyboardEventInit = {}) {
  getField().dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, ...options })
  )
}
