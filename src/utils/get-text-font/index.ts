import Konva from 'konva'

/**
 * Returns the CSS font of the text with another font style
 *
 * @param node The text node
 * @param fontStyle The font style, the one of the text by default
 */
export function getTextFont(node: Konva.Text, fontStyle = node.fontStyle()) {
  // the font of Konva starts with the font style
  return `${fontStyle}${node._getContextFont().slice(node.fontStyle().length)}`
}
