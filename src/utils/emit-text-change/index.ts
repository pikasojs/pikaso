import { Board } from '../../Board'

import type { LabelModel } from '../../shape/models/LabelModel'
import type { TextModel } from '../../shape/models/TextModel'

/**
 * Emits the event of a text or a label that has a new text
 *
 * @param board The [[Board]]
 * @param shape The text or the label
 */
export function emitTextChange(board: Board, shape: LabelModel | TextModel) {
  const name = shape.type === 'label' ? 'label:update-text' : 'text:update-text'

  board.events.emit(name, {
    shapes: [shape],
    data: {
      text: shape.textNode.text()
    }
  })
}
