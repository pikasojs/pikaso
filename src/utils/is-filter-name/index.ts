import Konva from 'konva'

/**
 * Checks whether the name belongs to a filter of Konva or is a CSS filter,
 * such as `blur(20px)`
 *
 * @param name The name of the filter
 */
export function isFilterName(name: string) {
  return Object.keys(Konva.Filters).includes(name) || String(name).includes('(')
}
