import Konva from 'konva'

/**
 * Creates a copy of the node with its children. The event listeners are not
 * copied, because they belong to the original shape
 *
 * @returns The new node
 * @param node The node
 */
export function cloneNode<T extends Konva.Group | Konva.Shape>(node: T): T {
  const Node = node.constructor as new (attributes: Konva.NodeConfig) => T

  const attributes = Object.entries(node.getAttrs()).map(([key, value]) => [
    key,
    Array.isArray(value) ? [...value] : value
  ])

  const clone = new Node(Object.fromEntries(attributes))

  if (node instanceof Konva.Group && clone instanceof Konva.Group) {
    node.getChildren().forEach(child => clone.add(cloneNode(child)))
  }

  return clone
}
