import Konva from 'konva'

import {
  CORNER_ANCHORS,
  TEXT_ANCHORS,
  TRANSFORMER_ANCHORS
} from '../../constants'
import { isTextShape } from '../is-text-shape'

import type { ShapeModel } from '../../shape/ShapeModel'

/**
 * Returns the options of the transformer for the selected shapes. It has the
 * handles that all of the shapes allow
 *
 * @param shapes The selected shapes
 * @param settings The transformer settings of the board
 */
export function getTransformerConfig(
  shapes: ShapeModel[],
  settings: Konva.TransformerConfig
): Konva.TransformerConfig {
  const config = shapes.reduce(
    (attributes, shape) => ({
      ...attributes,
      ...(isResizedAsText(shape) && {
        centeredScaling: false,
        keepRatio: true
      }),
      ...shape.config.transformer
    }),
    settings
  )

  return {
    ...config,
    enabledAnchors: TRANSFORMER_ANCHORS.filter(anchor =>
      shapes.every(shape =>
        getAnchors(shape, shapes.length, settings).includes(anchor)
      )
    )
  }
}

/**
 * Returns the handles of a shape
 *
 * @param shape The shape
 * @param count The number of the selected shapes
 * @param settings The transformer settings of the board
 */
function getAnchors(
  shape: ShapeModel,
  count: number,
  settings: Konva.TransformerConfig
) {
  if (shape.node.isCached()) {
    return []
  }

  const { enabledAnchors } = shape.config.transformer ?? {}
  const anchors =
    enabledAnchors ?? settings.enabledAnchors ?? TRANSFORMER_ANCHORS

  if (!isResizedAsText(shape)) {
    return anchors
  }

  // a text that wraps does not follow the sizes of the other shapes
  if (count > 1) {
    return anchors.filter(anchor => CORNER_ANCHORS.includes(anchor))
  }

  return (
    enabledAnchors ?? anchors.filter(anchor => TEXT_ANCHORS.includes(anchor))
  )
}

/**
 * Checks whether the shape has the handles of a text. A text that scales like a
 * picture has all handles
 *
 * @param shape The shape
 */
function isResizedAsText(shape: ShapeModel) {
  return (
    isTextShape(shape) &&
    (shape.type === 'label' || shape.config.keepScale !== false)
  )
}
