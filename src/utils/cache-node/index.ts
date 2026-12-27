import Konva from 'konva'

/**
 * Caches the node, so its filters can be drawn. The `filterPadding` attribute
 * lets the filters draw outside of the node
 *
 * @param node The node
 */
export function cacheNode(node: Konva.Node) {
  const padding = node.getAttr('filterPadding')

  node.cache(padding ? { offset: padding } : undefined)
}
