import { getTextUpdate } from '../get-text-update'

import type { Board } from '../../Board'
import type { LabelModel } from '../../shape/models/LabelModel'
import type { TextModel } from '../../shape/models/TextModel'
import type { TextConfig } from '../../types'

/**
 * Updates the attributes of a text as one step of the history
 *
 * @param board The [[Board]]
 * @param shape The text or the label
 * @param attributes The list of attributes
 */
export function updateText(
  board: Board,
  { textNode }: LabelModel | TextModel,
  attributes: Partial<TextConfig>
) {
  board.history.create(textNode, () =>
    textNode.setAttrs(getTextUpdate(textNode, attributes))
  )

  board.selection.updateMeasurement()
}
