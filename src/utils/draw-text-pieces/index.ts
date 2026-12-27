import Konva from 'konva'

import type { SceneContext } from 'konva/lib/Context'

import { getTextFont } from '../get-text-font'

import type { TextPiece } from '../../types'

/**
 * Draws the pieces of a line with their own style, in the order that Konva uses
 * for a whole line
 *
 * @param context The context of the canvas
 * @param node The text node, it has the styles that a piece does not have
 * @param pieces The [[TextPiece | pieces]] of the line
 * @param y The position of the baseline
 */
export function drawTextPieces({
  context,
  node,
  pieces,
  y
}: {
  context: SceneContext
  node: Konva.Text
  pieces: TextPiece[]
  y: number
}) {
  const drawLines = (name: string, y: number) =>
    getLines(node, pieces, name).forEach(({ x, width, fill }) => {
      context.save()
      context.beginPath()
      context.moveTo(x, y)
      context.lineTo(x + width, y)
      context.setAttr('lineWidth', node.fontSize() / 15)

      if (fill) {
        context.setAttr('strokeStyle', fill)
      }

      if (fill || context._applyDecorationStyle(node)) {
        context.stroke()
      }

      context.restore()
    })

  const drawLetters = (draw: (fill?: string) => void) =>
    pieces.forEach(piece => {
      context.setAttr('font', getTextFont(node, piece.fontStyle))
      context.setAttr('direction', piece.isRightToLeft ? 'rtl' : 'ltr')

      node._partialText = piece.text
      node._partialTextX = piece.x + (piece.shift ?? 0)
      node._partialTextY = y

      draw(piece.fill)
    })

  const fillLetters = () =>
    drawLetters(fill => {
      if (!fill) {
        context.fillShape(node)
        return
      }

      if (node.fillEnabled()) {
        context.setAttr('fillStyle', fill)
        node._fillFunc(context)
      }
    })

  const strokeLetters = () => drawLetters(() => context.strokeShape(node))

  drawLines('underline', y + node._getUnderlineOffset())

  // the border of a letter does not cover the letter next to it
  if (node.fillAfterStrokeEnabled()) {
    strokeLetters()
    fillLetters()
  } else {
    fillLetters()
    strokeLetters()
  }

  drawLines(
    'line-through',
    Konva.legacyTextRendering ? y : y - Math.round(node.fontSize() / 4)
  )
}

/**
 * Returns the underlines or the strikethroughs of a line. Pieces next to each
 * other share one if they have the same color
 *
 * @param node The text node
 * @param pieces The [[TextPiece | pieces]] of the line
 * @param name The name of the text decoration
 */
function getLines(node: Konva.Text, pieces: TextPiece[], name: string) {
  return pieces
    .filter(({ textDecoration = node.textDecoration() }) =>
      textDecoration.includes(name)
    )
    .reduce<{ x: number; width: number; fill?: string }[]>(
      (lines, { x, width, fill }) => {
        const last = lines[lines.length - 1]

        // the positions are sums of the same widths in another order
        if (
          last?.fill === fill &&
          last &&
          Math.abs(last.x + last.width - x) < 0.01
        ) {
          last.width += width
          return lines
        }

        return [...lines, { x, width, fill }]
      },
      []
    )
}
