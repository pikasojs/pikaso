import Konva from 'konva'

import type { TextConfig } from '../../types'

/**
 * Returns the current values of the attributes that are about to change
 *
 * @param node The text node
 * @param attributes The new attributes
 */
export function pickAttributes(
  node: Konva.Text,
  attributes: Partial<TextConfig>
): Partial<TextConfig> {
  const current = node.getAttrs()

  return Object.fromEntries(
    Object.keys(attributes).map(name => [name, current[name]])
  )
}
