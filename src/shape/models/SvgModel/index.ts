import Konva from 'konva'

import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { ShapeModel } from '../../ShapeModel'

/**
 * A shape with the path of an SVG on the board
 */
export class SvgModel extends ShapeModel<Konva.Path, Konva.PathConfig> {
  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'svg'
  }

  /**
   * @inheritdoc
   * @override
   */
  public width() {
    return this.node.getClientRect({ relativeTo: this.board.layer }).width
  }

  /**
   * @inheritdoc
   * @override
   */
  public height() {
    return this.node.getClientRect({ relativeTo: this.board.layer }).height
  }

  /**
   * @inheritdoc
   * @override
   */
  public rotate(theta: number) {
    this.board.history.create(this.node, () =>
      rotateAroundCenter(this.node, theta)
    )

    this.board.events.emit('shape:rotate', {
      shapes: [this]
    })
  }
}
