import Konva from 'konva'

import { createEditor } from '../../../jest/utils/create-editor'

import type { Filters } from '../../../src/types'

describe('Filter', () => {
  const shapeConfig = {
    x: 200,
    y: 200,
    radius: 50,
    fill: 'red'
  }

  it('should add filter to the shape', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 20
      }
    })

    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(1)

    expect(editor.board.activeShapes[0].node.attrs.filters[0]).toEqual(
      Konva.Filters['Blur']
    )

    expect(shape.filters.length).toBe(1)

    if ('name' in shape.filters[0]) {
      expect(shape.filters[0].name).toBe('Blur')
    }
  })

  it('should add multiple filters to the shape', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 20
      }
    })

    expect(shape.filters.length).toBe(1)

    shape.addFilter({
      name: 'Invert'
    })

    expect(shape.filters.length).toBe(2)
    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(2)
    expect(editor.board.activeShapes[0].node.attrs.filters[0]).toEqual(
      Konva.Filters['Blur']
    )
    expect(editor.board.activeShapes[0].node.attrs.filters[1]).toEqual(
      Konva.Filters['Invert']
    )
  })

  it('should remove filter from the shape', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 20
      }
    })

    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(1)
    expect(shape.filters.length).toBe(1)

    shape.removeFilter({ name: 'Blur' })
    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(0)
    expect(shape.filters.length).toBe(0)
  })

  it('should remove all filters from the shape', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 20
      }
    })

    shape.addFilter({
      name: 'Invert'
    })

    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(2)

    shape.removeFilter([{ name: 'Blur' }, { name: 'Invert' }])

    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(0)
    expect(shape.filters.length).toBe(0)
  })

  it('should undo and redo after adding filter', () => {
    console.warn = () => {}

    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 20
      }
    })

    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(1)

    editor.undo()
    expect(editor.board.activeShapes[0].node.attrs.filters?.length).toBe(
      undefined
    )

    editor.redo()
    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(1)
  })

  it('should undo and redo after removing filter', () => {
    console.warn = () => {}

    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 20
      }
    })

    shape.removeFilter({ name: 'Blur' })
    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(0)

    editor.undo()
    expect(editor.board.activeShapes[0].node.attrs.filters?.length).toBe(1)

    editor.redo()
    expect(editor.board.activeShapes[0].node.attrs.filters.length).toBe(0)
  })

  it('should work with remove filter on shapes without filter', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    expect(editor.board.activeShapes[0].node.attrs.filters?.length).toBe(
      undefined
    )

    shape.removeFilter({ name: 'Blur' })

    expect(editor.board.activeShapes[0].node.attrs.filters?.length).toBe(
      undefined
    )
    expect(shape.filters.length).toBe(0)
  })

  it('should update filters', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 20
      }
    })

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 15
      }
    })

    expect(shape.filters[0]).toMatchObject({
      name: 'Blur',
      options: {
        blurRadius: 15
      }
    })
  })

  it('should update filters when there are some filters', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter([
      {
        name: 'Blur',
        options: {
          blurRadius: 20
        }
      },
      {
        name: 'Invert'
      }
    ])

    shape.addFilter({
      name: 'Blur',
      options: {
        blurRadius: 15
      }
    })

    expect(shape.filters[1]).toMatchObject({
      name: 'Blur',
      options: {
        blurRadius: 15
      }
    })
  })

  it('should update custom filters when there are some filters', () => {
    const editor = createEditor()

    const shape = editor.shapes.circle.insert(shapeConfig)

    const customFn = (imageData: any) => {}

    shape.addFilter([
      {
        customFn
      },
      {
        name: 'Invert'
      }
    ])

    shape.addFilter({
      customFn
    })

    expect(shape.filters.length).toBe(2)
    expect(shape.filters[1]).toMatchObject({
      customFn
    })
  })

  it('should draw outside of the shape with padding', () => {
    const editor = createEditor()
    const rect = editor.shapes.rect.insert({ width: 100, height: 50 })
    const cache = jest.spyOn(rect.node, 'cache')

    rect.addFilter({ name: 'Blur', options: { blurRadius: 5 }, padding: 20 })
    expect(cache).toHaveBeenLastCalledWith({ offset: 20 })

    rect.addFilter({ name: 'Invert' })
    expect(cache).toHaveBeenLastCalledWith({ offset: 20 })
  })

  it('should keep the padding in the exported json', async () => {
    const editor = createEditor()
    editor.shapes.rect
      .insert({ width: 100, height: 50 })
      .addFilter({ name: 'Blur', padding: 20 })

    await editor.load(JSON.stringify(editor.export.toJson()))

    expect(editor.board.shapes[0].node.attrs.filterPadding).toBe(20)
  })

  it('should remove the padding with the last filter', () => {
    const editor = createEditor()
    const rect = editor.shapes.rect.insert({ width: 100, height: 50 })

    rect.addFilter({ name: 'Blur', padding: 20 })
    rect.removeFilter({ name: 'Blur' })

    expect(rect.node.getAttr('filterPadding')).toBeUndefined()
  })

  it.each<[string, Filters, object]>([
    [
      'Brightness',
      { name: 'Brightness', options: { brightness: 1.5 } },
      { brightness: 1.5 }
    ],
    [
      'Threshold',
      { name: 'Threshold', options: { threshold: 0.4 } },
      { threshold: 0.4 }
    ]
  ])('should save and load the %s filter', async (name, filter, options) => {
    const editor = createEditor()

    editor.shapes.circle.insert(shapeConfig).addFilter(filter)
    await editor.load(JSON.stringify(editor.export.toJson()))

    const [shape] = editor.board.shapes
    expect(shape.filters).toEqual([{ name }])
    expect(shape.node.attrs).toMatchObject(options)
  })

  it('should add and remove css filters', () => {
    const editor = createEditor()
    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter([{ css: 'blur(20px)' }, { css: 'sepia(0.5)' }])
    expect(shape.node.filters()).toEqual(['blur(20px)', 'sepia(0.5)'])
    expect(shape.filters).toEqual([
      { css: 'blur(20px)' },
      { css: 'sepia(0.5)' }
    ])

    shape.removeFilter({ css: 'blur(20px)' })
    expect(shape.node.filters()).toEqual(['sepia(0.5)'])
    expect(shape.filters).toEqual([{ css: 'sepia(0.5)' }])
  })

  it('should not add the same css filter again', () => {
    const editor = createEditor()
    const shape = editor.shapes.circle.insert(shapeConfig)

    shape.addFilter({ css: 'blur(20px)' })
    shape.addFilter({ css: 'blur(20px)' })

    expect(shape.node.filters()).toEqual(['blur(20px)'])
    expect(shape.filters).toEqual([{ css: 'blur(20px)' }])
  })

  it('should save and load css filters with the other filters', async () => {
    const editor = createEditor()
    editor.shapes.circle
      .insert(shapeConfig)
      .addFilter([{ name: 'Sepia' }, { css: 'blur(20px)' }, { name: 'Invert' }])

    await editor.load(JSON.stringify(editor.export.toJson()))

    const [shape] = editor.board.shapes
    expect(shape.node.filters()).toEqual([
      Konva.Filters.Sepia,
      'blur(20px)',
      Konva.Filters.Invert
    ])
    expect(shape.filters).toEqual([
      { name: 'Sepia' },
      { css: 'blur(20px)' },
      { name: 'Invert' }
    ])
  })
})
