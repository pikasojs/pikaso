import Konva from 'konva'

import { batchUpdates } from '.'

describe('Utils -> batchUpdates', () => {
  const createTransformer = () => {
    const nodes = [0, 100].map(
      x => new Konva.Rect({ x, width: 50, height: 50 })
    )
    const transformer = new Konva.Transformer({ nodes })

    new Konva.Layer().add(...nodes, transformer)

    return { nodes, transformer }
  }

  it('should return the value of the action', () => {
    expect(batchUpdates(() => 'value')).toBe('value')
  })

  it('should update the transformer after the action', () => {
    const { nodes, transformer } = createTransformer()

    batchUpdates(() => nodes[1].x(200))

    expect(transformer.findOne('.top-right')?.x()).toBe(250)
  })

  it('should update the transformer after an action that throws', () => {
    const { nodes, transformer } = createTransformer()

    expect(() =>
      batchUpdates(() => {
        nodes[1].x(200)
        throw new Error('failed')
      })
    ).toThrow('failed')

    expect(transformer.findOne('.top-right')?.x()).toBe(250)
  })
})
