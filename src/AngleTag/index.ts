import Konva from 'konva'

import { getPixelSize } from '../utils/get-pixel-size'

import { Board } from '../Board'
import { NODE_OVERLAY_ATTRIBUTE } from '../constants'

import type { Nullable } from '../types'

/**
 * Shows the angle next to the pointer while the selection is rotated
 *
 * @internal
 */
export class AngleTag {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Represents the label, which exists only while it is shown
   */
  private node: Nullable<Konva.Label> = null

  constructor(board: Board) {
    this.board = board
  }

  /**
   * Shows the angle and keeps it on the board
   *
   * @param rotation The rotation in degrees
   */
  public show(rotation: number) {
    const { stage, layer } = this.board
    const pointer = stage.getPointerPosition()

    if (!pointer) {
      return
    }

    this.node = this.node ?? this.createNode()
    this.node.getText().text(`${this.getAngle(rotation)}°`)

    const pixelSize = getPixelSize(stage)
    const scale = pixelSize / layer.getAbsoluteScale().x
    const { width, height } = this.node.size()

    this.node.scale({ x: scale, y: scale })
    this.node.setAbsolutePosition({
      x: Math.min(
        pointer.x + 18 * pixelSize,
        stage.width() - (width + 4) * pixelSize
      ),
      y: Math.min(
        pointer.y + 14 * pixelSize,
        stage.height() - (height + 4) * pixelSize
      )
    })
  }

  /**
   * Removes the angle
   */
  public hide() {
    this.node?.destroy()
    this.node = null
  }

  /**
   * Creates the label
   */
  private createNode() {
    const node = new Konva.Label({
      [NODE_OVERLAY_ATTRIBUTE]: true,
      listening: false
    })

    node.add(
      new Konva.Tag({ fill: '#1d2430', cornerRadius: 5 }),
      new Konva.Text({
        fill: '#fff',
        fontFamily: 'system-ui, sans-serif',
        fontSize: 12,
        fontStyle: '600',
        padding: 5
      })
    )
    this.board.layer.add(node)

    return node
  }

  /**
   * Returns the angle between -179 and 180 degrees
   *
   * @param rotation The rotation in degrees
   */
  private getAngle(rotation: number) {
    const angle = Math.round(rotation) % 360

    if (angle > 180) {
      return angle - 360
    }

    return angle <= -180 ? angle + 360 : angle
  }
}
