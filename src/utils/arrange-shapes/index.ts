import Konva from 'konva'

import { NODE_DELETED_ATTRIBUTE, NODE_OVERLAY_ATTRIBUTE } from '../../constants'
import { moveAbove } from '../move-above'

import type { Board } from '../../Board'
import type { ShapeModel } from '../../shape/ShapeModel'
import type { Arrangement } from '../../types'

/**
 * Changes the order of the given shapes among the shapes of the same group or
 * board. The shapes keep their own order, and the background stays at the back
 *
 * @param board The [[Board]]
 * @param shapes The list of the [[ShapeModel | Shapes]]
 * @param arrangement The new place of the shapes
 */
export function arrangeShapes(
  board: Board,
  shapes: ShapeModel[],
  arrangement: Arrangement
) {
  const nodes = shapes.map(({ node }) => node)
  const selected = new Set<Konva.Node>(nodes)
  const parents = new Set(nodes.map(node => node.getParent()))

  board.history.create(nodes, () =>
    parents.forEach(parent => {
      const siblings = getSiblings(board, parent?.children ?? [])
      const order = getOrder(siblings, selected, arrangement)

      if (order.every((node, index) => node === siblings[index])) {
        return
      }

      const lowest = siblings[0].zIndex()

      order.forEach((node, index) => {
        if (!selected.has(node)) {
          return
        }

        if (index === 0) {
          node.zIndex(lowest)
          return
        }

        moveAbove(node, order[index - 1])
      })
    })
  )

  if (board.selection.isVisible) {
    board.selection.reselect()
  }
}

/**
 * Returns the nodes that have an order, from back to front
 *
 * @param board The [[Board]]
 * @param nodes The nodes of a group or the board
 */
function getSiblings(board: Board, nodes: Konva.Node[]) {
  const background: Konva.Node[] = board.background.nodes

  return nodes.filter(
    node =>
      !node.getAttr(NODE_OVERLAY_ATTRIBUTE) &&
      !node.getAttr(NODE_DELETED_ATTRIBUTE) &&
      !background.includes(node)
  )
}

/**
 * Returns the new order of the nodes, from back to front
 *
 * @param nodes The nodes in their current order
 * @param selected The nodes to move
 * @param arrangement The new place of the selected nodes
 */
function getOrder(
  nodes: Konva.Node[],
  selected: Set<Konva.Node>,
  arrangement: Arrangement
): Konva.Node[] {
  const isUpward = arrangement === 'front' || arrangement === 'forward'
  const isStep = arrangement === 'forward' || arrangement === 'backward'

  // the nodes that are closest to the new place go first
  const list = isUpward ? [...nodes].reverse() : nodes
  const order = isStep
    ? moveOneStep(list, selected)
    : [
        ...list.filter(node => selected.has(node)),
        ...list.filter(node => !selected.has(node))
      ]

  return isUpward ? order.reverse() : order
}

/**
 * Moves the selected nodes one place to the start of the list. A selected node
 * does not pass another one
 *
 * @param nodes The list of the nodes
 * @param selected The nodes to move
 */
function moveOneStep(nodes: Konva.Node[], selected: Set<Konva.Node>) {
  const order: Konva.Node[] = []

  nodes.forEach(node => {
    const previous = order[order.length - 1]
    const canMove = previous && selected.has(node) && !selected.has(previous)

    order.splice(canMove ? -1 : order.length, 0, node)
  })

  return order
}
