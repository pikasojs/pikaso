import Konva from 'konva'

import { NODE_DELETED_ATTRIBUTE } from '../../constants'

import { Board } from '../../Board'
import { GroupModel } from '../../shape/models/GroupModel'
import { LabelModel } from '../../shape/models/LabelModel'
import { TextModel } from '../../shape/models/TextModel'
import { emitTextChange } from '../emit-text-change'

import type { HistoryState } from '../../types'

/**
 * Emits the shape, group and label events of an undone or redone step
 *
 * @param board The [[Board]]
 * @param states The states of the step
 */
export function emitHistoryChanges(board: Board, states: HistoryState[]) {
  const toggled = new Set(
    states
      .filter(({ before }) => NODE_DELETED_ATTRIBUTE in before.attributes)
      .map(({ node }) => node)
  )

  const moved = states.filter(
    ({ before, after }) => before.parent !== after.parent
  )

  const texts = new Set(
    states
      .filter(({ before }) => 'text' in before.attributes)
      .map(({ node }) => node)
  )

  board.shapes
    .filter(({ node }) => toggled.has(node))
    .forEach(shape => {
      board.events.emit(shape.isDeleted ? 'shape:delete' : 'shape:undelete', {
        shapes: [shape]
      })

      if (shape instanceof GroupModel) {
        board.events.emit(shape.isDeleted ? 'group:delete' : 'group:undelete', {
          data: {
            groupName: shape.name
          }
        })
      }
    })

  new Set(
    moved.flatMap(({ before, after }) => [before.parent, after.parent])
  ).forEach(container => {
    if (!(container instanceof Konva.Group)) {
      return
    }

    const nodes = new Set(
      moved
        .filter(({ before, after }) =>
          [before.parent, after.parent].includes(container)
        )
        .map(({ node }) => node)
    )

    const shapes = board.shapes.filter(({ node }) => nodes.has(node))
    const isAttached = shapes.some(({ node }) => node.getParent() === container)

    board.events.emit(isAttached ? 'group:attach' : 'group:detach', {
      shapes,
      data: {
        groupName: container.name()
      }
    })
  })

  board.shapes.forEach(shape => {
    if (
      (shape instanceof LabelModel || shape instanceof TextModel) &&
      texts.has(shape.textNode)
    ) {
      emitTextChange(board, shape)
    }
  })
}
