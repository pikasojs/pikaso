import Konva from 'konva'

import { fitText } from '../../../utils/fit-text'
import { rotateAroundCenter } from '../../../utils/rotate-around-center'

import { Board } from '../../../Board'
import { ShapeModel } from '../../ShapeModel'

import type { ShapeConfig, TextConfig } from '../../../types'

export class TextModel extends ShapeModel<Konva.Text, TextConfig> {
  constructor(board: Board, node: Konva.Text, config: ShapeConfig = {}) {
    fitText(node)

    super(board, node, config)
  }

  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'text'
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
