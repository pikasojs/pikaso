import { Board } from '../../Board'
import { LabelModel } from '../../shape/models/LabelModel'

import type { TextModel } from '../../shape/models/TextModel'

/**
 * Emits the event of a text or a label that has a new text
 *
 * @param board The [[Board]]
 * @param shape The text or the label
 */
export function emitTextChange(board: Board, shape: LabelModel | TextModel) {
  const data = { text: shape.textNode.text() }

  if (shape instanceof LabelModel) {
    board.events.emit('label:update-text', { shapes: [shape], data })
    return
  }

  board.events.emit('text:update-text', { shapes: [shape], data })
}
