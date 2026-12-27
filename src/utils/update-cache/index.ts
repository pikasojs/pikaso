import Konva from 'konva'

import { cacheNode } from '../cache-node'

/**
 * Caches the node and its groups again if they have filters, since Konva draws
 * the filters once and keeps the result
 *
 * @param node The changed node
 */
export function updateCache(node: Konva.Node) {
  node
    .findAncestors((ancestor: Konva.Node) => ancestor.isCached(), true)
    .forEach(ancestor => cacheNode(ancestor))
}
