import Konva from 'konva'

import { CORNER_ANCHORS, TRANSFORMER_ANCHORS } from '../../constants'

import type { Dimensions, Nullable } from '../../types'

/**
 * The sizes in proportion to a corner
 */
const BUTTON_SIZE = 13 / 6
const BAR_THICKNESS = 0.5
const BAR_LENGTH = 1.5
const SHORTEST_BAR_LENGTH = 0.6

/**
 * Returns the size of a handle. The sides have bars, and the rotate button is
 * larger than the corners. The bar of a short side has no size if the corners
 * can do the same
 *
 * @param transformer The transformer
 * @param name The name of the handle
 */
export function getHandleSize(
  transformer: Konva.Transformer,
  name: string
): Nullable<Dimensions> {
  const size = transformer.anchorSize()

  if (name === 'rotater') {
    return { width: size * BUTTON_SIZE, height: size * BUTTON_SIZE }
  }

  if (CORNER_ANCHORS.includes(name)) {
    return { width: size, height: size }
  }

  const isHorizontal = name.endsWith('center')
  const side = isHorizontal ? transformer.width() : transformer.height()
  const space = side + transformer.padding() * 2 - size * 2

  const shortest = size * SHORTEST_BAR_LENGTH
  const hasAllHandles =
    transformer.enabledAnchors().length === TRANSFORMER_ANCHORS.length

  if (space < shortest && hasAllHandles) {
    return null
  }

  const length = Math.max(shortest, Math.min(size * BAR_LENGTH, space))
  const thickness = size * BAR_THICKNESS

  return isHorizontal
    ? { width: length, height: thickness }
    : { width: thickness, height: length }
}
