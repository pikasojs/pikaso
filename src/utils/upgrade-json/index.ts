import { JSON_VERSION } from '../../constants'
import { isFilterName } from '../is-filter-name'

import type { JsonData, JsonNode } from '../../types'

/**
 * Converts a JSON of Pikaso v3 to the current version
 *
 * @param json The [[JsonData]]
 */
export function upgradeJson(json: JsonData): JsonData {
  const { image, overlay } = json.background

  return {
    ...json,
    version: JSON_VERSION,
    background: {
      image: removePosition(removeUnknownFilters(image)),
      overlay: removePosition(removeUnknownFilters(overlay))
    },
    shapes: json.shapes.map(shape => ({
      ...removeUnknownFilters(shape),
      group: shape.group ? String(shape.group) : undefined
    }))
  }
}

/**
 * Removes the filters that v3 ignores
 *
 * @param node The node
 */
function removeUnknownFilters<T extends JsonNode>(node: T): T {
  return { ...node, filters: (node.filters ?? []).filter(isFilterName) }
}

/**
 * Removes the position of a background node, because v3 always loads it below
 * the shapes
 *
 * @param node The background node
 */
function removePosition<T extends JsonData['background']['image']>(node: T): T {
  return { ...node, zIndex: undefined }
}
