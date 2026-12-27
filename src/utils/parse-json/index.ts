import type { JsonData, JsonNode } from '../../types'

const NUMERIC_ATTRIBUTES = [
  'x',
  'y',
  'width',
  'height',
  'scaleX',
  'scaleY',
  'offsetX',
  'offsetY',
  'skewX',
  'skewY',
  'rotation',
  'opacity'
]

/**
 * Parses the exported JSON and checks that it can be loaded
 *
 * @param source The JSON string or object. The object is copied
 * @returns The [[JsonData]]
 */
export function parseJson(source: string | JsonData): JsonData {
  const json: JsonData = JSON.parse(
    typeof source === 'string' ? source : JSON.stringify(source)
  )

  checkNode('The stage', json?.stage)
  checkNode('The layer', json.layer)
  checkNode('The background image', json.background?.image)
  checkNode('The background overlay', json.background.overlay)

  if (!Array.isArray(json.shapes)) {
    throw new Error('The JSON has no list of shapes')
  }

  json.shapes.forEach((shape, index) => checkShape(index + 1, shape))

  return json
}

/**
 * Checks the attributes of a shape and its children
 *
 * @param position The position of the shape in the list
 * @param shape The shape
 */
function checkShape(position: number, shape: JsonData['shapes'][0]) {
  checkNode(`Shape ${position}`, shape)

  if (shape.className === 'Image' && typeof shape.attrs.url !== 'string') {
    throw new Error(`Shape ${position} of the JSON has no url`)
  }

  if (shape.className === 'Label') {
    checkNode(`The tag of shape ${position}`, shape.children?.[0])
    checkNode(`The text of shape ${position}`, shape.children?.[1])
  }
}

/**
 * Checks the attributes of a node. A number that is `null` was not valid when
 * it was exported, so it is removed
 *
 * @param label The name of the node in the errors
 * @param node The node
 */
function checkNode(label: string, node?: JsonNode) {
  if (typeof node?.attrs !== 'object' || node.attrs === null) {
    throw new Error(`${label} of the JSON has no attributes`)
  }

  if (!Array.isArray(node.filters ?? [])) {
    throw new Error(`${label} of the JSON has no list of filters`)
  }

  const attributes: Record<string, unknown> = node.attrs

  NUMERIC_ATTRIBUTES.filter(name => name in attributes).forEach(name => {
    const value = attributes[name]

    if (value === null) {
      delete attributes[name]
      return
    }

    // the size of a text can be `auto`
    if (value !== 'auto' && !Number.isFinite(Number(value))) {
      throw new Error(`${label} of the JSON has an invalid ${name}`)
    }
  })
}
