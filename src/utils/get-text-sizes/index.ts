import Konva from 'konva'

import { omit } from '../omit'

/**
 * The attributes of a text and a tag that are lengths
 */
const SIZES = [
  'width',
  'height',
  'padding',
  'fontSize',
  'maxFontSize',
  'minFontSize',
  'letterSpacing',
  'underlineOffset',
  'strokeWidth',
  'dash',
  'dashOffset',
  'shadowBlur',
  'shadowOffsetX',
  'shadowOffsetY',
  'cornerRadius',
  'pointerWidth',
  'pointerHeight',
  ...['fill', 'stroke'].flatMap(name =>
    ['StartPointX', 'StartPointY', 'EndPointX', 'EndPointY'].map(
      point => `${name}LinearGradient${point}`
    )
  ),
  'fillRadialGradientStartPointX',
  'fillRadialGradientStartPointY',
  'fillRadialGradientEndPointX',
  'fillRadialGradientEndPointY',
  'fillRadialGradientStartRadius',
  'fillRadialGradientEndRadius'
]

/**
 * Returns all sizes of the node multiplied by a ratio. Sizes that are not set,
 * such as the width of a text that follows its letters, stay unset
 *
 * @param node The text or the tag
 * @param ratio The ratio
 */
export function getTextSizes(
  node: Konva.Text | Konva.Tag,
  ratio: number
): Konva.ShapeConfig {
  const attributes: Konva.ShapeConfig = {
    ...(node instanceof Konva.Text && { fontSize: node.fontSize() }),
    ...(node.hasStroke() && { strokeWidth: node.strokeWidth() }),
    ...node.getAttrs()
  }
  const sizes = Object.fromEntries(
    SIZES.map(name => [name, attributes[name]])
      .filter(([, size]) => typeof size === 'number' || Array.isArray(size))
      .map(([name, size]) => [
        name,
        Array.isArray(size) ? size.map(value => value * ratio) : size * ratio
      ])
  )

  return node.strokeScaleEnabled()
    ? sizes
    : omit(sizes, ['strokeWidth', 'dash', 'dashOffset'])
}
