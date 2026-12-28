/// <reference types="cypress" />
/// <reference path="../../support/index.d.ts" />
import type { Pikaso } from '../../../src/index.all'

describe('History', () => {
  beforeEach(() => {
    cy.reload()
  })

  Object.entries(getActions()).forEach(([name, action]) => {
    it(`should look the same after undoing and redoing ${name}`, () => {
      cy.getEditor().then(async editor => {
        const workspace = await createWorkspace(editor)
        const before = getImage(editor)

        await action(workspace)
        const after = getImage(editor)

        editor.undo()
        const undone = getImage(editor)

        editor.redo()
        const redone = getImage(editor)

        expect(after === before, 'the action changes the board').equal(false)
        expect(undone === before, 'undo restores the board').equal(true)
        expect(redone === after, 'redo repeats the action').equal(true)
      })
    })
  })

  it('should look the same after undoing a crop of a rotated photo', () => {
    cy.getEditor().then(async editor => {
      await createWorkspace(editor)
      editor.rotation.transform(20)
      const before = getImage(editor)

      await editor.cropper.crop({
        rect: { x: 50, y: 50, width: 300, height: 250 }
      })
      expect(getImage(editor) === before).equal(false)

      editor.undo()
      expect(getImage(editor) === before).equal(true)
    })
  })

  it('should move the full distance on quick key presses', () => {
    cy.getEditor().then(editor => {
      const rect = insertRect(editor, 100, 100)
      rect.select()

      Array.from({ length: 10 }).forEach(() => {
        window.dispatchEvent(
          new KeyboardEvent('keydown', { key: 'ArrowRight' })
        )
      })

      cy.wrap(rect).should(shape => {
        expect(shape.x()).equal(150)
      })
    })
  })
})

type Workspace = Awaited<ReturnType<typeof createWorkspace>>

function getActions(): Record<string, (workspace: Workspace) => unknown> {
  return {
    'an update': ({ rect }) => rect.update({ fill: 'cyan' }),
    'an update of a filtered shape': ({ filtered }) =>
      filtered.update({ fill: 'cyan' }),
    'a flip': ({ editor }) => editor.flip.horizontal(),
    'a rotation': ({ rect }) => rect.rotate(30),
    'a filter': ({ rect }) => rect.addFilter({ name: 'Invert' }),
    'removing a filter': ({ filtered }) =>
      filtered.removeFilter({ name: 'Invert' }),
    'deleting a filtered shape': ({ filtered }) => filtered.delete(),
    'attaching to a new group': ({ editor, rect }) =>
      editor.history.create([], () => {
        editor.board.groups.attach([rect], 'new')
        rect.update({ fill: 'tan' })
      }),
    'attaching to a moved group': ({ editor, rect }) =>
      editor.history.create([], () => {
        editor.board.groups.attach([rect], 'group')
        rect.update({ fill: 'tan' })
      }),
    ungrouping: ({ editor, child }) =>
      editor.history.create([], () => {
        editor.board.groups.ungroup('group')
        child.update({ fill: 'tan' })
      }),
    'deleting a group': ({ editor }) => editor.board.groups.delete('group'),
    'a new background on a filtered one': ({ editor }) =>
      editor.loadFromUrl(createPhoto('blue')),
    'a board rotation': ({ editor }) => editor.rotation.transform(20),
    'a straightened board': ({ editor }) => editor.rotation.straighten(20),
    'a crop': ({ editor }) =>
      editor.cropper.crop({ rect: { x: 50, y: 50, width: 300, height: 250 } })
  }
}

/**
 * Creates overlapping, filtered and grouped shapes on a filtered photo
 */
async function createWorkspace(editor: Pikaso) {
  await editor.loadFromUrl(createPhoto('orange'), { size: 'stretch' })
  editor.board.background.image.addFilter({ name: 'Invert' })

  const rect = insertRect(editor, 40, 40)
  insertRect(editor, 90, 70, 'green')

  const filtered = insertRect(editor, 60, 350)
  filtered.addFilter({ name: 'Invert' })

  const child = insertRect(editor, 250, 250, 'purple')
  editor.board.groups.attach(
    [child, insertRect(editor, 300, 290, 'orange')],
    'group'
  )
  editor.board.groups.find('group')?.container.update({ x: 60, rotation: 5 })

  return { editor, rect, filtered, child }
}

function insertRect(editor: Pikaso, x: number, y: number, fill = 'red') {
  return editor.shapes.rect.insert({ x, y, width: 90, height: 70, fill })
}

function createPhoto(fill: string) {
  const canvas = document.createElement('canvas')
  canvas.width = 400
  canvas.height = 300

  const context = canvas.getContext('2d')!
  context.fillStyle = fill
  context.fillRect(0, 0, 400, 300)
  context.clearRect(40, 40, 120, 90)

  return canvas.toDataURL()
}

function getImage(editor: Pikaso) {
  editor.selection.deselectAll()

  return editor.export.toImage({ pixelRatio: 1 })
}
