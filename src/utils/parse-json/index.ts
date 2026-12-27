import { JSON_VERSION, SHAPE_TYPES } from '../../constants'
import { isFilterName } from '../is-filter-name'
import { isTextPart } from '../is-text-part'
import { upgradeJson } from '../upgrade-json'

import type { JsonData, JsonNode, JsonShape } from '../../types'

const IMAGE_ATTRIBUTES = ['url', 'fillPatternImage']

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
  'opacity',
  'maxFontSize',
  'minFontSize'
]

/**
 * Parses the exported JSON and checks that it can be loaded. A JSON of v3 is
 * converted to the current version
 *
 * @param source The JSON string or object. The object is copied
 * @returns The [[JsonData]] with the urls of all images
 */
export function parseJson(source: string | JsonData): JsonData {
  const json: JsonData = JSON.parse(
    typeof source === 'string' ? source : JSON.stringify(source)
  )
  const isCurrent = Number(json?.version) === JSON_VERSION

  if (Number(json?.version) > JSON_VERSION) {
    throw new Error('The JSON was exported by a newer version of Pikaso')
  }

  checkNode('The stage', json?.stage)
  checkNode('The layer', json.layer)
  checkNode('The background image', json.background?.image)
  checkNode('The background overlay', json.background.overlay)

  if (!Array.isArray(json.shapes)) {
    throw new Error('The JSON has no list of shapes')
  }

  json.shapes.forEach((shape, index) => checkNode(`Shape ${index + 1}`, shape))

  const current = isCurrent ? json : upgradeJson(json)
  const { background, images, shapes } = current

  checkState('The background image', background.image)
  checkState('The background overlay', background.overlay)
  setImageUrls('The background image', background.image, images)
  setImageUrls('The background overlay', background.overlay, images)

  shapes.forEach((shape, index) => {
    shape.type ??= SHAPE_TYPES.get(shape.className)

    if (!shape.type && isCurrent) {
      throw new Error(`Shape ${index + 1} of the JSON has no type`)
    }

    checkShape(index + 1, shape, current)
  })

  // only a JSON of v3 has shapes without a type, and v3 ignores them
  return { ...current, shapes: shapes.filter(({ type }) => type) }
}

/**
 * Checks the filters, the images, the group and the children of a shape
 *
 * @param position The position of the shape in the list
 * @param shape The shape
 * @param json The [[JsonData]]
 */
function checkShape(
  position: number,
  shape: JsonShape,
  { images, shapes }: JsonData
) {
  const label = `Shape ${position}`
  const { type, className, attrs, children, group } = shape

  checkState(label, shape)
  setImageUrls(label, shape, images)

  if (typeof className !== 'string') {
    throw new Error(`${label} of the JSON has no className`)
  }

  if (className === 'Text') {
    checkStyles(label, shape)
  }

  if (className === 'Image' && !attrs.url) {
    throw new Error(`${label} of the JSON has no url`)
  }

  if (
    typeof (group ?? '') !== 'string' &&
    shapes[Number(group)]?.type !== 'group'
  ) {
    throw new Error(`${label} of the JSON has an unknown group`)
  }

  if (type === 'label') {
    const [tag, text] = Array.isArray(children) ? children : []

    checkNode(`The tag of shape ${position}`, tag)
    checkNode(`The text of shape ${position}`, text)
    checkStyles(`The text of shape ${position}`, text)
    setImageUrls(`The tag of shape ${position}`, tag, images)
    setImageUrls(`The text of shape ${position}`, text, images)
  }
}

/**
 * Checks the filters, the order and the selectable state of a node
 *
 * @param label The name of the node in the errors
 * @param node The node
 */
function checkState(
  label: string,
  { filters, selectable, zIndex }: Omit<JsonShape, 'attrs'>
) {
  const unknown = (filters ?? []).find(name => !isFilterName(name))

  if (unknown !== undefined) {
    throw new Error(`${label} of the JSON has an unknown filter: ${unknown}`)
  }

  if (!Number.isFinite(Number(zIndex ?? 0))) {
    throw new Error(`${label} of the JSON has an invalid zIndex`)
  }

  if (typeof (selectable ?? true) !== 'boolean') {
    throw new Error(`${label} of the JSON has an invalid selectable`)
  }
}

/**
 * Replaces the positions of the embedded images with their urls
 *
 * @param label The name of the node in the errors
 * @param node The node
 * @param images The embedded images
 */
function setImageUrls(
  label: string,
  { attrs }: JsonNode,
  images: string[] = []
) {
  const attributes: Record<string, unknown> = attrs

  IMAGE_ATTRIBUTES.forEach(name => {
    const url = attributes[name]

    if (typeof url !== 'number') {
      return
    }

    if (typeof images[url] !== 'string') {
      throw new Error(`${label} of the JSON has no ${name}`)
    }

    attributes[name] = images[url]
  })
}

/**
 * Checks the parts of a text that have their own style
 *
 * @param label The name of the node in the error
 * @param node The node of the text
 */
function checkStyles(label: string, { attrs }: JsonNode) {
  const { styles = [] }: Record<string, unknown> = attrs

  if (!Array.isArray(styles) || !styles.every(isTextPart)) {
    throw new Error(`${label} of the JSON has invalid styles`)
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
