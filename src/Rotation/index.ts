import Konva from 'konva'

import { convertDegreeToRadian } from '../utils/degree-to-radian'
import { rotateAroundCenter } from '../utils/rotate-around-center'
import { getRotatedPoint } from '../utils/get-rotated-point'

import { RectModel } from '../shape/models/RectModel'
import { ImageModel } from '../shape/models/ImageModel'
import { Board } from '../Board'

/**
 * Rotates the board with everything on it. It is available as `editor.rotation`
 */
export class Rotation {
  /**
   * Represents the [[Board]]
   */
  private readonly board: Board

  /**
   * Rotates shapes and background
   *
   * @example
   * ```ts
   * editor.rotation.transform(30)
   * ```
   *
   * @example
   * ```ts
   * editor.rotation.straighten(-30)
   * ```
   *
   * @param board The [[Board]]
   */
  constructor(board: Board) {
    this.board = board
  }

  /**
   * Rotates the board with everything on it. The rotated board keeps its height
   * and gets another width, so nothing is cut off
   *
   * @param theta The angle in degrees
   *
   * @example
   * ```ts
   * editor.rotation.transform(30)
   * ```
   */
  public transform(theta: number) {
    const radian = convertDegreeToRadian(Number(theta))

    const { width, height } = this.board.getDimensions()

    const rcos = Math.abs(Math.cos(radian))
    const rsin = Math.abs(Math.sin(radian))

    const scaledWidth = width * rcos + height * rsin
    const scaledHeight = height * rcos + width * rsin

    // stage's height is fixed and width is changing based on the ratio
    const stageHeight = height
    const stageWidth = (height / scaledHeight) * scaledWidth
    const stageScale = stageWidth / scaledWidth

    // find the new center point
    const center = getRotatedPoint(
      {
        x: (width * stageScale) / 2,
        y: (height * stageScale) / 2
      },
      radian
    )

    const position = {
      x: stageWidth / 2 - center.x,
      y: stageHeight / 2 - center.y
    }

    const nodes = [this.board.stage, ...this.board.getNodes()]
    const angle = this.getAngle(theta)

    // moves a point back to where it is on the board without rotation
    const { node: overlay } = this.board.background.overlay
    const transform = overlay.getTransform().copy().invert()
    const scale = stageScale / overlay.scaleX()

    this.board.history.create(nodes, () => {
      this.board.stage.setAttrs({
        width: stageWidth,
        height: stageHeight
      })

      // the size of the stage changes, so the overlay keeps the board's own size
      overlay.size({ width, height })

      const backgroundShapes = [
        this.board.background.image,
        this.board.background.overlay
      ].filter(shape => shape.isSelectable === false)

      backgroundShapes.forEach((shape: ImageModel | RectModel) => {
        const node = shape.node

        // a flipped node starts from its opposite side
        const origin = getRotatedPoint(
          {
            x: node.scaleX() < 0 ? width * stageScale : 0,
            y: node.scaleY() < 0 ? height * stageScale : 0
          },
          radian
        )

        node.scale({
          x: stageScale * Math.sign(node.scaleX()),
          y: stageScale * Math.sign(node.scaleY())
        })
        node.rotation(Number(theta))
        node.x(position.x + origin.x)
        node.y(position.y + origin.y)
      })

      this.board.shapes.forEach(shape => {
        if (shape.isDeleted || shape.hasGroup()) {
          return
        }

        const center = getRotatedPoint(
          transform.point(shape.node.position()),
          radian
        )

        shape.node.setAttrs({
          rotation: shape.node.rotation() + angle,
          x: center.x * stageScale + position.x,
          y: center.y * stageScale + position.y,
          scaleX: shape.node.scaleX() * scale,
          scaleY: shape.node.scaleY() * scale
        })
      })
    })

    this.board.events.emit('rotation:transform', {})
  }

  /**
   * Rotates the background and each shape around its own center. The board keeps
   * its size
   *
   * @param theta The angle in degrees
   *
   * @example
   * ```ts
   * editor.rotation.straighten(30)
   * ```
   *
   * @example
   * ```ts
   * editor.rotation.straighten(-50)
   * ```
   */
  public straighten(theta: number) {
    const angle = this.getAngle(theta)

    this.board.history.create(this.board.getNodes(), () => {
      this.board.background.nodes.forEach((node: Konva.Shape) => {
        rotateAroundCenter(node, theta)
      })

      this.board.shapes.forEach(shape => {
        if (shape.isDeleted || shape.hasGroup()) {
          return
        }

        shape.rotate(shape.node.rotation() + angle)
      })
    })

    this.board.events.emit('rotation:straighten', {})
  }

  /**
   * Returns the angle between the current rotation of the board and the given
   * one. The overlay always has the rotation of the board
   *
   * @param theta The angle in degrees
   */
  private getAngle(theta: number) {
    return Number(theta) - this.board.background.overlay.node.rotation()
  }
}
