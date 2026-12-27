import Konva from 'konva'

import { cacheNode } from '.'

describe('Utils -> cacheNode', () => {
  it('should cache the node with its filter padding', () => {
    const node = new Konva.Rect({ width: 10, height: 10, filterPadding: 5 })
    const cache = jest.spyOn(node, 'cache')

    cacheNode(node)

    expect(cache).toHaveBeenCalledWith({ offset: 5 })
    expect(node.isCached()).toBe(true)
  })
})
