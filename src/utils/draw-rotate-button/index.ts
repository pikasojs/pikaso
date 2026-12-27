import Konva from 'konva'

import type { Context } from 'konva/lib/Context'

import { getContrastColor } from '../get-contrast-color'

const TIP_ANGLE = -Math.PI * 0.28

/**
 * Draws a round button with an arrow that turns around its center
 *
 * @param context The context of the canvas
 * @param button The handle of the transformer that rotates the shapes
 */
export function drawRotateButton(context: Context, button: Konva.Shape) {
  const size = button.width()
  const center = size / 2
  const radius = size * 0.23
  const color = getContrastColor(button.fill() as string)

  context.beginPath()
  context.arc(center, center, center, 0, Math.PI * 2)
  context.fillStrokeShape(button)

  context.setAttr('shadowColor', 'transparent')
  context.setAttr('strokeStyle', color)
  context.setAttr('fillStyle', color)
  context.setAttr('lineWidth', size * 0.065)
  context.setAttr('lineCap', 'round')

  context.beginPath()
  context.arc(center, center, radius, TIP_ANGLE, Math.PI * 1.35)
  context.stroke()

  context.translate(
    center + radius * Math.cos(TIP_ANGLE),
    center + radius * Math.sin(TIP_ANGLE)
  )
  context.rotate(TIP_ANGLE - Math.PI / 2 + 0.25)
  context.beginPath()
  context.moveTo(size * 0.13, 0)
  context.lineTo(-size * 0.04, -size * 0.11)
  context.lineTo(-size * 0.04, size * 0.11)
  context.closePath()
  context.fill()
}
