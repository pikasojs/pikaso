import Konva from 'konva'

/**
 * Moves a node to another container without changing how it looks on the board
 *
 * @param node The node
 * @param container The new parent of the node
 */
export function moveToContainer(
  node: Konva.Group | Konva.Shape,
  container: Konva.Container
) {
  const current = node.getParent()?.getAbsoluteTransform().copy()
  const next = container.getAbsoluteTransform().copy()

  node.moveTo(container)

  if (
    !current ||
    current
      .getMatrix()
      .every((value, index) => value === next.getMatrix()[index])
  ) {
    return
  }

  const transform = next
    .invert()
    .multiply(current)
    .multiply(node.getTransform().copy())
    .translate(node.offsetX(), node.offsetY())

  node.setAttrs(transform.decompose())
}
