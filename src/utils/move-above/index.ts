import Konva from 'konva'

/**
 * Moves the node directly above one of its siblings
 *
 * @param node The node
 * @param sibling The node that is below it afterwards
 */
export function moveAbove(node: Konva.Node, sibling: Konva.Node) {
  const index = sibling.zIndex()

  node.zIndex(index < node.zIndex() ? index + 1 : index)
}
