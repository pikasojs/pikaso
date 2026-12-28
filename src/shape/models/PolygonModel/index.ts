import Konva from 'konva'

import { ShapeModel } from '../../ShapeModel'

/**
 * A polygon with equal sides on the board
 */
export class PolygonModel extends ShapeModel<
  Konva.RegularPolygon,
  Konva.RegularPolygonConfig
> {
  /**
   * @inheritdoc
   */
  public get type(): string {
    return 'polygon'
  }
}
