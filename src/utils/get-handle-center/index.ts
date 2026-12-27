import Konva from 'konva'

import { clipPoints } from '../clip-points'
import { convertDegreeToRadian } from '../degree-to-radian'
import { getCorners } from '../get-corners'
import { getHandleName } from '../get-handle-name'
import { getVisiblePoint } from '../get-visible-point'

import type { Dimensions, Point } from '../../types'

/**
 * Returns the center of a handle in the transformer. The canvas ends at the
 * edge of the board, so a handle that would be cut off moves inside, to the
 * nearest visible point of the box. It stays outside if the whole box is there
 *
 * @param transformer The transformer
 * @param handle The handle
 * @param margin The distance to the edge of the board
 */
export function getHandleCenter(
  transformer: Konva.Transformer,
  handle: Konva.Rect,
  margin: number
): Point {
  const name = getHandleName(handle)
  const transform = transformer.getAbsoluteTransform()
  const inverted = transform.copy().invert()
  const padding = transformer.padding()

  const box = {
    x: -padding,
    y: -padding,
    width: transformer.width() + padding * 2,
    height: transformer.height() + padding * 2
  }
  const corners = getCorners(box).map(corner => transform.point(corner))
  const board = {
    x: 0,
    y: 0,
    width: transformer.getStage()?.width() ?? 0,
    height: transformer.getStage()?.height() ?? 0
  }

  const size = getRotatedSize(handle, transformer.rotation())
  const area = {
    x: size.width / 2 + margin,
    y: size.height / 2 + margin,
    width: board.width - size.width - margin * 2,
    height: board.height - size.height - margin * 2
  }

  const getSidePoint = (name: string, area: Point & Dimensions) => {
    const line = getLine(name, box).map(point => transform.point(point))

    return inverted.point(getVisiblePoint(line, corners, area))
  }

  if (name !== 'rotater') {
    return getSidePoint(name, area)
  }

  if (clipPoints(corners, board).length === 0) {
    return handle.position()
  }

  const offset = transformer.rotateAnchorOffset()
  const isInside = offset < 0 && transformer.rotateAnchorAngle() === 180
  const side = getSidePoint('bottom-center', board)

  // inside of the box, the button follows the visible part of the side
  const center = isInside
    ? { x: side.x, y: side.y + offset }
    : handle.position()

  return inverted.point(
    getVisiblePoint([transform.point(center)], getCorners(area), area)
  )
}

/**
 * Returns the size of the space that a rotated handle needs
 *
 * @param handle The handle
 * @param rotation The rotation in degrees
 */
function getRotatedSize(handle: Konva.Rect, rotation: number): Dimensions {
  const { width, height } = handle.size()
  const angle = convertDegreeToRadian(rotation)
  const cos = Math.abs(Math.cos(angle))
  const sin = Math.abs(Math.sin(angle))

  return {
    width: width * cos + height * sin,
    height: width * sin + height * cos
  }
}

/**
 * Returns the ends of the side that a bar belongs to, or the point of a corner
 *
 * @param name The name of the handle
 * @param box The box of the transformer
 */
function getLine(
  name: string,
  { x, y, width, height }: Point & Dimensions
): Point[] {
  const [vertical, horizontal] = name.split('-')
  const positions: Record<string, number[]> = {
    left: [x],
    center: [x, x + width],
    right: [x + width],
    top: [y],
    middle: [y, y + height],
    bottom: [y + height]
  }

  return positions[horizontal].flatMap(x =>
    positions[vertical].map(y => ({ x, y }))
  )
}
