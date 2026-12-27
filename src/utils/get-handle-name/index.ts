import Konva from 'konva'

/**
 * Returns the name of a handle, such as `top-left` or `rotater`
 *
 * @param handle The handle of the transformer
 */
export function getHandleName(handle: Konva.Node) {
  return handle.name().split(' ')[0]
}
