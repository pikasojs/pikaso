import Konva from 'konva'

import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { ShapeModel } from '../../ShapeModel'
/**
 * A line, also the one of the pencil
 */
export class LineModel extends ShapeModel<Konva.Line, Konva.LineConfig> {
  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'line'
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
