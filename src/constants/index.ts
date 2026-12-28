/**
 * The attribute of a deleted node
 */
export const NODE_DELETED_ATTRIBUTE = '__deleted__'

/**
 * The attribute with the list of the [[Filters]] of a node
 */
export const NODE_FILTERS_ATTRIBUTE = '__filters__'

/**
 * The attribute of a node that is not a part of the design, such as a guide
 * line. It is not exported
 */
export const NODE_OVERLAY_ATTRIBUTE = '__overlay__'

export const JSON_VERSION = 4

export const CORNER_ANCHORS = [
  'top-left',
  'top-right',
  'bottom-left',
  'bottom-right'
]

export const TEXT_ANCHORS = [...CORNER_ANCHORS, 'middle-left', 'middle-right']

export const TRANSFORMER_ANCHORS = [
  ...TEXT_ANCHORS,
  'top-center',
  'bottom-center'
]

/**
 * The types of the shapes whose JSON object has no type
 */
export const SHAPE_TYPES = new Map([
  ['Arrow', 'arrow'],
  ['Circle', 'circle'],
  ['Ellipse', 'ellipse'],
  ['Group', 'group'],
  ['Image', 'image'],
  ['Label', 'label'],
  ['Line', 'line'],
  ['Path', 'svg'],
  ['Rect', 'rect'],
  ['RegularPolygon', 'polygon'],
  ['Text', 'text']
])
