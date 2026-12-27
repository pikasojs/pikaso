import Konva from 'konva'

import { createEditor } from '../../jest/utils/create-editor'

import { AngleTag } from '.'

describe('AngleTag', () => {
  const createTag = (x = 100, y = 100) => {
    const { board } = createEditor()
    board.stage.setPointersPositions({ clientX: x, clientY: y })

    const tag = new AngleTag(board)
    const getLabel = () => board.layer.findOne<Konva.Label>('Label')

    return { board, tag, getLabel }
  }

  it.each([
    [45.4, '45°'],
    [180, '180°'],
    [-180, '180°'],
    [270, '-90°'],
    [-200, '160°'],
    [359.8, '0°']
  ])('should show the rotation of %d degrees as %s', (rotation, text) => {
    const { tag, getLabel } = createTag()

    tag.show(rotation)

    expect(getLabel()?.getText().text()).toBe(text)
  })

  it('should be next to the pointer', () => {
    const { tag, getLabel } = createTag(200, 300)

    tag.show(10)

    expect(getLabel()?.getAbsolutePosition()).toEqual({ x: 218, y: 314 })
  })

  it('should stay on the board', () => {
    const { board, tag, getLabel } = createTag(1279, 719)

    tag.show(10)

    const { x, y, width, height } = getLabel()!.getClientRect()
    expect(x + width).toBeLessThanOrEqual(board.stage.width())
    expect(y + height).toBeLessThanOrEqual(board.stage.height())
  })

  it('should have the same size at any zoom', () => {
    const { board, tag, getLabel } = createTag()
    board.zoom.to(2)

    tag.show(10)

    expect(getLabel()?.getAbsoluteScale()).toEqual({ x: 1, y: 1 })
  })

  it('should be removed', () => {
    const { tag, getLabel } = createTag()

    tag.show(10)
    tag.show(20)
    tag.hide()

    expect(getLabel()).toBeUndefined()
  })
})
