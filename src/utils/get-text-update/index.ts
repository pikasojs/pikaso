import Konva from 'konva'

import type { TextConfig } from '../../types'

/**
 * Returns the attributes that update a text. Another text does not keep the
 * styles of the old parts
 *
 * @param node The text node
 * @param attributes The list of attributes
 */
export function getTextUpdate(
  node: Konva.Text,
  attributes: Partial<TextConfig>
): Partial<TextConfig> {
  const { text = node.text() } = attributes

  return {
    ...(text !== node.text() && { styles: undefined }),
    ...attributes
  }
}
