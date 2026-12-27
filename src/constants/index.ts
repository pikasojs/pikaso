export const NODE_DELETED_ATTRIBUTE = '__deleted__'

export const NODE_FILTERS_ATTRIBUTE = '__filters__'

export const NODE_OVERLAY_ATTRIBUTE = '__overlay__'

export const JSON_VERSION = 4

export const LABEL_TRANSFORMER = {
  centeredScaling: false,
  enabledAnchors: ['middle-left', 'middle-right']
}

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
