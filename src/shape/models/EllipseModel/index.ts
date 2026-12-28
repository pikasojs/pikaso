import Konva from 'konva'

import { ShapeModel } from '../../ShapeModel'

/**
 * An ellipse on the board
 */
export class EllipseModel extends ShapeModel<
  Konva.Ellipse,
  Konva.EllipseConfig
> {
  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'ellipse'
  }
}
