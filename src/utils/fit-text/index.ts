import Konva from 'konva'

import { getFontSize } from '../get-font-size'

import type { TextConfig } from '../../types'

const ATTRIBUTES = [
  'text',
  'width',
  'height',
  'padding',
  'wrap',
  'align',
  'direction',
  'lineHeight',
  'letterSpacing',
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontVariant',
  'maxFontSize',
  'minFontSize'
]

/**
 * Keeps the text in its box while it has `maxFontSize`. The font size follows
 * every change of the text and its box
 *
 * @param node The text node
 */
export function fitText(node: Konva.Text) {
  let isUpdating = false

  const isFitted = () => Number(node.getAttrs().maxFontSize) > 0

  const fit = () => {
    if (!isFitted()) {
      return
    }

    const attributes: TextConfig = node.getAttrs()
    const { fontSize } = getFontSize(attributes)

    isUpdating = true
    node.fontSize(fontSize)
    isUpdating = false
  }

  node.on(ATTRIBUTES.map(name => `${name}Change`).join(' '), () => {
    if (isUpdating || !isFitted()) {
      return
    }

    // attributes that change together are fitted once, after the last one
    // shortcut: a private method of Konva, use a public one once it has that
    Konva.Node._runAfterUpdateBatch(fit)
  })

  fit()
}
