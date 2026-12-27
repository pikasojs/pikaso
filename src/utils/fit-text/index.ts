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
  const fit = () => {
    const attributes: TextConfig = node.getAttrs()

    if (!attributes.maxFontSize) {
      return
    }

    node.fontSize(getFontSize(attributes).fontSize)
  }

  // attributes that change together are fitted once, after the last one
  node.on(ATTRIBUTES.map(name => `${name}Change`).join(' '), () =>
    Konva.Node._runAfterUpdateBatch(fit)
  )

  fit()
}
