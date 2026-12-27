import { createEditor } from '../../../jest/utils/create-editor'

describe('Rotation', () => {
  const shapeConfig = {
    x: 100,
    y: 100,
    width: 100,
    height: 50
  }

  it('should not rotate the stage after transformation', () => {
    const editor = createEditor()

    editor.rotation.transform(30)

    expect(editor.board.stage.rotation()).toBe(0)
  })

  it('should rotate and transform the board with its shapes', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('1200x720')
    editor.shapes.rect.insert(shapeConfig)

    editor.rotation.transform(30)

    editor.board.activeShapes.forEach(shape => {
      expect(shape.node.rotation()).toBe(30)
      expect(shape.node.x()).not.toBe(shapeConfig.x)
      expect(shape.node.y()).not.toBe(shapeConfig.y)
      expect(shape.node.width()).toBe(shapeConfig.width)
      expect(shape.node.height()).toBe(shapeConfig.height)
      expect(shape.node.scaleX()).not.toBe(1)
      expect(shape.node.scaleY()).not.toBe(1)
    })
  })

  it('should spin the board with its shapes', async () => {
    const editor = createEditor()

    await editor.loadFromUrl('1200x720')
    editor.shapes.rect.insert(shapeConfig)

    editor.rotation.straighten(30)

    editor.board.activeShapes.forEach(shape => {
      expect(shape.node.rotation()).toBe(30)
      expect(shape.node.x()).not.toBe(shapeConfig.x)
      expect(shape.node.y()).not.toBe(shapeConfig.y)
      expect(shape.node.width()).toBe(shapeConfig.width)
      expect(shape.node.height()).toBe(shapeConfig.height)
    })
  })

  it('should add the rotation of the board to the shape', () => {
    const editor = createEditor()
    const rect = editor.shapes.rect.insert({ ...shapeConfig, rotation: 45 })

    editor.rotation.transform(30)
    expect(rect.node.rotation()).toBe(75)

    editor.rotation.transform(10)
    expect(rect.node.rotation()).toBe(55)
  })

  it('should add the straightened angle to the shape', () => {
    const editor = createEditor()
    const rect = editor.shapes.rect.insert({ ...shapeConfig, rotation: 45 })

    editor.rotation.straighten(30)
    expect(rect.node.rotation()).toBe(75)

    editor.rotation.straighten(10)
    expect(rect.node.rotation()).toBe(55)
  })

  it('should keep the background image flipped', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('1200x720')
    const { image } = editor.board.background

    editor.flip.horizontal()
    editor.rotation.transform(0)

    expect(image.scaleX()).toBe(-1)
    expect(image.node.getClientRect()).toMatchObject({ x: 0, width: 1200 })
  })

  it('should rotate from the new position after cropping', async () => {
    const editor = createEditor()
    await editor.loadFromUrl('1200x720')
    const rect = editor.shapes.rect.insert(shapeConfig)

    editor.rotation.transform(30)
    await editor.cropper.crop({ rect: { x: 0, y: 0, width: 600, height: 360 } })
    const position = rect.node.position()

    editor.rotation.transform(0)

    expect(rect.x()).toBeCloseTo(position.x)
    expect(rect.y()).toBeCloseTo(position.y)
  })

  it('should keep the shapes that changed on the rotated board', () => {
    const editor = createEditor()
    const moved = editor.shapes.rect.insert(shapeConfig)

    editor.rotation.transform(30)
    moved.update({ x: 400, y: 300, scaleX: 2 })
    const inserted = editor.shapes.rect.insert(shapeConfig)

    editor.rotation.transform(30)

    expect(moved.x()).toBeCloseTo(400)
    expect(moved.y()).toBeCloseTo(300)
    expect(moved.scaleX()).toBeCloseTo(2)
    expect(inserted.x()).toBeCloseTo(shapeConfig.x)
    expect(inserted.y()).toBeCloseTo(shapeConfig.y)
  })

  it.each(['transform', 'straighten'] as const)(
    'should %s the hidden shapes with the board',
    action => {
      const editor = createEditor()
      const rect = editor.shapes.rect.insert(shapeConfig)
      const hidden = editor.shapes.rect.insert(shapeConfig)
      hidden.hide()

      editor.rotation[action](30)
      hidden.show()

      expect(hidden.node.getClientRect()).toEqual(rect.node.getClientRect())
      expect(hidden.node.rotation()).toBe(30)
    }
  )
})
