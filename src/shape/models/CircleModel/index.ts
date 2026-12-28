import Konva from 'konva'

import { ShapeModel } from '../../ShapeModel'
/**
 * A circle on the board
 */
export class CircleModel extends ShapeModel<Konva.Circle, Konva.CircleConfig> {
  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'circle'
  }
}
